/**
 * Атрибуты блоков/заголовков и блочные ссылки (VL Markdown §2):
 *   • `{#id}` / `{#id .class}` → скрытый якорь (id) на блоке (или на заголовке);
 *   • `{.class}` / `{-}` → убираются;
 *   • `^block-id` в конце блока → id блока (якорь), текст убирается.
 *
 * В Obsidian это не разбирается, поэтому чистим/превращаем в якоря сами.
 */

import { eachTextNode, escapeHtml, ownerDoc, replaceTextWithHtml } from "../util";

const HEADING = new Set(["H1", "H2", "H3", "H4", "H5", "H6"]);
const BLOCK = new Set(["P", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "DIV", "TD", "TH"]);

function closestHeading(el: Element | null): Element | null {
  let cur: Element | null = el;
  while (cur) {
    if (HEADING.has((cur.tagName ?? "").toUpperCase())) return cur;
    cur = cur.parentElement;
  }
  return null;
}

export function applyInlineAttributes(root: ParentNode): void {
  const doc = ownerDoc(root);
  eachTextNode(root, (node) => {
    const data = node.nodeValue ?? "";
    if (!/[{}^]/.test(data)) return;
    const parent = node.parentElement;
    const heading = closestHeading(parent);

    let html = escapeHtml(data);
    const before = html;
    let headingId: string | null = null;

    // `{#id}` без двоеточия (метки `{#kind:label}` обрабатывает xref.ts).
    html = html.replace(/\{#([\p{L}\p{N}_-]+)[^}:]*\}/gu, (_m, id: string) => {
      // У заголовка может уже быть id (slug Obsidian) — не перезаписываем его,
      // иначе ломается переход `[[Заметка#Заголовок]]`; вешаем свой якорь рядом.
      if (heading && !heading.id) {
        headingId = id;
        return "";
      }
      return `<span class="vl-label" id="${id}"></span>`;
    });
    html = html.replace(/\{[.#][^}:]*\}/g, "").replace(/\{-\}/g, "");

    // Блочная ссылка ` ^id` в конце блока → id блока (id может быть кириллицей).
    let blockId: string | null = null;
    const ref = /\s\^([\p{L}\p{N}][\p{L}\p{N}-]*)\s*$/u.exec(html);
    if (ref && parent && BLOCK.has((parent.tagName ?? "").toUpperCase())) {
      blockId = ref[1];
      html = html.slice(0, ref.index);
    }

    if (headingId && heading) heading.id = headingId;
    if (blockId && parent) parent.id = parent.id || blockId;

    if (html !== before) replaceTextWithHtml(doc, node, html);
  });
}
