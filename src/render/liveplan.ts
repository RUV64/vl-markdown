/**
 * Планирование блочных конструкций Live Preview — чистая функция.
 *
 * Разбор документа выполняется **один раз** в `parseModel(text)` (`ir.ts`):
 * проходы ниже только выбирают из готовой модели нужные блоки и применяют
 * `covered`/маску кода. Порядок проходов явный (`order`), меняется
 * `setLiveBlockPassOrder()`.
 */

import type { ColumnBlock } from "./columns";
import type { DefListRange } from "./deflist";
import type { FenceBlock } from "./fences";
import { parseModel, maskTexts } from "./ir";
import { constructLabel } from "./labels";
import { isMmdTable } from "./mmd-table";
import type { DirectiveFence } from "./myst";
import type { NumlistItem } from "./numlist";
import {
	listLiveBlockPasses,
	registerLiveBlockPass,
	setLiveBlockPassOrder,
	type LivePassContext,
} from "./registry";

/** Флаги настроек, влияющие на план блоков. */
export interface LivePlanSettings {
	enableColumns: boolean;
	enableMath: boolean;
	enableFencedDivs: boolean;
	enablePageBreak: boolean;
	enableDirectives: boolean;
	enableTables: boolean;
	enableDefLists: boolean;
	enableNumlist: boolean;
}

export type LiveBlockPlan =
	| { kind: "columns"; startLine: number; endLine: number; block: ColumnBlock }
	| { kind: "math"; startLine: number; endLine: number; content: string }
	| { kind: "fenced-div"; startLine: number; endLine: number; block: FenceBlock }
	| { kind: "directive"; startLine: number; endLine: number; fence: DirectiveFence; label: string }
	| { kind: "table"; startLine: number; endLine: number; lines: string[] }
	| { kind: "grid-table"; startLine: number; endLine: number; html: string; raw: string }
	| { kind: "def-list"; startLine: number; endLine: number; range: DefListRange }
	| { kind: "numlist"; startLine: number; endLine: number; item: NumlistItem }
	| { kind: "page-break"; startLine: number; endLine: number };

export interface PlanOptions {
	/** Инлайн-рендер ячеек grid-таблиц (обычно `renderInline(md, t)`). */
	inline?: (text: string) => string;
	/**
	 * Истина, если блок пересекается с курсором (тогда виджет не строится —
	 * показывается исходник). Аргументы — 0-based номера строк.
	 */
	isEditing?: (fromLine: number, toLine: number) => boolean;
}

/**
 * Есть ли в таблице VL-разметка. Такие таблицы Obsidian рисует своим виджетом,
 * и наши инлайн-декорации внутри перекрытого диапазона не видны — поэтому
 * рисуем таблицу сами (как MMD-таблицы).
 */
export function tableHasVlMarkup(lines: string[]): boolean {
	const text = lines.join("\n");
	return (
		/\[#\s*[^\]]+?\s*\]/.test(text) || // ссылка-подпись `[#fig:label]`
		/\{(?:ref|numref|term|doc|cite|index)\}`/.test(text) || // роли
		/\{\{/.test(text) || // подстановка `{{ … }}`
		/\{[#.][^}]*\}/.test(text) // атрибут `{#id}`/`{.class}`
	);
}

function cover(covered: Set<number>, startLine: number, endLine: number): void {
	for (let ln = startLine + 1; ln <= endLine + 1; ln++) covered.add(ln);
}

function isCovered(covered: Set<number>, startLine: number): boolean {
	return covered.has(startLine + 1);
}

/* ───────────────────────────── проходы (саморегистрация) ───────────────────── */

function registerBuiltinLivePasses(): void {
	registerLiveBlockPass({
		id: "columns",
		order: 10,
		phase: "block",
		setting: "enableColumns",
		collect(ctx) {
			const out: LiveBlockPlan[] = [];
			for (const block of ctx.model.columns) {
				if (isCovered(ctx.covered, block.startLine) || ctx.insideFence(block.startLine)) continue;
				out.push({ kind: "columns", startLine: block.startLine, endLine: block.endLine, block });
			}
			return out;
		},
	});

	registerLiveBlockPass({
		id: "math",
		order: 20,
		phase: "block",
		setting: "enableMath",
		collect(ctx) {
			const out: LiveBlockPlan[] = [];
			for (const fence of ctx.model.math) {
				if (isCovered(ctx.covered, fence.startLine)) continue;
				out.push({ kind: "math", startLine: fence.startLine, endLine: fence.endLine, content: fence.content });
			}
			return out;
		},
	});

	// Fenced div `::: {.class}` и алиас разрыва `::: {.page-break}` — до таблиц,
	// чтобы контейнер забирал содержимое целиком.
	registerLiveBlockPass({
		id: "fenced-div",
		order: 30,
		phase: "block",
		enabled: (s) => s.enableFencedDivs || s.enableColumns || s.enablePageBreak,
		collect(ctx) {
			const out: LiveBlockPlan[] = [];
			for (const block of ctx.model.fences) {
				if (isCovered(ctx.covered, block.startLine) || ctx.insideFence(block.startLine)) continue;
				if (block.node.info.classes.includes("grid")) continue; // сетки — виджет колонок
				out.push({ kind: "fenced-div", startLine: block.startLine, endLine: block.endLine, block });
			}
			return out;
		},
	});

	registerLiveBlockPass({
		id: "directives",
		order: 40,
		phase: "block",
		setting: "enableDirectives",
		collect(ctx) {
			const out: LiveBlockPlan[] = [];
			for (const fence of ctx.model.directives) {
				if (isCovered(ctx.covered, fence.startLine)) continue;
				out.push({
					kind: "directive",
					startLine: fence.startLine,
					endLine: fence.endLine,
					fence,
					label: constructLabel("directive", { name: fence.name, arg: fence.arg }),
				});
			}
			return out;
		},
	});

	registerLiveBlockPass({
		id: "tables",
		order: 50,
		phase: "block",
		setting: "enableTables",
		collect(ctx) {
			const out: LiveBlockPlan[] = [];
			for (const r of ctx.model.tables) {
				if (ctx.insideFence(r.startLine)) continue;
				// Обычные GFM-таблицы не трогаем, но если внутри VL-разметка — рисуем сами.
				if (!isMmdTable(r.lines) && !tableHasVlMarkup(r.lines)) continue;
				let overlaps = false;
				for (let ln = r.startLine + 1; ln <= r.endLine + 1; ln++) if (ctx.covered.has(ln)) overlaps = true;
				if (overlaps) continue;
				out.push({ kind: "table", startLine: r.startLine, endLine: r.endLine, lines: r.lines });
			}
			for (const g of ctx.model.grids) {
				if (isCovered(ctx.covered, g.startLine) || ctx.insideFence(g.startLine)) continue;
				out.push({
					kind: "grid-table",
					startLine: g.startLine,
					endLine: g.endLine,
					html: g.html,
					raw: g.lines.join("\n"),
				});
			}
			return out;
		},
	});

	registerLiveBlockPass({
		id: "def-list",
		order: 60,
		phase: "block",
		setting: "enableDefLists",
		collect(ctx) {
			const out: LiveBlockPlan[] = [];
			for (const range of ctx.model.defLists) {
				if (isCovered(ctx.covered, range.startLine)) continue;
				out.push({ kind: "def-list", startLine: range.startLine, endLine: range.endLine, range });
			}
			return out;
		},
	});

	// Пункты `:::{numlist}` — каждый пункт отдельным виджетом (директива скрыта
	// в `livepreview.ts`). Идут после блоков, чтобы не отбирать их строки.
	registerLiveBlockPass({
		id: "numlist",
		order: 70,
		phase: "block",
		setting: "enableNumlist",
		collect(ctx) {
			const out: LiveBlockPlan[] = [];
			for (const item of ctx.model.numlist.items) {
				if (isCovered(ctx.covered, item.line)) continue;
				out.push({ kind: "numlist", startLine: item.line, endLine: item.line, item });
			}
			return out;
		},
	});
}

registerBuiltinLivePasses();

// Конструкции, регистрируемые фасадом (план; рендер — в livepreview).
import "./constructs/page-break";

export { registerLiveBlockPass, setLiveBlockPassOrder, listLiveBlockPasses };

/** Включён ли проход по настройкам (декларативно). */
function passEnabled(pass: { setting?: keyof LivePlanSettings; enabled?: (s: LivePlanSettings) => boolean }, settings: LivePlanSettings): boolean {
	if (pass.enabled) return pass.enabled(settings);
	if (!pass.setting) return true;
	return Boolean(settings[pass.setting]);
}

/** План блочных конструкций документа (единый разбор — `parseModel`). */
export function planLiveBlocks(
	text: string,
	settings: LivePlanSettings,
	options: PlanOptions = {}
): LiveBlockPlan[] {
	const plans: LiveBlockPlan[] = [];
	const inline = options.inline ?? ((t: string) => t);
	const isEditing = options.isEditing ?? (() => false);

	const { mask: allMask, vlText, plainText } = maskTexts(text);
	const model = parseModel(text, { inline });

	const covered = new Set<number>();
	const insideFence = (startLine: number): boolean => allMask[startLine] === true;

	const ctx: LivePassContext = {
		model,
		text,
		vlText,
		plainText,
		codeMask: allMask,
		covered,
		insideFence,
		isEditing,
		inline,
	};

	for (const pass of listLiveBlockPasses()) {
		if (!passEnabled(pass, settings)) continue;
		for (const plan of pass.collect(ctx)) {
			if (isEditing(plan.startLine, plan.endLine)) continue;
			plans.push(plan);
			cover(covered, plan.startLine, plan.endLine);
		}
	}

	return mergeAdjacentDefLists(plans, text);
}

/** Между строками только пустые строки (или ничего). */
function onlyBlankBetween(lines: string[], afterLine: number, beforeLine: number): boolean {
	for (let i = afterLine + 1; i < beforeLine; i++) {
		if ((lines[i] ?? "").trim() !== "") return false;
	}
	return true;
}

/**
 * Сливает соседние блоки-определения, разделённые только пустыми строками, в
 * один виджет (как в Preview). В Live Edit иначе каждый блок — отдельный виджет.
 */
export function mergeAdjacentDefLists(plans: LiveBlockPlan[], text: string): LiveBlockPlan[] {
	const lines = text.split(/\r?\n/);
	const out: LiveBlockPlan[] = [];
	for (const plan of plans) {
		const prev = out[out.length - 1];
		if (
			prev?.kind === "def-list" &&
			plan.kind === "def-list" &&
			onlyBlankBetween(lines, prev.endLine, plan.startLine)
		) {
			out[out.length - 1] = {
				kind: "def-list",
				startLine: prev.startLine,
				endLine: plan.endLine,
				range: {
					startLine: prev.startLine,
					endLine: plan.endLine,
					term: prev.range.term,
					defs: [...prev.range.defs, ...plan.range.defs],
				},
			};
			continue;
		}
		out.push(plan);
	}
	return out;
}
