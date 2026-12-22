#!/usr/bin/env node
/**
 * Генератор тела релиза из CHANGELOG.md.
 *
 * Берёт секцию `## [<version>]` и пишет `release/notes.md`, который
 * release-workflow подставляет в тело GitHub-релиза (и GitLab-релиза).
 *
 * Запуск: pnpm run release:notes [-- <version>]
 * Без аргумента версия берётся из manifest.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// `pnpm run release:notes -- X.Y.Z` передаёт и `--`, и версию: берём первый
// аргумент формата x.y.z, иначе — версию из manifest.json.
const argVersion = process.argv.slice(2).find((arg) => /^\d+\.\d+\.\d+$/.test(arg));
const version = (
  argVersion ?? JSON.parse(readFileSync(join(root, "manifest.json"), "utf8")).version
).trim();

const lines = readFileSync(join(root, "CHANGELOG.md"), "utf8").split("\n");
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const headerRe = new RegExp(`^## \\[${escapeRe(version)}\\]`);

const start = lines.findIndex((line) => headerRe.test(line));
if (start < 0) {
  console.error(`CHANGELOG.md: нет секции «## [${version}]»`);
  process.exit(1);
}

let end = lines.findIndex((line, index) => index > start && line.startsWith("## ["));
if (end < 0) end = lines.length;

const body = lines.slice(start + 1, end).join("\n").trim();
mkdirSync(join(root, "release"), { recursive: true });
const out = join(root, "release", "notes.md");
writeFileSync(out, `# vl-markdown ${version}\n\n${body}\n`, "utf8");
console.log(`[release:notes] ${version} → ${out}`);
