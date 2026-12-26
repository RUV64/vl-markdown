#!/usr/bin/env node
/**
 * Поднять версию плагина в трёх файлах сразу:
 *   manifest.json (version), package.json (version), versions.json (запись
 *   «версия → minAppVersion»).
 *
 * По умолчанию растёт последняя цифра (патч) — так помечается каждая сборка:
 *   pnpm run version:bump
 *   pnpm run version:bump -- --minor    (0.2.1 → 0.3.0)
 *   pnpm run version:bump -- --major    (0.2.1 → 1.0.0)
 *
 * Обновлённые `manifest.json`/`versions.json` копируются в release/ обычной
 * сборкой (`pnpm run build`).
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => JSON.parse(readFileSync(path.join(dir, name), "utf8"));
const write = (name, data) => writeFileSync(path.join(dir, name), JSON.stringify(data, null, 2) + "\n", "utf8");

const manifest = read("manifest.json");
const pkg = read("package.json");
const versions = read("versions.json");

const current = String(manifest.version);
const parts = current.split(".").map((n) => Number.parseInt(n, 10));
if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
	console.error(`✗ не разобрал версию «${current}»`);
	process.exit(1);
}

const mode = process.argv.includes("--major") ? "major" : process.argv.includes("--minor") ? "minor" : "patch";
const next =
	mode === "major"
		? [parts[0] + 1, 0, 0]
		: mode === "minor"
			? [parts[0], parts[1] + 1, 0]
			: [parts[0], parts[1], parts[2] + 1];
const version = next.join(".");

manifest.version = version;
pkg.version = version;
versions[version] = versions[version] ?? manifest.minAppVersion ?? "1.13.0";

write("manifest.json", manifest);
write("package.json", pkg);
write("versions.json", versions);

console.log(`vl-markdown: ${current} → ${version} (${mode}) — обновлены manifest.json, package.json, versions.json`);
