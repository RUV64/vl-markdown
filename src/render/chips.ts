/**
 * M8 — build-time конструкции как нейтральные «чипы»: `{{ … }}` и фенс-директивы
 * `{include}`, `{openapi}`, `{docstring}`, … Плагин их не раскрывает (нет данных),
 * но показывает, что это раскроется при сборке.
 */

import { eachTextNode, escapeHtml, makeEl, ownerDoc, replaceTextWithHtml } from "../util";

export const BUILD_DIRECTIVES = [
  "include",
  "literalinclude",
  "openapi",
  "jsonschema",
  "docstring",
  "command-output",
  "cli-help",
];

const CHIP_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;
/** Алиас `{…}` для встроенных плейсхолдеров (`{{ page }}` и т. п.), §12.2. */
const PLACEHOLDER_ALIAS_RE = /\{(page|pages|title|chapter|section|date|time|name)\}/g;

/** Инлайн `{{ … }}` → `<span class="vl-chip">`. */
export function applyChips(root: ParentNode): void {
  const doc = ownerDoc(root);
  eachTextNode(root, (node) => {
    if (node.parentElement?.closest(".vl-chip")) return; // уже чип — не оборачиваем повторно
    const original = node.nodeValue ?? "";
    if (!original.includes("{")) return;
    const chip = (body: string) => `<span class="vl-chip" title="build-time">{{\u00a0${body}\u00a0}}</span>`;
    const html = escapeHtml(original)
      .replace(CHIP_RE, (_m, body: string) => chip(body))
      .replace(PLACEHOLDER_ALIAS_RE, (_m, name: string) => chip(name));
    if (html !== escapeHtml(original)) replaceTextWithHtml(doc, node, html);
  });
}

/** Блочный чип для фенс-директивы (`{include} …`). */
export function chipBlock(doc: Document, name: string, argument: string): HTMLElement {
  const label = `{${name}}${argument ? " " + argument : ""}`;
  const el = makeEl(doc, "div", { class: "vl-chip vl-chip-block", title: "build-time" }, label);
  return el;
}
