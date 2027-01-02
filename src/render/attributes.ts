/**
 * Атрибуты блоков/заголовков и блочные ссылки (VL Markdown §2):
 *   • `{#id}` / `{#id .class}` → якорь (id) блока/заголовка;
 *   • `{.class}` → у заголовка класс вешается на сам элемент, иначе убирается;
 *   • `{-}` → убирается;
 *   • `key="value"` (ключи из `headingAttrs`, напр. `subtitle`) → `data-<key>`
 *     на заголовке; вне заголовка не трогаем;
 *   • `^block-id` в конце блока → id блока (якорь), текст убирается.
 *
 * В Obsidian это не разбирается, поэтому чистим/превращаем в якоря сами.
 */

import { eachTextNode, escapeHtml, ownerDoc, replaceTextWithHtml } from "../util";
import { HEADING_ATTR_NAMES } from "./spec-data";

const HEADING = new Set(["H1", "H2", "H3", "H4", "H5", "H6"]);
const BLOCK = new Set(["P", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "DIV", "TD", "TH"]);
const NAME_RE = /^[\p{L}\p{N}_-]+$/u;
const KEY_RE = /^([\p{L}\p{N}_-]+)="([^"]*)"$/u;
const HEADING_ATTRS = new Set(HEADING_ATTR_NAMES);

function closestHeading(el: Element | null): Element | null {
  let cur: Element | null = el;
  while (cur) {
    if (HEADING.has((cur.tagName ?? "").toUpperCase())) return cur;
    cur = cur.parentElement;
  }
  return null;
}

interface AttrGroup {
  id: string | null;
}

/**
 * Разбирает `{…}`-группу: `#id`/`.class`/`key="value"`/`-`.
 * Возвращает `null`, если группа не атрибутная (метка `{#kind:key}`, роль `{ref}`…).
 * Классы/ключи применяются к заголовку только при полностью распознанной группе.
 */
function parseAttrGroup(content: string, heading: Element | null): AttrGroup | null {
  const tokens = content.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return null;
  let id: string | null = null;
  let flag = false;
  const classes: string[] = [];
  const attrs: Array<[string, string]> = [];

  for (const token of tokens) {
    if (token === "-") {
      flag = true;
    } else if (token.startsWith(".")) {
      const name = token.slice(1);
      if (!NAME_RE.test(name)) return null;
      classes.push(name);
    } else if (token.startsWith("#")) {
      const body = token.slice(1);
      if (body.includes(":") || id || !NAME_RE.test(body)) return null; // `{#kind:key}` — метка
      id = body;
    } else {
      const m = KEY_RE.exec(token);
      if (!m || !HEADING_ATTRS.has(m[1])) return null;
      attrs.push([m[1], m[2]]);
    }
  }

  if (!id && !flag && !classes.length && !attrs.length) return null;
  if (heading) {
    for (const c of classes) heading.classList.add(c);
    for (const [k, v] of attrs) heading.setAttribute(`data-${k}`, v);
  }
  return { id };
}

export function applyInlineAttributes(root: ParentNode): void {
  const doc = ownerDoc(root);
  eachTextNode(root, (node) => {
    const data = node.nodeValue ?? "";
    if (!/[{}^]/.test(data)) return;
    const parent = node.parentElement;
    const heading = closestHeading(parent);

    let headingId: string | null = null;
    let html = "";
    let idx = 0;
    const re = /\{([^{}]*)\}/g;
    let m: RegExpExecArray | null;

    // Атрибуты разбираем из СЫРОГО текста (кавычки в `key="…"` ещё не экранированы),
    // а экранируем только остальной текст.
    while ((m = re.exec(data))) {
      html += escapeHtml(data.slice(idx, m.index));
      const group = parseAttrGroup(m[1], heading);
      if (!group) {
        html += escapeHtml(m[0]);
      } else if (group.id) {
        // У заголовка может уже быть id (slug Obsidian) — не перезаписываем его,
        // иначе ломается `[[Заметка#Заголовок]]`; вешаем свой якорь рядом.
        if (heading && !heading.id) headingId = group.id;
        else html += `<span class="vl-label" id="${group.id}"></span>`;
      }
      idx = m.index + m[0].length;
    }
    html += escapeHtml(data.slice(idx));

    // Блочная ссылка ` ^id` в конце блока → id блока (id может быть кириллицей).
    let blockId: string | null = null;
    const ref = /\s\^([\p{L}\p{N}][\p{L}\p{N}-]*)\s*$/u.exec(html);
    if (ref && parent && BLOCK.has((parent.tagName ?? "").toUpperCase())) {
      blockId = ref[1];
      html = html.slice(0, ref.index);
    }

    if (headingId && heading) heading.id = headingId;
    if (blockId && parent) parent.id = parent.id || blockId;

    if (html !== escapeHtml(data)) replaceTextWithHtml(doc, node, html);
  });
}
