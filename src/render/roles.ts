/**
 * Инлайн-роли MyST: Obsidian рендерит `` `target` `` как `<code>`, а `{role}`
 * остаётся текстом перед ним. Здесь «склеиваем» пару `{role}` + `<code>`.
 */

import { eachTextNode, ownerDoc } from "../util";
import { SIMPLE_ROLE_NAMES } from "./inline-roles";

export type RoleRenderer = (target: string, doc: Document) => Node | null;

/** Роли-ссылки: тот же резолвер меток, что у `[#kind:label]`. */
export const REF_ROLE_NAMES = ["ref", "numref", "eq", "prf:ref", "proof:ref"];
/** Варианты `{cite:*}` (фолбэк — базовая нумерованная / author-date цитата). */
export const CITE_ROLE_NAMES = [
  "cite",
  "cite:p",
  "cite:t",
  "cite:ps",
  "cite:ts",
  "cite:ct",
  "cite:cts",
  "cite:alp",
  "cite:alps",
  "cite:label",
  "cite:labelpar",
  "cite:year",
  "cite:yearpar",
  "cite:author",
  "cite:authors",
  "cite:authorpar",
  "cite:authorpars",
  "cite:cauthor",
  "cite:cauthors",
];
/** Роли, которым нужен внешний контекст (резолвер меток / Obsidian API). */
export const CONTEXT_ROLE_NAMES = ["term", "doc", "index", "math"];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Все известные роли; длинные имена — раньше коротких (`cite:p` до `cite`). */
const ALL_ROLE_NAMES = [
  ...REF_ROLE_NAMES,
  ...CITE_ROLE_NAMES,
  ...CONTEXT_ROLE_NAMES,
  ...SIMPLE_ROLE_NAMES,
].sort((a, b) => b.length - a.length);

const ROLE_AT_END = new RegExp(`\\{(${ALL_ROLE_NAMES.map(escapeRe).join("|")})\\}\\s*$`);

/** Разбирает `label <target>`; при отсутствии `<…>` label === target. */
export function splitRoleTarget(target: string): { label: string; value: string } {
  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  if (m) return { label: m[1].trim() || m[2].trim(), value: m[2].trim() };
  return { label: target, value: target };
}

export function applyRoles(root: ParentNode, handlers: Record<string, RoleRenderer>): void {
  const doc = ownerDoc(root);
  eachTextNode(root, (node) => {
    const data = node.nodeValue ?? "";
    const m = ROLE_AT_END.exec(data);
    if (!m) return;
    let sib: Node | null = node.nextSibling;
    while (sib && sib.nodeType === 3 && !(sib.nodeValue ?? "").trim()) sib = sib.nextSibling;
    if (!sib || sib.nodeType !== 1 || (sib as Element).tagName !== "CODE") return;
    const handler = handlers[m[1]];
    if (!handler) return;
    const rendered = handler((sib.textContent ?? "").trim(), doc);
    if (!rendered) return;
    node.nodeValue = data.slice(0, m.index);
    (sib as ChildNode).replaceWith(rendered);
  });
}
