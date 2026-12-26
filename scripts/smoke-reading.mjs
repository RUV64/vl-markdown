#!/usr/bin/env node
/**
 * Стенд чтения: прогоняет **собранный плагин** по тексту заметок тестового vault
 * и проверяет, что конструкции действительно отрендерились.
 *
 * Зачем: часть проверок (deflist, подписи таблиц, картинки, data-URI, роли)
 * работает только в DOM Obsidian API — unit-тестами это не покрыть, а глазами
 * видно не всё. Здесь Obsidian API заменён заглушками (`scripts/stubs`), DOM
 * собирается linkedom'ом, markdown — markdown-it.
 *
 * Запуск (из каталога плагина):
 *   pnpm run build            # стенд проверяет release/vl-markdown-v.<version>/vl-markdown/main.js
 *   pnpm run smoke:reading    # прогон по тестовому vault
 *
 * Аргументы/переменные:
 *   --vault=<путь>   корень vault Obsidian   (по умолчанию <repo>/docs)
 *   --notes=<путь>   каталог заметок внутри vault (по умолчанию test-vault)
 *   --bundle=<путь>  собранный main.js       (по умолчанию release/vl-markdown-v.<version>/vl-markdown/main.js)
 *   --show=<regex>   печатать HTML секций, чей текст подходит под регулярку
 *
 * Код возврата: 1 — упал шаг плагина или не выполнено ожидание `EXPECT`.
 */

import { createRequire } from "node:module";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { releaseLayout } from "./release-paths.mjs";

const require_ = createRequire(import.meta.url);
const PLUGIN_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RELEASE_PLUGIN_DIR = releaseLayout(PLUGIN_DIR).pluginDir;

/* ─────────────────────────── аргументы ─────────────────────────── */

const arg = (name, fallback) => {
	const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
	return hit ? hit.slice(name.length + 3) : fallback;
};

const vaultRoot = path.resolve(arg("vault", path.join(PLUGIN_DIR, "docs", "etc")));
const notesDir = arg("notes", "test-vault");
const bundlePath = path.resolve(arg("bundle", path.join(RELEASE_PLUGIN_DIR, "main.js")));
const showRe = arg("show", "") ? new RegExp(arg("show", "")) : null;
/**
 * Что передавать пост-процессору как «секцию»:
 *   wrapper — обёртку `<div>` со всем содержимым блока;
 *   element — сам блок (абзац/таблицу/`pre`), если он в секции один.
 * Obsidian в разных случаях даёт то одно, то другое, поэтому плагин обязан
 * работать в обоих режимах — стенд прогоняется дважды.
 */
const sectionRoot = arg("section-root", "wrapper");
/**
 * `--break=deflists` — имитация того, что видит плагин в Obsidian: в абзаце с
 * определениями остаётся только строка термина (Obsidian отдаёт мягкий перенос
 * как `<br>` с отдельными узлами). Проверяет фолбэк «по исходнику секции».
 */
const breakMode = arg("break", "");

/* Ожидания: сколько раз каждая разметка должна встретиться в заметке.
   Значения — минимум (>=), проверяются по всему файлу. */
const EXPECT = {
	"02-структура.md": { "vl-fenced": 4, "vl-pagebreak": 1 },
	"03-списки.md": { dl: 4, dt: 4, dd: 5 },
	"05-таблицы.md": { table: 8, caption: 5 },
	"06-изображения.md": { figure: 3, figcaption: 3, "data-uri": 1 },
	"07-ссылки.md": { "vl-xref": 3, "vl-term": 2, "vl-doc": 1 },
	"10-подстановки.md": { "vl-chip": 5 },
	"11-директивы.md": { "vl-source-directive": 3, table: 2, "vl-chip": 1 },
	"12-условия-разрыв.md": { "vl-pagebreak": 2 },
	"14-колонки.md": { "vl-grid": 1 },
	"15-алиасы.md": { caption: 3 },
};

/* ─────────────────────────── заглушки ─────────────────────────── */

const obsidian = require_("./stubs/obsidian.cjs");
const cmState = require_("./stubs/codemirror-state.cjs");
const cmView = require_("./stubs/codemirror-view.cjs");
const cmLanguage = require_("./stubs/codemirror-language.cjs");

const Module = require_("node:module");
const origLoad = Module._load;
Module._load = function (request, ...rest) {
	if (request === "obsidian") return obsidian;
	if (request === "@codemirror/state") return cmState;
	if (request === "@codemirror/view") return cmView;
	if (request === "@codemirror/language") return cmLanguage;
	return origLoad.call(this, request, ...rest);
};

if (!existsSync(bundlePath)) {
	console.error(`✗ нет сборки: ${bundlePath}\n  соберите: pnpm run build`);
	process.exit(1);
}

const { parseHTML } = require_("linkedom");
const MarkdownIt = require_("markdown-it");

const { document, window } = parseHTML("<html><body></body></html>");
globalThis.document = document;
globalThis.window = window;

const md = new MarkdownIt("commonmark", { html: true, linkify: true });
md.enable("table");
md.enable("strikethrough");

// Директивы рендерятся через Obsidian-овский `MarkdownRenderer.render` — в стенде
// его роль играет наш markdown-it, иначе содержимое директив не появится в DOM.
obsidian.setRenderHook((markdown, el) => {
	el.innerHTML = md.render(markdown);
});

/* ─────────────────────────── «vault» ─────────────────────────── */

const walk = (dir, out = []) => {
	for (const name of readdirSync(dir)) {
		const p = path.join(dir, name);
		if (statSync(p).isDirectory()) walk(p, out);
		else out.push(p);
	}
	return out;
};

const notesRoot = path.join(vaultRoot, notesDir);
if (!existsSync(notesRoot)) {
	console.log(`нет каталога заметок ${notesRoot} — пропуск`);
	process.exit(0);
}
const allFiles = walk(notesRoot);
const rel = (p) => path.relative(vaultRoot, p).split(path.sep).join("/");

const files = new Map();
for (const p of allFiles) if (p.endsWith(".md")) files.set(rel(p), readFileSync(p, "utf8"));

const byName = new Map();
for (const p of allFiles) {
	const base = path.basename(p);
	byName.set(base, p);
	if (base.endsWith(".md")) byName.set(base.slice(0, -3), p);
}

const { TFile } = obsidian;
const asFile = (p) => new TFile(rel(p));

const app = {
	vault: {
		getAbstractFileByPath: (p) => (files.has(p) ? new TFile(p) : null),
		cachedRead: async (f) => (f.path.endsWith(".md") ? files.get(f.path) ?? "" : readFileSync(path.join(vaultRoot, f.path), "utf8")),
		getMarkdownFiles: () => [...files.keys()].map((p) => new TFile(p)),
		getFiles: () => allFiles.map(asFile),
		on: () => ({}),
	},
	metadataCache: {
		getFileCache: () => null,
		getFirstLinkpathDest: (name) => {
			const hit = byName.get(path.basename(name));
			return hit ? asFile(hit) : null;
		},
	},
	workspace: { getActiveViewOfType: () => null, iterateAllLeaves: () => {} },
};

/* ─────────────── секционирование (как делает Obsidian) ─────────────── */

function sections(text) {
	const lines = text.split("\n");
	const out = [];
	const push = (start, endExclusive) => {
		if (endExclusive > start) {
			out.push({
				lineStart: start,
				lineEnd: endExclusive - 1,
				text: lines.slice(start, endExclusive).join("\n"),
			});
		}
	};
	let start = 0;
	let fence = null; // открытый код-фенс ``` / ~~~
	// Obsidian не разрывает код-блок по пустым строкам внутри — не разрываем и мы.
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const fm = /^\s*(`{3,}|~{3,})/.exec(line);
		if (fm) {
			const ch = fm[1][0];
			const len = fm[1].length;
			if (fence === null) fence = { ch, len };
			else if (ch === fence.ch && len >= fence.len) fence = null;
		}
		if (line.trim() !== "" || fence !== null) continue;
		push(start, i);
		start = i + 1;
	}
	push(start, lines.length);
	return out;
}

const MARKERS = {
	dl: /<dl/g,
	dt: /<dt/g,
	dd: /<dd/g,
	caption: /<caption/g,
	figure: /<figure/g,
	figcaption: /<figcaption/g,
	table: /<table/g,
	"vl-fenced": /vl-fenced/g,
	"vl-pagebreak": /vl-pagebreak/g,
	"vl-chip": /vl-chip/g,
	"vl-xref": /vl-xref/g,
	"vl-term": /vl-term/g,
	"vl-doc": /vl-doc/g,
	"vl-grid": /vl-grid/g,
	"vl-label": /vl-label/g,
	"vl-index-list": /vl-index-list/g,
	"vl-source-directive": /vl-source-directive/g,
	"vl-toc": /vl-toc/g,
	"vl-dropdown": /vl-dropdown/g,
	"vl-csv-table": /vl-csv-table/g,
	"vl-blockquote": /vl-blockquote/g,
	"vl-aside": /vl-aside/g,
	"vl-embed": /vl-embed/g,
	"vl-kbd": /vl-kbd/g,
	"vl-code-numbered": /vl-code-numbered/g,
	"data-uri": /src="data:image/g,
};

const count = (html) => {
	const out = {};
	for (const [name, re] of Object.entries(MARKERS)) out[name] = (html.match(re) ?? []).length;
	return out;
};

/* ─────────────────────────── прогон ─────────────────────────── */

const bundleSource = readFileSync(bundlePath, "utf8");
const manifest = existsSync(path.join(RELEASE_PLUGIN_DIR, "manifest.json"))
	? JSON.parse(readFileSync(path.join(RELEASE_PLUGIN_DIR, "manifest.json"), "utf8"))
	: { version: "?" };

const Mod = require_(bundlePath);
const plugin = new Mod.default(app, { id: "vl-markdown", dir: `.obsidian/plugins/vl-markdown` });
await plugin.onload();

const processor = plugin.processors[0];
if (!processor) {
	console.error("✗ плагин не зарегистрировал markdown post-processor");
	process.exit(1);
}

// Свежесть сборки.
const newestSrc = walk(path.join(PLUGIN_DIR, "src"))
	.reduce((acc, p) => Math.max(acc, statSync(p).mtimeMs), 0);
if (statSync(bundlePath).mtimeMs < newestSrc) {
	console.warn("! сборка старше исходников — запустите `pnpm run build`\n");
}

console.log(
	`vl-markdown ${manifest.version} · режим секции: ${sectionRoot}${breakMode ? ` · поломка: ${breakMode}` : ""} · сборка ${bundleSource.length} Б · vault ${vaultRoot}\n`
);

let failed = 0;
const totals = {};
const brokenCodeReport = { restored: 0, lost: 0 };
const perFile = new Map();

for (const [noteRel, text] of [...files.entries()].sort()) {
	const totalsForFile = {};
	for (const s of sections(text)) {
		const wrapper = document.createElement("div");
		wrapper.className = "markdown-preview-section";
		wrapper.innerHTML = md.render(s.text);
		const el =
			sectionRoot === "element" && wrapper.children.length === 1
				? wrapper.firstElementChild
				: wrapper;
		if (breakMode === "code") {
			// Имитация Obsidian: `%% … %%` вырезан из блоков кода.
			for (const pre of wrapper.querySelectorAll("pre")) {
				const code = pre.querySelector("code");
				if (!code || !(code.textContent ?? "").includes("%%")) continue;
				pre.dataset.vlLost = "1";
				code.textContent = code.textContent
					.split("\n")
					.filter((line) => !line.includes("%%"))
					.join("\n");
			}
		}
		if (breakMode === "deflists") {
			for (const p of wrapper.querySelectorAll("p")) {
				const t = p.textContent ?? "";
				if (/^\S[^\n]*\n\s*:(?!:)/.test(t)) p.textContent = t.split("\n")[0];
			}
		}
		const hasContent =
			el.textContent.trim() !== "" || el.matches("img, pre") || el.querySelector("img, pre");
		if (!hasContent) continue;

		const ctx = {
			sourcePath: noteRel,
			getSectionInfo: () => ({ text, lineStart: s.lineStart, lineEnd: s.lineEnd }),
			addChild: () => {},
		};
		try {
			await processor(el, ctx);
		} catch (e) {
			console.log(`  ✗ ${noteRel}: шаг упал на секции «${s.text.split("\n")[0].slice(0, 40)}» — ${e.message}`);
			failed++;
			continue;
		}
		if (breakMode === "code") {
			for (const pre of wrapper.querySelectorAll("pre")) {
				if ((pre.textContent ?? "").includes("%%")) brokenCodeReport.restored++;
				else if (pre.dataset.vlLost) brokenCodeReport.lost++;
			}
		}
		const found = count(wrapper.innerHTML);
		for (const [k, v] of Object.entries(found)) totalsForFile[k] = (totalsForFile[k] ?? 0) + v;
		if (showRe && showRe.test(s.text)) {
			console.log(`  >>> ${el.innerHTML.replace(/\s+/g, " ").slice(0, 400)}`);
		}
	}
	perFile.set(path.basename(noteRel), totalsForFile);
	for (const [k, v] of Object.entries(totalsForFile)) totals[k] = (totals[k] ?? 0) + v;
}

const expected = breakMode ? [] : Object.entries(EXPECT);

// Режим «вырезанных %%»: проверяем, что шаг restore-code вернул текст.
if (breakMode === "code") {
	const restored = brokenCodeReport.restored;
	const lost = brokenCodeReport.lost;
	console.log(`\nrestore-code: вернулось %% в ${restored} блоках, осталось без %% ${lost}`);
	if (lost) {
		console.log("✗ часть блоков кода не восстановлена");
		process.exit(1);
	}
}
for (const [file, wants] of expected) {
	const got = perFile.get(file);
	if (!got) {
		console.log(`  ✗ ${file}: заметка не найдена`);
		failed++;
		continue;
	}
	for (const [marker, min] of Object.entries(wants)) {
		if ((got[marker] ?? 0) >= min) continue;
		console.log(`  ✗ ${file}: ожидалось ${marker} >= ${min}, получено ${got[marker] ?? 0}`);
		failed++;
	}
}

console.log("Рендерится по всем заметкам:");
console.log(
	"  " +
		Object.entries(totals)
			.filter(([, v]) => v > 0)
			.sort((a, b) => b[1] - a[1])
			.map(([k, v]) => `${k}=${v}`)
			.join("  ")
);

if (failed) {
	console.log(`\n✗ проблем: ${failed}`);
	process.exit(1);
}
console.log(`\n✔ шаги плагина без ошибок, ожидания (${expected.length} заметок) выполнены`);
