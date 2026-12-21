/**
 * Инлайн-роли MyST: Obsidian рендерит `` `target` `` как `<code>`, а `{role}`
 * остаётся текстом перед ним. Здесь «склеиваем» пару `{role}` + `<code>`.
 */

import { eachTextNode, ownerDoc } from "../util";

export type RoleRenderer = (target: string, doc: Document) => Node | null;

const ROLE_AT_END = /\{(ref|numref|cite|term|doc|index)\}\s*$/;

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
