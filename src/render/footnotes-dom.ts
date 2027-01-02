/**
 * Сноски в reading view: инлайн `^[текст]` → надстрочный номер + список сносок
 * в конце секции (`.vl-fn-list`). Именованные `[^id]` рисует сам Obsidian —
 * их не трогаем.
 *
 * Чистый модуль (DOM-операции через `util`), тестируется без Obsidian.
 */

import { createEl, eachTextNode, escapeHtml, ownerDoc, replaceTextWithHtml } from "../util";

const INLINE_FN = /\^\[([^\]]+)\]/g;

/** Заменяет инлайн-сноски `^[…]`; возвращает число добавленных сносок. */
export function applyFootnotes(root: HTMLElement): number {
  if (root.querySelector(".vl-fn-list")) return 0; // идемпотентно
  const doc = ownerDoc(root);
  const entries: string[] = [];

  eachTextNode(root, (node) => {
    const data = node.nodeValue ?? "";
    if (!data.includes("^[")) return;
    const parent = node.parentElement;
    if (parent && parent.closest("code, pre, .vl-fn-list")) return;

    INLINE_FN.lastIndex = 0;
    if (!INLINE_FN.test(data)) return;
    INLINE_FN.lastIndex = 0;

    let html = escapeHtml(data);
    html = html.replace(INLINE_FN, (_whole, text: string) => {
      entries.push(text);
      const n = entries.length;
      return `<sup class="vl-fn" data-fn="${n}">${n}</sup>`;
    });
    replaceTextWithHtml(doc, node, html);
  });

  if (!entries.length) return 0;

  const list = createEl(doc, "div");
  list.className = "vl-fn-list";
  const ol = createEl(doc, "ol");
  for (const text of entries) {
    const li = createEl(doc, "li");
    li.textContent = text;
    ol.appendChild(li);
  }
  list.appendChild(ol);
  root.appendChild(list);
  return entries.length;
}
