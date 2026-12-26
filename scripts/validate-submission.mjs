#!/usr/bin/env node
/**
 * Локальная проверка готовности к публикации в Obsidian Community Plugins.
 *
 * Что проверяет:
 *   • обязательные файлы в корне репозитория;
 *   • поля manifest.json (id, version, minAppVersion, description);
 *   • согласованность manifest.json и versions.json;
 *   • наличие собранных артефактов текущей версии в release/vl-markdown-v.<version>/vl-markdown/.
 *
 * Запуск: pnpm run submission:check (после pnpm run build).
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { releaseLayout } from "./release-paths.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const warnings = [];

const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

const readJson = (name) => JSON.parse(readFileSync(join(root, name), "utf8"));

// ─── Обязательные файлы в корне репозитория ─────────────────────────
for (const name of ["README.md", "LICENSE", "manifest.json", "versions.json"]) {
  if (!existsSync(join(root, name))) fail(`нет обязательного файла: ${name}`);
}

const manifest = readJson("manifest.json");
const versions = readJson("versions.json");

// ─── manifest.json: правила каталога ────────────────────────────────
if (!/^[a-z0-9-]+$/.test(manifest.id)) {
  fail(`manifest.id должен содержать только строчные латинские буквы, цифры и дефис: ${manifest.id}`);
}
if (manifest.id.includes("obsidian")) {
  fail('manifest.id не должен содержать "obsidian"');
}
if (manifest.id.endsWith("plugin")) {
  fail('manifest.id не должен заканчиваться на "plugin"');
}
if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) {
  fail(`manifest.version должен быть в формате x.y.z: ${manifest.version}`);
}
if (!/^\d+\.\d+\.\d+$/.test(manifest.minAppVersion)) {
  fail(`manifest.minAppVersion должен быть в формате x.y.z: ${manifest.minAppVersion}`);
}
if (manifest.description.length > 250) {
  fail(`manifest.description длиннее 250 символов: ${manifest.description.length}`);
}
if (!manifest.description.endsWith(".")) {
  fail("manifest.description должен заканчиваться точкой");
}
if (/\p{Extended_Pictographic}/u.test(manifest.description)) {
  fail("manifest.description не должен содержать эмодзи");
}
if (/obsidian/i.test(manifest.description)) {
  fail('manifest.description не должен содержать слово "Obsidian" — оно подразумевается каталогом');
}
if (manifest.authorUrl === "") {
  warn("manifest.authorUrl пустой — удалите поле или укажите ссылку");
}
if ("fundingUrl" in manifest && !manifest.fundingUrl) {
  warn("manifest.fundingUrl пустой — удалите поле, если не принимаете донаты");
}

// ─── Согласованность версий ─────────────────────────────────────────
if (versions[manifest.version] !== manifest.minAppVersion) {
  fail(
    `versions.json[${manifest.version}] должен совпадать с minAppVersion ` +
      `(${versions[manifest.version]} != ${manifest.minAppVersion})`
  );
}

// ─── Артефакты релиза текущей версии ────────────────────────────────
const pluginDir = releaseLayout(root).pluginDir;
const pluginRel = relative(root, pluginDir);
for (const name of ["main.js", "manifest.json"]) {
  if (!existsSync(join(pluginDir, name))) {
    fail(`нет артефакта релиза: ${pluginRel}/${name} (запустите pnpm run build)`);
  }
}
if (!existsSync(join(pluginDir, "styles.css"))) {
  warn(`нет ${pluginRel}/styles.css — стили плагина не попадут в релиз`);
}
if (existsSync(join(pluginDir, "manifest.json"))) {
  const built = JSON.parse(readFileSync(join(pluginDir, "manifest.json"), "utf8"));
  if (built.version !== manifest.version) {
    fail(
      `${pluginRel}/manifest.json устарел: ${built.version} != ${manifest.version} ` +
        "(запустите pnpm run build)"
    );
  }
}

// ─── Отчёт ──────────────────────────────────────────────────────────
console.log("Проверка публикации в Community Plugins");
console.log(`  id:      ${manifest.id}`);
console.log(`  name:    ${manifest.name}`);
console.log(`  version: ${manifest.version}`);
console.log(`  repo:    ${process.env.GITHUB_REPOSITORY || "RUV64/vl-markdown"}`);

for (const message of warnings) console.warn(`  warning: ${message}`);
if (errors.length > 0) {
  for (const message of errors) console.error(`  error: ${message}`);
  process.exit(1);
}
console.log("  OK: обязательные проверки пройдены");
