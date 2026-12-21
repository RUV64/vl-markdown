/**
 * Ссылочные роли `{term}` (термин глоссария) и `{doc}` (документ) — VL Markdown §7.
 *
 * VaultLine резолвит их при сборке (глоссарий/реестр документов); в Obsidian
 * этих данных нет, поэтому показываем нейтральный маркер с целью в data-атрибуте
 * (как `{index}` для указателя), а не пытаемся разрешить.
 */
import { makeEl } from "../util";
import { splitRoleTarget } from "./roles";

/** `{term}`термин`` → `<span class="vl-term" data-term="…">`. */
export function termNode(target: string, doc: Document): Node {
  const { label, value } = splitRoleTarget(target);
  return makeEl(doc, "span", { class: "vl-term", "data-term": value }, label);
}

/** `{doc}`путь`` → `<span class="vl-doc" data-doc="…">`. */
export function docNode(target: string, doc: Document): Node {
  const { label, value } = splitRoleTarget(target);
  return makeEl(doc, "span", { class: "vl-doc", "data-doc": value, title: `документ: ${value}` }, label);
}
