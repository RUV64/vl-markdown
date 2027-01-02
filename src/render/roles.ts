/**
 * Инлайн-роли MyST: Obsidian рендерит `` `target` `` как `<code>`, а `{role}`
 * остаётся текстом перед ним. Здесь «склеиваем» пару `{role}` + `<code>`.
 *
 * Наборы имён ролей заявляются через реестр (`registerRoleSpec`) — это даёт
 * единый источник правды и возможность поменять состав/порядок без правки
 * распознавателя.
 */

import { eachTextNode, ownerDoc } from "../util";
import { CITE_ROLE_NAMES, CONTEXT_ROLE_NAMES, REF_ROLE_NAMES, SIMPLE_ROLE_NAMES } from "./spec-data";
import { aliasRoleNames } from "./aliases";
import { allRoleNames, registerRoleSpec, roleNamesByKind } from "./role-registry";

export type RoleRenderer = (target: string, doc: Document) => Node | null;

export { CITE_ROLE_NAMES, CONTEXT_ROLE_NAMES, REF_ROLE_NAMES };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Регистрация встроенных наборов ролей (самозаявление). */
function registerBuiltinRoles(): void {
	registerRoleSpec({ id: "ref", kind: "ref", names: REF_ROLE_NAMES, order: 10 });
	registerRoleSpec({ id: "cite", kind: "cite", names: CITE_ROLE_NAMES, order: 20 });
	registerRoleSpec({ id: "context", kind: "context", names: CONTEXT_ROLE_NAMES, order: 30 });
	registerRoleSpec({ id: "simple", kind: "simple", names: SIMPLE_ROLE_NAMES, order: 40 });
}

registerBuiltinRoles();

/** Все известные роли; длинные имена — раньше коротких (`cite:p` до `cite`). */
function getAllRoleNames(): string[] {
	// Берём из реестра (источник правды), с фолбэком на константы при пустом реестре.
	const fromRegistry = allRoleNames();
	const aliases = aliasRoleNames();
	const names =
		fromRegistry.length > 0
			? fromRegistry
			: [...REF_ROLE_NAMES, ...CITE_ROLE_NAMES, ...CONTEXT_ROLE_NAMES, ...SIMPLE_ROLE_NAMES];
	// Длинные имена раньше коротких; алиасы — в общем списке (для регэкспа).
	return [...names, ...aliases].sort((a, b) => b.length - a.length || a.localeCompare(b));
}

function roleRegex(): RegExp {
	const names = getAllRoleNames();
	return new RegExp(`\\{(${names.map(escapeRe).join("|")})\\}\\s*$`);
}

/** Разбирает `label <target>`; при отсутствии `<…>` label === target. */
export function splitRoleTarget(target: string): { label: string; value: string } {
	const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
	if (m) return { label: m[1].trim() || m[2].trim(), value: m[2].trim() };
	return { label: target, value: target };
}

export function applyRoles(root: ParentNode, handlers: Record<string, RoleRenderer>): void {
	const doc = ownerDoc(root);
	const ROLE_AT_END = roleRegex();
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

/** Публичный доступ к именам из реестра (для тестов/диагностики). */
export function registeredRoleNames(kind?: "ref" | "cite" | "context" | "simple"): string[] {
	if (!kind) return getAllRoleNames();
	const names = roleNamesByKind(kind);
	return names.length ? names : getAllRoleNames();
}
