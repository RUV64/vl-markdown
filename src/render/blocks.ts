/**
 * Блочные преобразования DOM для reading view:
 *   • `///` → `<div class="vl-pagebreak">`;
 *   • fenced div `::: {.class}` / сетка `::::{grid} N` + `:::{grid-item}`;
 *   • Obsidian multi-column: `> [!multi-column]` с вложенными выносками → сетка.
 *
 * Функции работают с generic DOM (тестируются через linkedom), без Obsidian API.
 */

import type { CodeFence } from "./code-regions";
import { isNumlistDirectiveText } from "./numlist";
import { createDiv, queryAll } from "../util";

const OPEN_RE = /^(:{3,})\s*(\S.*)?$/;
const CLOSE_RE = /^(:{3,})\s*$/;
const PAGE_BREAK_RE = /^\/\/\/$/;

export interface FenceInfo {
  colons: number;
  classes: string[];
  id: string | null;
  arg: string;
}

/** `///` — оператор принудительного разрыва страницы. */
export function isPageBreakText(text: string): boolean {
  return PAGE_BREAK_RE.test(text.trim());
}

function isElement(node: Node): node is Element {
  return node.nodeType === 1;
}

function directText(el: Element): string {
  return (el.textContent ?? "").trim();
}

function openerInfo(node: Node): FenceInfo | null {
  if (!isElement(node)) return null;
  const text = directText(node);
  // `:::{numlist}` — однострочная директива, не контейнер.
  if (isNumlistDirectiveText(text)) return null;
  const m = OPEN_RE.exec(text);
  if (!m || !m[2]) return null;
  const parsed = parseFenceInfo(m[2]);
  return { colons: m[1].length, ...parsed };
}

function closerColons(node: Node): number {
  if (!isElement(node)) return 0;
  const m = CLOSE_RE.exec(directText(node));
  return m ? m[1].length : 0;
}

/** Разбирает содержимое фенса: `{.grid .wide #id}` + аргумент `2`. */
export function parseFenceInfo(info: string): Omit<FenceInfo, "colons"> {
  const t = (info || "").trim();
  let classes: string[] = [];
  let id: string | null = null;
  let arg = "";
  let body = t;
  const braces = /^\{([^}]*)\}\s*(.*)$/.exec(t);
  if (braces) {
    body = braces[1];
    arg = braces[2].trim();
  }
  for (const tok of body.split(/\s+/)) {
    if (!tok) continue;
    if (tok.startsWith("#")) id = tok.slice(1);
    else if (tok.startsWith(".")) classes.push(tok.slice(1));
    else classes.push(tok);
  }
  // `:::{div} text-center` — контейнер `div` с классами из аргумента
  // (например, выравнивание), а не класс `div` (как в `_core/fenced_divs.py`).
  if (classes.length === 1 && classes[0] === "div") {
    classes = arg.split(/\s+/).filter(Boolean);
    arg = "";
  }
  return { classes, id, arg };
}

/** Заменяет абзацы `///` на разделители разрыва страницы. */
export function applyPageBreaks(root: ParentNode): void {
  const doc = (root as Element).ownerDocument ?? (root as Document);
  for (const el of queryAll(root, "p")) {
    if (!isPageBreakText(el.textContent ?? "")) continue;
    const div = createDiv(doc);
    div.className = "vl-pagebreak";
    // Текст прямо в узле (не через CSS ::after) — виден даже без styles.css.
    div.textContent = "разрыв страницы";
    el.replaceWith(div);
  }
}

function applyFenceClasses(div: HTMLElement, info: FenceInfo): void {
  const classes = info.classes.length ? info.classes : [];
  const mapped = classes.map((c) =>
    c === "grid" ? "vl-grid" : c === "grid-item" ? "vl-grid-item" : c === "page-break" ? "vl-pagebreak" : c
  );
  div.className = mapped.join(" ");
  if (info.id) div.id = info.id;
  if (classes.includes("grid")) {
    const cols = parseInt(info.arg, 10);
    div.style.setProperty("--vl-cols", String(Number.isFinite(cols) && cols > 0 ? cols : 2));
  }
}

/** Раскрывает `:::`-контейнеры в `<div class="…">` (с сохранением вложенности). */
export function applyFencedDivs(root: ParentNode): void {
  const container = root as Element;
  const nodes = Array.from(container.childNodes);
  const out: Node[] = [];
  let i = 0;
  while (i < nodes.length) {
    const info = openerInfo(nodes[i]);
    if (!info) {
      out.push(nodes[i]);
      i++;
      continue;
    }
    const doc = container.ownerDocument;
    const inner: Node[] = [];
    let depth = 1;
    let j = i + 1;
    while (j < nodes.length) {
      const o = openerInfo(nodes[j]);
      const c = closerColons(nodes[j]);
      if (o && o.colons >= info.colons) depth++;
      else if (c >= info.colons) {
        depth--;
        if (depth === 0) {
          j++;
          break;
        }
      }
      inner.push(nodes[j]);
      j++;
    }
    const div = createDiv(doc);
    applyFenceClasses(div, info);
    for (const ch of inner) div.appendChild(ch);
    // `::: {.page-break}` — алиас `///`: содержимое не нужно, только разделитель.
    if (div.classList.contains("vl-pagebreak") && !(div.textContent ?? "").trim()) {
      div.textContent = "разрыв страницы";
    }
    applyFencedDivs(div); // рекурсия для вложенных
    out.push(div);
    i = j;
  }
  while (container.firstChild) container.removeChild(container.firstChild);
  for (const n of out) container.appendChild(n);
}

/** `> [!multi-column]` с вложенными выносками → сетка `.vl-grid`. */
export function applyMultiColumnCallouts(root: ParentNode): void {
  const doc = (root as Element).ownerDocument ?? (root as Document);
  for (const callout of queryAll(root, '.callout[data-callout="multi-column"]')) {
    // Только вложенные первого уровня: выноска внутри колонки — часть колонки,
    // а не отдельная колонка.
    const nested = Array.from(callout.querySelectorAll(".callout")).filter(
      (c) => c.parentElement?.closest(".callout") === callout
    );
    if (nested.length === 0) continue;
    const grid = createDiv(doc);
    grid.className = "vl-grid";
    grid.style.setProperty("--vl-cols", String(nested.length));
    for (const child of nested) {
      const item = createDiv(doc);
      item.className = "vl-grid-item";
      item.appendChild(child);
      grid.appendChild(item);
    }
    callout.replaceWith(grid);
  }
}

/**
 * Obsidian вырезает `%% … %%` даже внутри блоков кода (разбор комментариев идёт
 * раньше разбора фенсов). Если текст блока разошёлся с исходником — возвращаем
 * его: `pre` секции идут в том же порядке, что и фенсы исходника.
 */
export function restoreCodeBlocks(
  root: ParentNode,
  fences: CodeFence[],
  lineStart: number,
  lineEnd: number
): number {
  const inSection = fences.filter(
    (f) => f.endLine >= lineStart && f.startLine <= lineEnd && f.content.includes("%%")
  );
  if (!inSection.length) return 0;
  const pres = queryAll<HTMLElement>(root, "pre").filter((pre) => pre.querySelector("code"));
  // Obsidian вырезает строки с `%%` — сравниваем содержимое без таких строк,
  // а не по индексу: если в секции окажется «лишний» `<pre>`, индексы разъедутся.
  const strip = (s: string): string =>
    s.split("\n").filter((l) => !l.includes("%%")).join("\n").trim();
  const used = new Set<HTMLElement>();
  let restored = 0;
  for (const fence of inSection) {
    const pre =
      pres.find((p) => !used.has(p) && strip(p.querySelector("code")!.textContent ?? "") === strip(fence.content)) ??
      pres.find((p) => !used.has(p));
    if (!pre) continue;
    used.add(pre);
    const code = pre.querySelector("code")!;
    if ((code.textContent ?? "") === fence.content) continue; // ничего не потеряно
    code.textContent = fence.content;
    restored++;
  }
  return restored;
}
