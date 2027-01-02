#!/usr/bin/env node
/**
 * Конформанс VL IR (этапы 1, 4 и Level 1).
 *
 * 1) Регрессия: IR TS-парсера на `spec/fixtures/*.md` сверяется с
 *    `*.expected.json` (эталоны). `--update` их перезаписывает.
 * 2) IR↔IR оракул: если доступен репозиторий VaultLine (сиблинг `../vline`
 *    или `VAULTLINE_REPO`), его эмиттер (`scripts/emit_ir.py`) печатает IR, и
 *    мы сравниваем структурные инвентари по общим `capabilities`.
 *    Расхождения оракула — предупреждения; с `--strict-oracle` — ошибки.
 *
 * Запуск:
 *   pnpm run conformance
 *   pnpm run conformance:update          # перезаписать эталоны
 *   VAULTLINE_REPO=/path pnpm run conformance --strict-oracle
 */

import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require_ = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const FIX = path.join(ROOT, "spec", "fixtures");
const OUT = path.join(ROOT, ".tmp", "conformance-ir.cjs");

const UPDATE = process.argv.includes("--update");
const STRICT_ORACLE = process.argv.includes("--strict-oracle");

const KNOWN_PATH = path.join(ROOT, "spec", "oracle", "known-divergences.json");
const KNOWN = existsSync(KNOWN_PATH) ? JSON.parse(readFileSync(KNOWN_PATH, "utf8")) : {};

/* Поля сравнения — из схемы IR: любое новое поле схемы, которое учитывает
   `inventory()`, попадает в сверку автоматически (без правки списка вручную). */
const IR_SCHEMA = JSON.parse(readFileSync(path.join(ROOT, "spec", "shared", "vl-ir.schema.json"), "utf8"));
const METAS = new Set(["irVersion", "engine", "capabilities", "issues"]);
const INVENTORY_FIELDS = new Set(Object.keys(inventory({})));
const FIELD_ORDER = Object.keys(IR_SCHEMA.properties).filter(
  (k) => !METAS.has(k) && INVENTORY_FIELDS.has(k)
);

/* ─────────────────────────── IR-харнесс ─────────────────────────── */

const entry = `
import { parseIR } from ${JSON.stringify(path.join(SRC, "render/ir.ts"))};
export { parseIR };
`;

await build({
  stdin: { contents: entry, resolveDir: ROOT, sourcefile: "conformance-entry.ts", loader: "ts" },
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: OUT,
});

const { parseIR } = require_(OUT);

const fixtures = readdirSync(FIX)
  .filter((f) => f.endsWith(".md"))
  .sort();

let failures = 0;
let oracleDrift = 0;
const report = (ok, msg) => {
  console.log(`${ok ? "✓" : "✗"} ${msg}`);
  if (!ok) failures++;
};

/* ─────────────────────────── эталоны ─────────────────────────── */

for (const file of fixtures) {
  const src = readFileSync(path.join(FIX, file), "utf8");
  const ir = parseIR(src);
  const expectedPath = path.join(FIX, file.replace(/\.md$/, ".expected.json"));

  if (UPDATE) {
    writeFileSync(expectedPath, JSON.stringify(ir, null, 2) + "\n", "utf8");
    report(true, `${file}: эталон обновлён`);
    continue;
  }
  if (!existsSync(expectedPath)) {
    report(false, `${file}: нет эталона (запустите --update)`);
    continue;
  }
  const expected = JSON.parse(readFileSync(expectedPath, "utf8"));
  const same = JSON.stringify(ir) === JSON.stringify(expected);
  report(same, `${file}: IR совпадает с эталоном`);
}

/* ─────────────────────────── оракул VaultLine (IR↔IR) ─────────────────────────── */

function resolveRepo() {
  const env = process.env.VAULTLINE_REPO;
  if (env) return path.resolve(env);
  const sibling = path.resolve(ROOT, "..", "vline");
  return existsSync(path.join(sibling, "scripts", "emit_ir.py")) ? sibling : null;
}

function resolvePython(repo) {
  if (process.env.VAULTLINE_PY) return process.env.VAULTLINE_PY;
  const venv = path.join(repo, ".venv", "bin", "python");
  return existsSync(venv) ? venv : "python3";
}

/** Нормализованная инвентарь IR для сравнения (без номеров строк/номеров). */
function inventory(ir) {
  return {
    fences: (ir.fences ?? [])
      .map((f) => `${[...(f.classes ?? [])].sort().join(".")}#${f.id ?? ""}:${f.arg ?? ""}:${f.colons}`)
      .sort(),
    directives: (ir.directives ?? []).map((d) => `${d.name}:${d.arg}`).sort(),
    math: (ir.math ?? []).length,
    pageBreaks: (ir.pageBreaks ?? []).length,
    tables: (ir.tables ?? []).length,
    grids: (ir.grids ?? []).map((g) => `${g.startLine}-${g.endLine}`).sort(),
    columns: (ir.columns ?? [])
      .map((c) => `${c.startLine}-${c.endLine}:${c.cols}:${c.items}`)
      .sort(),
    numlist: {
      directives: (ir.numlist?.directives ?? []).map((d) => `${d.line}:${JSON.stringify(d.scheme)}`),
      items: (ir.numlist?.items ?? []).map(
        (it) =>
          `${it.line}:${it.level}:${it.number}:${it.heading}:${it.text}:` +
          (it.label ? `${it.label.kind}:${it.label.key}` : "")
      ),
    },
    headings: (ir.headings ?? []).map(
      (h) =>
        `${h.level}:${h.text}:${h.id ?? ""}:${(h.classes ?? []).join(".")}:` +
        `${JSON.stringify(h.attrs ?? {})}:${h.label ? `${h.label.kind}:${h.label.key}` : ""}`
    ),
    footnotes: (ir.footnotes ?? []).map(
      (f) => `${f.inline ? "i" : "n"}:${f.label ?? ""}:${f.group ?? ""}:${f.text}`
    ),
    defLists: (ir.defLists ?? []).length,
    labels: (ir.labels ?? []).map((l) => l.id).sort(),
    citedKeys: [...(ir.citedKeys ?? [])].sort(),
  };
}

/** Поля, которые есть у обоих (по `capabilities` оракула). */
function sharedFields(oracleIr) {
  const caps = oracleIr.capabilities;
  return caps ? FIELD_ORDER.filter((f) => caps.includes(f)) : FIELD_ORDER;
}

const repo = resolveRepo();
if (!repo) {
  console.log("\n· оракул VaultLine пропущен (нет ../vline; задайте VAULTLINE_REPO)");
} else {
  const py = resolvePython(repo);
  const emit = path.join(repo, "scripts", "emit_ir.py");
  console.log(`\nОракул VaultLine: ${py} ${emit}`);
  for (const file of fixtures) {
    const abs = path.join(FIX, file);
    let oracle;
    try {
      const out = execFileSync(py, [emit, abs], {
        encoding: "utf8",
        env: { ...process.env, PYTHONPATH: path.join(repo, "src") },
        cwd: repo,
        stdio: ["ignore", "pipe", "ignore"],
      });
      oracle = JSON.parse(out);
    } catch {
      console.log(`· ${file}: эмиттер VaultLine недоступен (пропуск)`);
      continue;
    }
    const ts = inventory(parseIR(readFileSync(abs, "utf8")));
    const vl = inventory(oracle);
    const fields = sharedFields(oracle);
    const diffs = fields.filter((f) => JSON.stringify(ts[f]) !== JSON.stringify(vl[f]));
    const known = new Set(KNOWN[file]?.fields ?? []);
    const drift = diffs.filter((f) => !known.has(f));
    const knownHit = diffs.filter((f) => known.has(f));
    if (drift.length === 0) {
      const note = knownHit.length ? ` (известно: ${knownHit.join(", ")})` : "";
      console.log(`✓ ${file}: IR ↔ IR (${fields.join(", ")})${note}`);
    } else {
      oracleDrift++;
      console.log(`⚠ ${file}: расхождение IR по ${drift.join(", ")}`);
      for (const f of drift) {
        console.log(`   TS: ${JSON.stringify(ts[f])}\n   VL: ${JSON.stringify(vl[f])}`);
      }
    }
  }
}

console.log(
  `\nИтог: регрессия ${failures === 0 ? "ок" : `провалов ${failures}`}` +
    (repo ? ` · оракул ${STRICT_ORACLE ? (oracleDrift === 0 ? "ок" : `расхождений ${oracleDrift}`) : `расхождений ${oracleDrift} (не блокируют)`}` : "")
);
process.exit(failures === 0 && (!STRICT_ORACLE || oracleDrift === 0) ? 0 : 1);
