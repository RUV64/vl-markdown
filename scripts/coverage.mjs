#!/usr/bin/env node
/**
 * Покрытие тестами (Node, без внешних зависимостей).
 *
 * Тесты в проекте бандлятся esbuild'ом, поэтому встроенный coverage Node видит
 * только бандлы. Здесь исходники компилируются unbundled в `.covsrc`, тесты —
 * в `.cov/tests` (с переписанными путями), и coverage считается по модулям.
 *
 * Запуск: `pnpm run coverage`.
 * Покрываются модули без Obsidian (headless); Obsidian-слой проверяется
 * стендами (`stand:live`, `smoke:reading`).
 */

import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const COV_SRC = path.join(ROOT, ".covsrc");
const COV_TESTS = path.join(ROOT, ".cov", "tests");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

rmSync(COV_SRC, { recursive: true, force: true });
rmSync(path.join(ROOT, ".cov"), { recursive: true, force: true });
mkdirSync(COV_TESTS, { recursive: true });

const srcFiles = walk(path.join(ROOT, "src")).filter((f) => f.endsWith(".ts") || f.endsWith(".json"));
await build({
  entryPoints: srcFiles,
  outdir: COV_SRC,
  outbase: path.join(ROOT, "src"),
  format: "cjs",
  platform: "node",
  loader: { ".json": "copy" },
  logLevel: "error",
});

/** Убирает esbuild-аннотацию `0 && (module.exports = {…})` (непокрываемая строка). */
function stripExportAnnotations(dir) {
  for (const file of walk(dir).filter((f) => f.endsWith(".js"))) {
    const text = readFileSync(file, "utf8");
    const cleaned = text.replace(/\n0 && \(module\.exports = \{[\s\S]*?\}\);\n?/g, "\n");
    if (cleaned !== text) writeFileSync(file, cleaned);
  }
}
stripExportAnnotations(COV_SRC);

const testSrc = readdirSync(path.join(ROOT, "tests")).filter((f) => f.endsWith(".test.ts"));
for (const name of testSrc) {
  const text = readFileSync(path.join(ROOT, "tests", name), "utf8")
    .replaceAll("../src/", "../../.covsrc/")
    .replaceAll("../spec/", "../../spec/");
  writeFileSync(path.join(COV_TESTS, name), text);
}
await build({
  entryPoints: testSrc.map((f) => path.join(COV_TESTS, f)),
  outdir: COV_TESTS,
  outbase: COV_TESTS,
  format: "cjs",
  platform: "node",
  logLevel: "error",
});

/** Node с поддержкой `--test-coverage-include` (>=22). */
function resolveNode() {
  for (const candidate of [process.execPath, "/usr/bin/node", "/bin/node"]) {
    try {
      const v = execFileSync(candidate, ["--version"], { encoding: "utf8" }).trim();
      const major = Number(v.replace(/^v/, "").split(".")[0]);
      if (major >= 22) return candidate;
    } catch {
      /* try next */
    }
  }
  return process.execPath;
}

const compiled = readdirSync(COV_TESTS)
  .filter((f) => f.endsWith(".test.js"))
  .map((f) => path.join(COV_TESTS, f));

try {
  execFileSync(
    resolveNode(),
    ["--experimental-test-coverage", "--test-coverage-include=.covsrc/**/*.js", "--test", ...compiled],
    { cwd: ROOT, stdio: "inherit" }
  );
} finally {
  rmSync(COV_SRC, { recursive: true, force: true });
  rmSync(path.join(ROOT, ".cov"), { recursive: true, force: true });
  console.log("\nПокрытие посчитано (модули без Obsidian). Obsidian-слой: pnpm run stand:live / smoke:reading.");
}
