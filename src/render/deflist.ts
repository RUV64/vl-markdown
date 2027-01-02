/**
 * Списки определений (VL Markdown §3): `Термин` + `: Определение` → `<dl>`.
 *
 * Obsidian их не разбирает — строка `: …` остаётся внутри того же абзаца.
 * Здесь абзац (или элемент списка) с шаблоном «строка-термин + строки `: …`»
 * превращается в `<dl>`; вложенные inline-узлы (акценты, ссылки, код)
 * переносятся как есть, поэтому разметка внутри термина/определения сохраняется.
 *
 * Соседние получившиеся `<dl class="vl-deflist">` сливаются в один список
 * (термины, разделённые пустой строкой, — по смыслу один список определений).
 */

import { logStep } from "../debug";
import { codeLineMask } from "./code-regions";
import { createEl, htmlFragment, ownerDoc } from "../util";

function isElement(node: Node): node is Element {
  return node.nodeType === 1;
}

/** Разбивает содержимое элемента на строки (учитывая `<br>` и `\n`). */
export function splitIntoLines(el: Element): Node[][] {
  const doc = ownerDoc(el);
  const lines: Node[][] = [[]];
  for (const node of Array.from(el.childNodes)) {
    if (isElement(node) && node.tagName === "BR") {
      lines.push([]);
      continue;
    }
    if (node.nodeType === 3) {
      const parts = (node.nodeValue ?? "").split("\n");
      parts.forEach((part, i) => {
        if (i > 0) lines.push([]);
        if (part) lines[lines.length - 1].push(doc.createTextNode(part));
      });
      continue;
    }
    lines[lines.length - 1].push(node);
  }
  return lines;
}

function lineText(line: Node[]): string {
  return line
    .map((n) => (n.nodeType === 3 ? n.nodeValue ?? "" : (n as Element).textContent ?? ""))
    .join("");
}

/**
 * Шаблон списка определений: ≥1 термин и ≥1 строка, начинающаяся с `:`.
 * Пустые строки игнорируются: Obsidian отдаёт мягкий перенос как `<br>` плюс
 * текст с ведущим `\n` — из-за него в разборе появляется лишняя пустая строка.
 */
export function isDefinitionList(lines: Node[][]): boolean {
  const filled = lines.filter((line) => lineText(line).trim() !== "");
  if (filled.length < 2) return false;
  for (let i = 1; i < filled.length; i++) {
    if (!lineText(filled[i]).trimStart().startsWith(":")) return false;
  }
  return true;
}

/** Значимые строки абзаца (без пустых) — для построения `<dl>`. */
function meaningfulLines(lines: Node[][]): Node[][] {
  return lines.filter((line) => lineText(line).trim() !== "");
}

function buildDl(doc: Document, lines: Node[][]): HTMLElement {
  const dl = createEl(doc, "dl");
  const dt = createEl(doc, "dt");
  for (const n of lines[0]) dt.appendChild(n);
  dl.appendChild(dt);
  for (let i = 1; i < lines.length; i++) {
    const dd = createEl(doc, "dd");
    const rest = lines[i].slice();
    const first = rest[0];
    if (first && first.nodeType === 3) {
      first.nodeValue = (first.nodeValue ?? "").replace(/^\s*:\s*/, "");
      if (!first.nodeValue) rest.shift();
    }
    for (const n of rest) dd.appendChild(n);
    dl.appendChild(dd);
  }
  return dl;
}

/** Дописывает `<dt>/<dd>` в уже готовый список определений (если он есть). */
function mergeInto(existing: Element | null, dl: HTMLElement): boolean {
  if (!existing || existing.tagName !== "DL" || !existing.classList.contains("vl-deflist")) {
    return false;
  }
  for (const child of Array.from(dl.children)) existing.appendChild(child);
  return true;
}

/**
 * Obsidian обрабатывает заметку **посекционно** (блоки разделены пустой строкой —
 * разные секции), поэтому список определений, разорванный пустой строкой,
 * попадает в предыдущую секцию, а не в текущий `root`.
 */
function mergeIntoPreviousSection(block: Element, dl: HTMLElement): boolean {
  const section = block.parentElement;
  const previous = section?.previousElementSibling ?? null;
  if (!previous) return false;
  return mergeInto(previous.lastElementChild, dl);
}

/**
 * Преобразует абзацы-определения в `<dl class="vl-deflist">` (сливая соседние —
 * в том числе через границу секций Obsidian).
 */
export function applyDefinitionLists(root: ParentNode): void {
  const doc = ownerDoc(root);
  const rootEl = root as Element | null;
  const candidates: Element[] = [];
  // Секция может быть и самим абзацем — тогда `querySelectorAll` его не видит.
  if (rootEl && (rootEl.tagName === "P" || rootEl.tagName === "LI")) candidates.push(rootEl);
  candidates.push(...Array.from((root as Element).querySelectorAll("p, li")));

  let converted = 0;
  let unrecognized = "";
  for (const p of candidates) {
    const lines = meaningfulLines(splitIntoLines(p));
    if (!isDefinitionList(lines)) {
      if (!unrecognized && lines.length > 1 && lines.some((l) => lineText(l).trimStart().startsWith(":"))) {
        unrecognized = `${lineText(lines[0])} ⏎ ${lineText(lines[1] ?? [])}`.slice(0, 60);
      }
      continue;
    }
    const dl = buildDl(doc, lines);
    converted++;

    if (mergeInto(p.previousElementSibling, dl)) {
      p.remove();
      continue;
    }
    if (!p.previousElementSibling && mergeIntoPreviousSection(p, dl)) {
      p.remove();
      continue;
    }

    dl.className = "vl-deflist";
    if (p.parentNode) {
      p.replaceWith(dl);
    } else {
      // Корень без родителя (секция = сам абзац в изоляции): переиспользуем узел.
      p.className = "vl-deflist";
      p.replaceChildren(...Array.from(dl.children));
    }
  }

  if (!converted && candidates.length) {
    // Показываем структуру первого кандидата: в Obsidian мягкий перенос — это
    // `<br>`, но текст может приходить отдельным узлом (или секция обрабатывается
    // раньше, чем DOM дозаполнится).
    const first = candidates[0];
    const kids = Array.from(first.childNodes)
      .map((n) =>
        n.nodeType === 3
          ? `#text(${JSON.stringify((n.nodeValue ?? "").slice(0, 40))})`
          : `<${(n as Element).tagName?.toLowerCase() ?? String(n.nodeType)}>`
      )
      .join(" ");
    logStep("def-lists", `структура <${first.tagName.toLowerCase()}>: ${kids}`);
  }

  logStep(
    "def-lists",
    `корень ${rootEl?.tagName ?? "?"}, кандидатов ${candidates.length}, <dl> ${converted}` +
      (unrecognized ? `; не распознан: «${unrecognized}»` : "")
  );
}

/**
 * Список определений **по исходнику** секции (когда DOM не даёт строк: Obsidian
 * отдаёт мягкий перенос как `<br>` + отдельные текстовые узлы, и в момент
 * обработки текст может быть неполным). Абзац ищем по тексту термина.
 */
export function buildDefListFromSource(
  doc: Document,
  block: DefListRange,
  inline?: (markdown: string) => string
): HTMLElement {
  const dl = createEl(doc, "dl");
  dl.className = "vl-deflist";
  const dt = createEl(doc, "dt");
  dt.appendChild(inline ? htmlFragment(doc, inline(block.term)) : doc.createTextNode(block.term));
  dl.appendChild(dt);
  for (const def of block.defs) {
    const dd = createEl(doc, "dd");
    dd.appendChild(inline ? htmlFragment(doc, inline(def)) : doc.createTextNode(def));
    dl.appendChild(dd);
  }
  return dl;
}

/* ─────────────────── разбор исходника (виджет Live Preview) ─────────────────── */

export interface DefListRange {
  /** 0-based номер строки-термина. */
  startLine: number;
  /** 0-based номер последней строки-определения. */
  endLine: number;
  term: string;
  /** Определения без ведущего `:` (по строкам). */
  defs: string[];
}

const DEF_LINE_RE = /^\s*:(?!:)[ \t]?(.*)$/;
/** Строка-термин не может быть списком, заголовком, цитатой, таблицей или фенсом. */
const NOT_A_TERM_RE = /^\s*(?:[-*+]\s|\d+[.)]\s|>|#|\||:{3,})/;
/** Алиасы подписи таблицы/рисунка (`Table: …`) — не термин. */
const CAPTION_ALIAS_RE = /^\s*(?:Table|Figure|Source|Listing|Listings)\s*:/i;

/**
 * Находит блоки-определения в **исходнике** (нужны номера строк для виджета
 * Live Preview): строка-термин, за которой без пустых строк идут строки `: …`.
 */
export function parseDefListRanges(text: string): DefListRange[] {
  const lines = text.split(/\r?\n/);
  // Строки внутри блоков кода — не термины (`:name:` директивы иначе выглядят
  // как определение). Паритет с code-mask в VaultLine.
  const mask = codeLineMask(text);
  const out: DefListRange[] = [];
  let i = 0;
  while (i < lines.length) {
    const term = lines[i];
    if (mask[i] || !term.trim() || DEF_LINE_RE.test(term) || NOT_A_TERM_RE.test(term) || CAPTION_ALIAS_RE.test(term)) {
      i++;
      continue;
    }
    const defs: string[] = [];
    let j = i + 1;
    while (j < lines.length) {
      const m = DEF_LINE_RE.exec(lines[j]);
      if (!m) break;
      defs.push(m[1].trim());
      j++;
    }
    if (defs.length) {
      out.push({ startLine: i, endLine: j - 1, term: term.trim(), defs });
      i = j;
      continue;
    }
    i++;
  }
  return out;
}

/**
 * Грубое «снять markdown» — чтобы сопоставить термин из исходника с текстом DOM
 * (`Термин с **разметкой**` ↔ `Термин с разметкой`).
 */
export function plainInline(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~=]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
