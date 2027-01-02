/** Фазы конвейера (явный порядок). Внутри фазы — числовой `order`. */
export const PHASE_ORDER = {
	normalize: 10,
	structure: 20,
	block: 30,
	inline: 40,
	post: 50,
} as const;

export type Phase = keyof typeof PHASE_ORDER;

export interface Ordered {
	id: string;
	order: number;
	phase?: Phase;
	/** Декларативные зависимости (мягкие): после этих id, если они есть. */
	after?: readonly string[];
}

export function phaseOf(x: Ordered): number {
	return x.phase ? PHASE_ORDER[x.phase] : PHASE_ORDER.block;
}

/**
 * Топологическая сортировка с устойчивым тай-брейком:
 * база — `phase → order → id`, поверх — мягкие `after`-зависимости (Kahn).
 * Циклы не ломают результат: оставшиеся узлы добавляются в базовом порядке.
 */
export function sortOrdered<T extends Ordered>(items: readonly T[]): T[] {
	const base = [...items].sort(
		(a, b) => phaseOf(a) - phaseOf(b) || a.order - b.order || a.id.localeCompare(b.id)
	);
	const pos = new Map(base.map((it, i) => [it.id, i]));
	const n = base.length;
	const indeg = new Array<number>(n).fill(0);
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (let i = 0; i < n; i++) {
		for (const dep of base[i].after ?? []) {
			const j = pos.get(dep);
			if (j != null && j !== i) {
				adj[j].push(i);
				indeg[i] += 1;
			}
		}
	}
	const ready: number[] = [];
	for (let i = 0; i < n; i++) if (indeg[i] === 0) ready.push(i);
	const used = new Array<boolean>(n).fill(false);
	const out: T[] = [];
	while (out.length < n) {
		if (ready.length === 0) {
			for (let i = 0; i < n; i++) if (!used[i]) { used[i] = true; out.push(base[i]); }
			break;
		}
		ready.sort((a, b) => a - b);
		const i = ready.shift() as number;
		if (used[i]) continue;
		used[i] = true;
		out.push(base[i]);
		for (const k of adj[i]) {
			indeg[k] -= 1;
			if (indeg[k] === 0) ready.push(k);
		}
	}
	return out;
}
