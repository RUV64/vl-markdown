#!/usr/bin/env node
/**
 * Проверка ссылок и вложений vault: `[[Заметка]]`, `[[Заметка#Заголовок]]`,
 * `[[Заметка#^блок]]`, `[[#Заголовок]]`, `[[#^блок]]` и картинки
 * `![alt](путь)`.
 *
 * Ловит класс ошибок, которые в Obsidian видны только по месту: ссылка на
 * переименованный заголовок, опечатка в имени заметки, путь картинки, который
 * Obsidian не разрешает.
 *
 * Запуск:
 *   pnpm run check:vault
 *   node scripts/check-vault-links.mjs [<корень vault>] [<каталог заметок>]
 *
 * Код возврата: 1 — есть проблемы.
 */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(PLUGIN_DIR, "../..");

const vaultRoot = path.resolve(process.argv[2] ?? path.join(REPO_ROOT, "docs"));
const notesDir = process.argv[3] ?? "vl-markdown/test-vault";
const root = path.join(vaultRoot, notesDir);

const walk = (dir, out = []) => {
	for (const name of readdirSync(dir)) {
		const p = path.join(dir, name);
		if (statSync(p).isDirectory()) walk(p, out);
		else out.push(p);
	}
	return out;
};

if (!existsSync(root)) {
	console.log(`нет каталога заметок ${root} — пропуск`);
	process.exit(0);
}

const all = walk(root);
const md = all.filter((p) => p.endsWith(".md"));

/** Имя заметки/файла без расширения и с ним — Obsidian ищет по обоим. */
const byName = new Map();
for (const p of all) {
	const base = path.basename(p);
	byName.set(base, p);
	if (base.endsWith(".md")) byName.set(base.slice(0, -3), p);
}

const cache = new Map();
const textOf = (p) => {
	if (!cache.has(p)) cache.set(p, readFileSync(p, "utf8"));
	return cache.get(p);
};

/** Ссылки/вложения внутри кода не считаем (примеры синтаксиса). */
const stripCode = (text) => text.replace(/```[\s\S]*?```/g, "\n").replace(/`[^`\n]*`/g, " ");

const headingsOf = (text) =>
	new Set(
		[...stripCode(text).matchAll(/^#{1,6}\s+(.*)$/gm)].map((m) =>
			m[1].replace(/\s*\{#.*?\}\s*$/, "").trim()
		)
	);

const blocksOf = (text) =>
	new Set([...stripCode(text).matchAll(/\^([\p{L}\p{N}][\p{L}\p{N}-]*)/gu)].map((m) => m[1]));

const problems = [];
const report = (name, msg) => problems.push(`${name}: ${msg}`);

for (const p of md) {
	const name = path.basename(p);
	const body = stripCode(textOf(p));
	const headings = headingsOf(textOf(p));
	const blocks = blocksOf(textOf(p));

	const checkAnchor = (headings, blocks, anchor, label) => {
		if (!anchor) return;
		if (anchor.startsWith("^")) {
			const id = anchor.slice(1);
			if (!blocks.has(id)) report(name, `${label} — блок ^${id} не найден`);
		} else if (!headings.has(anchor)) {
			report(name, `${label} — заголовок «${anchor}» не найден`);
		}
	};

	for (const m of body.matchAll(/!?\[\[([^\]\n]+?)\]\]/g)) {
		const raw = m[1];
		// `[[Заметка|текст]]`, `[[…\|…]]` в таблицах.
		const target = raw.split("\\")[0].split("|")[0].trim();
		if (!target) continue;
		const hash = target.indexOf("#");
		const file = hash === -1 ? target : target.slice(0, hash);
		const anchor = hash === -1 ? "" : target.slice(hash + 1);

		if (!file) {
			checkAnchor(headings, blocks, anchor, `[[${raw}]]`);
			continue;
		}
		const dest = byName.get(path.basename(file));
		if (!dest) {
			report(name, `[[${raw}]] — файла «${file}» нет в vault`);
			continue;
		}
		if (!dest.endsWith(".md")) continue; // вложение картинки/файла — якорей нет
		checkAnchor(headingsOf(textOf(dest)), blocksOf(textOf(dest)), anchor, `[[${raw}]]`);
	}

	for (const m of body.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) {
		const url = m[1];
		if (/^(https?:|data:|app:)/.test(url)) continue;
		if (!byName.has(path.basename(decodeURIComponent(url)))) {
			report(name, `картинка «${url}» — файла с таким именем нет в vault`);
		}
	}
}

for (const pr of problems) console.log("  ✗", pr);
console.log(
	problems.length
		? `\n✗ проблем: ${problems.length}`
		: `✔ ссылки, якоря и вложения в порядке (${md.length} заметок)`
);
process.exit(problems.length ? 1 : 0);
