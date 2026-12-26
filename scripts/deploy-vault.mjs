#!/usr/bin/env node
/**
 * Разложить собранный плагин в vault Obsidian (по умолчанию репозиторный
 * `docs/.obsidian/plugins/vl-markdown`).
 *
 *   pnpm run build && pnpm run deploy:vault
 *   pnpm run release:local            # bump + build + deploy одной командой
 *   pnpm run deploy:vault -- --vault=/путь/к/vault
 *
 * После копирования Obsidian держит старый код в памяти — перезапустите
 * приложение или перевключите плагин. Проверка: команда «VL: Диагностика».
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { releaseLayout } from "./release-paths.mjs";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(dir, "../..");

const arg = (name, fallback) => {
	const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
	return hit ? hit.slice(name.length + 3) : fallback;
};

const source = releaseLayout(dir).pluginDir;
const vault = path.resolve(arg("vault", path.join(repoRoot, "docs")));
const target = path.join(vault, ".obsidian/plugins/vl-markdown");

if (!existsSync(source)) {
	console.error(`✗ нет сборки: ${source}\n  соберите: pnpm run build`);
	process.exit(1);
}
if (!existsSync(path.join(vault, ".obsidian"))) {
	console.error(`✗ в «${vault}» нет каталога .obsidian — это не vault Obsidian`);
	process.exit(1);
}

mkdirSync(target, { recursive: true });
const copied = [];
for (const name of readdirSync(source)) {
	copyFileSync(path.join(source, name), path.join(target, name));
	copied.push(name);
}
const version = JSON.parse(readFileSync(path.join(source, "manifest.json"), "utf8")).version;
console.log(`vl-markdown ${version} → ${target}\n  ${copied.join(", ")}`);
console.log("Перезапустите Obsidian (или перевключите плагин); проверка — команда «VL: Диагностика».");
