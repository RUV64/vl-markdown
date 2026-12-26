/**
 * Отрисовка `:::{numlist}` в reading view.
 *
 * Разбор — по исходнику (`numlist.ts`), поэтому секция перерисовывается из строк
 * источника: строки-директивы скрываются, строки-пункты получают номер, прочее
 * идёт обычным markdown. Так уровень сохраняется, даже если Obsidian срезал
 * отступ или превратил глубокий уровень в код-блок.
 */

import type MarkdownIt from "markdown-it";

import { htmlFragment, makeEl, ownerDoc } from "../util";
import { fragmentNodes } from "./fences";
import type { NumlistItem, NumlistParse } from "./numlist";
import { renderInline } from "./pipeline";

export interface NumlistSectionInfo {
  text: string;
  lineStart: number;
  lineEnd: number;
}

function renderItem(doc: Document, item: NumlistItem, md: MarkdownIt): Node {
  const tag = item.heading ? `h${item.heading}` : "div";
  const el = makeEl(doc, tag, { class: "vl-numlist-item" });
  if (item.heading) el.classList.add("vl-numlist-heading");
  el.setAttribute("data-level", String(item.level));
  el.style.setProperty("--vl-numlist-level", String(item.level));
  el.appendChild(makeEl(doc, "span", { class: "vl-numlist-num" }, `${item.number} `));
  el.appendChild(htmlFragment(doc, renderInline(md, item.text)));
  return el;
}

/**
 * Перерисовывает секцию, если она содержит директиву/пункты `numlist`.
 * Возвращает число обработанных строк (0 — секция не тронута).
 */
export function applyNumlistToSection(
  el: Element,
  info: NumlistSectionInfo | null,
  parse: NumlistParse,
  md: MarkdownIt
): number {
  if (!info) return 0;
  const ls = info.lineStart;
  const le = info.lineEnd;
  const inRange = (line: number): boolean => line >= ls && line <= le;

  const directives = new Set(parse.directives.filter((d) => inRange(d.line)).map((d) => d.line));
  const items = new Map(parse.items.filter((it) => inRange(it.line)).map((it) => [it.line, it]));
  if (directives.size === 0 && items.size === 0) return 0;

  const doc = ownerDoc(el);
  const lines = info.text.split(/\r?\n/);
  const out: Node[] = [];
  let buffer: string[] = [];
  let handled = 0;

  const flush = (): void => {
    if (buffer.length === 0) return;
    const text = buffer.join("\n");
    buffer = [];
    if (text.trim()) out.push(...fragmentNodes(doc, md, text));
  };

  for (let i = ls; i <= le; i += 1) {
    const line = lines[i] ?? "";
    if (directives.has(i)) {
      flush(); // директива скрыта
      handled += 1;
      continue;
    }
    const item = items.get(i);
    if (item && item.number) {
      flush();
      out.push(renderItem(doc, item, md));
      handled += 1;
      continue;
    }
    buffer.push(line);
  }
  flush();

  if (handled === 0) return 0;
  el.replaceChildren(...out);
  return handled;
}
