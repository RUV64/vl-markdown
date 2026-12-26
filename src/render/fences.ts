/**
 * Fenced divs / сетка MyST — разбор **исходника** с номерами строк.
 *
 * Reading view обрабатывается Obsidian посекционно (абзацы, разделённые пустой
 * строкой, — разные секции), поэтому `:::` может оказаться внутри одного абзаца
 * (`::::{grid}` … `::::` без пустых строк) либо разорваться между секциями.
 * Здесь блок разбирается из исходника целиком, а `renderFenceNode` собирает DOM
 * (`vl-grid`, `vl-grid-item`, контейнеры с классами) — независимо от секций.
 *
 * Разбор повторяет семантику `_core/fenced_divs.py`: вложенные фенсы с бо́льшим
 * числом двоеточий разбираются на месте, а с меньшим — рекурсивно внутри текста.
 */

import type MarkdownIt from "markdown-it";

import { createDiv, htmlFragment, makeEl, ownerDoc } from "../util";
import { applyFencedDivs, parseFenceInfo } from "./blocks";
import { isNumlistDirectiveText } from "./numlist";
import { renderFragment } from "./pipeline";

export interface FenceInfo {
  colons: number;
  classes: string[];
  id: string | null;
  arg: string;
}

export interface FenceNode {
  kind: "fence";
  info: FenceInfo;
  children: FenceChild[];
}

export interface FenceText {
  kind: "text";
  lines: string[];
}

export type FenceChild = FenceNode | FenceText;

export interface FenceBlock {
  /** 0-based номер первой строки блока (включительно). */
  startLine: number;
  /** 0-based номер последней строки блока (включительно). */
  endLine: number;
  node: FenceNode;
}

const OPEN_RE = /^(:{3,})\s*(\S.*)?$/;
const CLOSE_RE = /^(:{3,})\s*$/;

function openInfo(line: string): FenceInfo | null {
  const m = OPEN_RE.exec(line);
  if (!m || !m[2]) return null;
  // `:::{numlist}` — однострочная директива, не контейнер.
  if (isNumlistDirectiveText(line)) return null;
  return { colons: m[1].length, ...parseFenceInfo(m[2]) };
}

function closeColons(line: string): number {
  const m = CLOSE_RE.exec(line);
  return m ? m[1].length : 0;
}

/** Разбирает фенс, начиная со строки `start`; возвращает узел и номер закрытия. */
function parseFence(lines: string[], start: number, info: FenceInfo): { node: FenceNode; end: number } {
  const children: FenceChild[] = [];
  let buf: string[] = [];
  const flush = () => {
    if (buf.length) {
      children.push(...reparseText(buf));
      buf = [];
    }
  };

  let i = start + 1;
  while (i < lines.length) {
    const open = openInfo(lines[i]);
    const close = closeColons(lines[i]);
    if (!open && close >= info.colons) {
      flush();
      return { node: { kind: "fence", info, children }, end: i };
    }
    if (open && open.colons >= info.colons) {
      flush();
      const sub = parseFence(lines, i, open);
      children.push(sub.node);
      i = sub.end + 1;
      continue;
    }
    buf.push(lines[i]);
    i++;
  }
  flush();
  return { node: { kind: "fence", info, children }, end: lines.length - 1 };
}

/** Ищет фенсы внутри текстового фрагмента (вложенные с меньшим числом `:`). */
function reparseText(lines: string[]): FenceChild[] {
  const out: FenceChild[] = [];
  let i = 0;
  while (i < lines.length) {
    const open = openInfo(lines[i]);
    if (open) {
      const sub = parseFence(lines, i, open);
      out.push(sub.node);
      i = sub.end + 1;
      continue;
    }
    const buf: string[] = [];
    while (i < lines.length && !openInfo(lines[i])) {
      buf.push(lines[i]);
      i++;
    }
    if (buf.length) out.push({ kind: "text", lines: buf });
  }
  return out;
}

/** Находит все фенс-блоки верхнего уровня в тексте (с номерами строк). */
export function parseFenceBlocks(text: string): FenceBlock[] {
  const lines = text.split(/\r?\n/);
  const blocks: FenceBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const open = openInfo(lines[i]);
    if (!open) {
      i++;
      continue;
    }
    const { node, end } = parseFence(lines, i, open);
    blocks.push({ startLine: i, endLine: end, node });
    i = end + 1;
  }
  return blocks;
}

function mapClass(name: string): string {
  switch (name) {
    case "grid":
      return "vl-grid";
    case "grid-item":
      return "vl-grid-item";
    case "page-break":
      return "vl-pagebreak";
    case "margin":
      return "vl-margin";
    default:
      return name;
  }
}

/** Классы-«выноски»: получают бокс `.vl-fenced`; прочие (напр. `text-*`) — нет. */
const ADMONITIONS = new Set([
  "note",
  "tip",
  "warning",
  "danger",
  "error",
  "important",
  "caution",
  "attention",
  "example",
  "seealso",
  "abstract",
  "todo",
  "deprecated",
  "info",
  "success",
  "question",
  "quote",
]);

/** Строит DOM-узлы для фенс-узла (содержимое — markdown через markdown-it). */
export function renderFenceNode(doc: Document, node: FenceNode, md: MarkdownIt): Node[] {
  const classes = node.info.classes.map(mapClass);
  const structural = classes.some(
    (c) => c === "vl-grid" || c === "vl-grid-item" || c === "vl-pagebreak" || c === "vl-margin"
  );
  if (!structural && (classes.length === 0 || classes.some((c) => ADMONITIONS.has(c)))) {
    classes.push("vl-fenced");
  }
  const div = makeEl(doc, "div", { class: classes.join(" ") });
  if (node.info.id) div.id = node.info.id;
  if (node.info.classes.includes("grid")) {
    const cols = parseInt(node.info.arg, 10);
    div.style.setProperty("--vl-cols", String(Number.isFinite(cols) && cols > 0 ? cols : 2));
  }

  for (const child of node.children) {
    if (child.kind === "text") {
      const html = renderFragment(md, child.lines.join("\n"));
      const holder = createDiv(doc);
      holder.appendChild(htmlFragment(doc, html));
      // Пустые текстовые узлы (хвостовые `\n` от markdown-it) не переносим —
      // иначе внутри контейнера появляется «лишняя строка».
      while (holder.firstChild) {
        const n = holder.firstChild;
        if (n.nodeType === 3 && !(n.nodeValue ?? "").trim()) {
          n.remove();
          continue;
        }
        div.appendChild(n);
      }
    } else {
      for (const n of renderFenceNode(doc, child, md)) div.appendChild(n);
    }
  }

  // `::: {.page-break}` — алиас `///`: содержимое не нужно, только разделитель.
  if (div.classList.contains("vl-pagebreak") && !(div.textContent ?? "").trim()) {
    div.textContent = "разрыв страницы";
  }
  return [div];
}

export interface SectionInfo {
  text: string;
  lineStart: number;
  lineEnd: number;
}

export function fragmentNodes(doc: Document, md: MarkdownIt, text: string): Node[] {
  if (!text.trim()) return [];
  const holder = createDiv(doc);
  holder.appendChild(htmlFragment(doc, renderFragment(md, text)));
  return Array.from(holder.childNodes);
}

/**
 * Заменяет содержимое секции reading view на отрендеренные фенс-блоки.
 * Секция может начинать блок, лежать внутри него (тогда её текст уже вошёл в
 * блок — очищаем) или не пересекаться (тогда ничего не делаем).
 */
export function applyFencesToSection(
  el: Element,
  info: SectionInfo | null,
  md: MarkdownIt,
  getBlocks: (text: string) => FenceBlock[]
): void {
  if (!info) {
    applyFencedDivs(el);
    return;
  }
  const blocks = getBlocks(info.text);
  if (!blocks.length) return;
  const ls = info.lineStart;
  const le = info.lineEnd;
  const block = blocks.find((b) => b.startLine <= le && b.endLine >= ls);
  if (!block) return;

  const doc = ownerDoc(el);
  const lines = info.text.split(/\r?\n/);
  const out: Node[] = [];

  if (block.startLine === ls) {
    out.push(...renderFenceNode(doc, block.node, md));
    if (block.endLine < le) {
      out.push(...fragmentNodes(doc, md, lines.slice(block.endLine + 1, le + 1).join("\n")));
    }
  } else if (block.startLine > ls) {
    // Фенс начинается внутри секции: перерисовываем её целиком.
    out.push(...fragmentNodes(doc, md, lines.slice(ls, block.startLine).join("\n")));
    out.push(...renderFenceNode(doc, block.node, md));
    if (block.endLine < le) {
      out.push(...fragmentNodes(doc, md, lines.slice(block.endLine + 1, le + 1).join("\n")));
    }
  } else if (block.endLine < le) {
    // Секция начинается внутри блока: её текст уже вошёл в блок; оставляем хвост.
    out.push(...fragmentNodes(doc, md, lines.slice(block.endLine + 1, le + 1).join("\n")));
  }
  el.replaceChildren(...out);
}
