/**
 * Единый markdown-it-конвейер плагина.
 *
 * Плагины заявляют о себе через `registerMdPlugin()` (см. registry.ts);
 * конвейер собирается из реестра в порядке `order`. Это позволяет добавлять
 * плагины и менять порядок без правки фабрики.
 */

import MarkdownIt from "markdown-it";
import { colonFencePlugin, mystBlockPlugin } from "markdown-it-myst-extras";

import { parseTableCaption } from "./mmd-table";
import { listMdPlugins, registerMdPlugin, setMdPluginOrder } from "./registry";

export { listMdPlugins, registerMdPlugin, setMdPluginOrder };

/**
 * `==выделение==` (Obsidian) → `<mark>`. markdown-it такого не умеет, а в
 * контейнерах `:::` и ячейках мы рендерим markdown сами.
 */
export function markPlugin(md: MarkdownIt): void {
	md.inline.ruler.before("emphasis", "vl_mark", (state, silent) => {
		const src = state.src;
		const start = state.pos;
		if (src.charCodeAt(start) !== 0x3d || src.charCodeAt(start + 1) !== 0x3d) return false;
		if (src.charCodeAt(start - 1) === 0x3d || src.charCodeAt(start + 2) === 0x3d) return false; // `===` — не выделение
		const end = src.indexOf("==", start + 2);
		if (end === -1) return false;
		const content = src.slice(start + 2, end);
		if (!content || content.includes("\n")) return false;
		if (!silent) {
			state.push("mark_open", "mark", 1).markup = "==";
			state.push("text", "", 0).content = content;
			state.push("mark_close", "mark", -1).markup = "==";
		}
		state.pos = end + 2;
		return true;
	});
}

/**
 * MMD-подпись таблицы (`[Текст]` / `Table: Текст` / `: Текст` — строкой сразу
 * после таблицы) → `<caption>`. markdown-it делает из неё лишнюю строку
 * таблицы (в контейнерах `:::` и ячейках), поэтому переносим её в подпись.
 */
export function mmdCaptionPlugin(md: MarkdownIt): void {
	md.core.ruler.push("vl_mmd_caption", (state) => {
		const toks = state.tokens;
		for (let i = 0; i < toks.length; i++) {
			if (toks[i].type !== "table_open") continue;
			let end = i;
			while (end < toks.length && toks[end].type !== "table_close") end++;
			let tbody = -1;
			for (let j = end - 1; j > i; j--) {
				if (toks[j].type === "tbody_open") {
					tbody = j;
					break;
				}
			}
			if (tbody === -1) continue;
			let trOpen = -1;
			for (let j = end - 1; j > tbody; j--) {
				if (toks[j].type === "tr_open") {
					trOpen = j;
					break;
				}
			}
			if (trOpen === -1) continue;
			let trClose = trOpen;
			while (trClose < end && toks[trClose].type !== "tr_close") trClose++;
			const cells = toks.slice(trOpen + 1, trClose).filter((t) => t.type === "inline");
			if (cells.length === 0) continue;
			const cap = parseTableCaption(cells[0].content.trim());
			if (!cap) continue;
			if (cells.slice(1).some((c) => c.content.trim() !== "")) continue;
			const inline = new state.Token("inline", "", 0);
			inline.content = cap.text;
			inline.children = [];
			state.md.inline.parse(cap.text, state.md, state.env, inline.children);
			const open = new state.Token("caption_open", "caption", 1);
			const close = new state.Token("caption_close", "caption", -1);
			toks.splice(trOpen, trClose - trOpen + 1, open, inline, close);
		}
		return true;
	});
}

/** Регистрация встроенных markdown-it плагинов (самозаявление). */
function registerBuiltinMdPlugins(): void {
	// idempotent: registry — Map
	registerMdPlugin({ id: "myst-block", order: 10, apply: (md) => md.use(mystBlockPlugin) });
	registerMdPlugin({ id: "colon-fence", order: 20, apply: (md) => md.use(colonFencePlugin) });
	registerMdPlugin({ id: "mark", order: 30, apply: markPlugin });
	registerMdPlugin({ id: "mmd-caption", order: 40, apply: mmdCaptionPlugin });
}

registerBuiltinMdPlugins();

/** Профиль markdown-it (этап 3): единый набор правил/опций конвейера.
 *  Сверяется с `spec/markdown-profile.json` тестом (дрейф профиля виден). */
export const MARKDOWN_PROFILE = {
	engine: "markdown-it",
	core: "commonmark",
	options: { html: true, linkify: true },
	enable: ["table", "strikethrough", "smartquotes", "replacements"],
} as const;

export interface CreateMarkdownOptions {
	/** Дополнительные плагины (регистрируются перед сборкой, с заданным order). */
	extraPlugins?: Array<{ id: string; order: number; apply: (md: MarkdownIt) => void }>;
}

export function createVLMarkdown(opts: CreateMarkdownOptions = {}): MarkdownIt {
	if (opts.extraPlugins) for (const p of opts.extraPlugins) registerMdPlugin(p);
	const md = new MarkdownIt(MARKDOWN_PROFILE.core, {
		html: MARKDOWN_PROFILE.options.html,
		linkify: MARKDOWN_PROFILE.options.linkify,
	});
	for (const rule of MARKDOWN_PROFILE.enable) md.enable(rule);
	for (const p of listMdPlugins()) p.apply(md);
	return md;
}

/** Инлайн-рендер markdown (без обёртки в `<p>`). */
export function renderInline(md: MarkdownIt, text: string): string {
	return md.renderInline(text);
}

/** Блочный рендер markdown-фрагмента (для виджетов/ячеек колонок). */
export function renderFragment(md: MarkdownIt, text: string): string {
	return md.render(text);
}
