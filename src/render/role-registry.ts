/**
 * Реестр ролей (чистый, без Obsidian).
 *
 * Роли заявляют о себе здесь: имя/алиасы + вид. Распознаватель (`applyRoles`)
 * и Live Preview берут список имён из реестра, поэтому новая роль добавляется
 * регистрацией, а не правкой нескольких списков.
 */

export type RoleKind = "ref" | "cite" | "context" | "simple";

export interface RoleSpec {
	id: string;
	kind: RoleKind;
	names: readonly string[];
	/** Порядок группы (для стабильного перечисления). */
	order: number;
}

const specs = new Map<string, RoleSpec>();

export function registerRoleSpec(spec: RoleSpec): void {
	specs.set(spec.id, { ...spec, names: [...spec.names] });
}

export function listRoleSpecs(): RoleSpec[] {
	return [...specs.values()].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export function roleNamesByKind(kind: RoleKind): string[] {
	const out: string[] = [];
	for (const s of specs.values()) if (s.kind === kind) out.push(...s.names);
	return out;
}

export function allRoleNames(): string[] {
	const names: string[] = [];
	for (const s of specs.values()) for (const n of s.names) names.push(n);
	// длинные раньше коротких (cite:p до cite) — чтобы матч был однозначным
	return names.sort((a, b) => b.length - a.length || a.localeCompare(b));
}

export function clearRoleSpecs(): void {
	specs.clear();
}

export function setRoleSpecOrder(patch: Record<string, number>): void {
	for (const [id, order] of Object.entries(patch)) {
		const s = specs.get(id);
		if (s) s.order = order;
	}
}
