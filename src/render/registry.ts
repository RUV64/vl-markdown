/**
 * Реестры для markdown-it плагинов и блочных проходов Live Preview.
 *
 * (Отдельный файл, чтобы чистые/DOM-модули не тянули obsidian-типы.
 * Директивы — в directive-registry.ts, роли — в role-registry.ts,
 * порядок чтения — в reading-pass-registry.ts / reading.ts.)
 */

import type MarkdownIt from "markdown-it";
import { sortOrdered, type Ordered } from "./order";
import type { VlDocumentModel } from "./ir";

/* ───────────────────────────── markdown-it плагины ───────────────────────── */

export interface MdPluginSpec extends Ordered {
	apply: (md: MarkdownIt) => void;
}

const mdPlugins = new Map<string, MdPluginSpec>();

export function registerMdPlugin(spec: MdPluginSpec): void {
	mdPlugins.set(spec.id, spec);
}

export function listMdPlugins(): MdPluginSpec[] {
	return sortOrdered([...mdPlugins.values()]);
}

export function setMdPluginOrder(order: Record<string, number>): void {
	for (const [id, v] of Object.entries(order)) {
		const s = mdPlugins.get(id);
		if (s) s.order = v;
	}
}

export function resetMdPluginRegistry(): void {
	mdPlugins.clear();
}

/* ───────────────────────────── блочные проходы (LP) ───────────────────────── */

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
	| { kind: "columns"; startLine: number; endLine: number; block: import("./columns").ColumnBlock }
	| { kind: "math"; startLine: number; endLine: number; content: string }
	| { kind: "fenced-div"; startLine: number; endLine: number; block: import("./fences").FenceBlock }
	| { kind: "directive"; startLine: number; endLine: number; fence: import("./myst").DirectiveFence; label: string }
	| { kind: "table"; startLine: number; endLine: number; lines: string[] }
	| { kind: "grid-table"; startLine: number; endLine: number; html: string; raw: string }
	| { kind: "def-list"; startLine: number; endLine: number; range: import("./deflist").DefListRange }
	| { kind: "numlist"; startLine: number; endLine: number; item: import("./numlist").NumlistItem }
	| { kind: "page-break"; startLine: number; endLine: number };

export interface LivePassContext {
	/** Единый разбор документа (`parseModel`): проходы выбирают из него. */
	model: VlDocumentModel;
	text: string;
	vlText: string;
	plainText: string;
	codeMask: boolean[];
	covered: Set<number>;
	insideFence: (line: number) => boolean;
	isEditing: (fromLine: number, toLine: number) => boolean;
	inline: (text: string) => string;
}

export interface LiveBlockPass extends Ordered {
	/** Какой флаг настроек включает проход (null — всегда). */
	setting?: keyof LivePlanSettings;
	/** Декларативное включение (приоритет над `setting`). */
	enabled?: (s: LivePlanSettings) => boolean;
	collect: (ctx: LivePassContext) => LiveBlockPlan[];
}

const livePasses = new Map<string, LiveBlockPass>();

export function registerLiveBlockPass(pass: LiveBlockPass): void {
	livePasses.set(pass.id, pass);
}

export function listLiveBlockPasses(): LiveBlockPass[] {
	return sortOrdered([...livePasses.values()]);
}

export function setLiveBlockPassOrder(order: Record<string, number>): void {
	for (const [id, v] of Object.entries(order)) {
		const s = livePasses.get(id);
		if (s) s.order = v;
	}
}

export function resetLiveBlockPassRegistry(): void {
	livePasses.clear();
}
