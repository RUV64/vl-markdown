#!/usr/bin/env node
/**
 * CM-стенд Live Preview: строит настоящий `EditorState` с полем Live Preview
 * (`livePreviewField`) и проверяет, что конструкции дают разметку.
 *
 * Зачем: unit-тестами покрыт только слой плана (`planLiveBlocks`); здесь
 * проверяется само поле CodeMirror — сборка разметки/виджетов на реальном
 * `@codemirror/state`/`@codemirror/view` (без DOM: только состояние, не View).
 * Obsidian API заменён заглушкой `scripts/stubs/obsidian-live.cjs`.
 *
 * Запуск (из каталога плагина):
 *   pnpm run stand:live
 *
 * Код возврата: 1 — исключение при сборке разметки или не выполнено ожидание.
 */

import { build } from "esbuild";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require_ = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, ".tmp", "stand-live.cjs");

/** Вход стенда: собирается esbuild'ом вместе с исходниками. */
const entry = `
import { EditorState } from "@codemirror/state";
import { editorInfoField, editorLivePreviewField } from "obsidian";
import { livePreviewField } from ${JSON.stringify(path.join(SRC, "render/livepreview.ts"))};
import { DEFAULT_SETTINGS } from ${JSON.stringify(path.join(SRC, "settings-spec.ts"))};

function makePlugin() {
  return {
    settings: { ...DEFAULT_SETTINGS },
    app: { metadataCache: { getFileCache: () => null } },
  };
}

export function decorationsFor(note) {
  const field = livePreviewField(makePlugin());
  const state = EditorState.create({
    doc: note,
    selection: { anchor: note.length },
    extensions: [editorLivePreviewField, editorInfoField, field],
  });
  return state.field(field).size;
}
`;

await build({
  stdin: { contents: entry, resolveDir: ROOT, sourcefile: "stand-live-entry.ts", loader: "ts" },
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: OUT,
  external: ["@codemirror/state", "@codemirror/view"],
  alias: {
    obsidian: path.join(ROOT, "scripts/stubs/obsidian-live.cjs"),
    "@codemirror/language": path.join(ROOT, "scripts/stubs/codemirror-language.cjs"),
  },
  logLevel: "warning",
});

const { decorationsFor } = require_(OUT);

/** Пример заметки и минимум разметок, которые должны появиться. */
const CASES = [
  { name: "fenced div", note: "текст\n\n:::{.note}\nВнутри\n:::\n", min: 1 },
  { name: "разрыв страницы", note: "текст\n\n///\n\nещё\n", min: 1 },
  { name: "атрибут {#id}", note: "См. {#sec:a} далее\n", min: 1 },
  { name: "иерархический список", note: ":::{numlist} I,1\n; A\n  ; B\n", min: 2 },
  { name: "обычный текст", note: "просто текст без конструкций\n", min: 0 },
];

let failed = 0;
for (const item of CASES) {
  let count;
  try {
    count = decorationsFor(item.note);
  } catch (e) {
    console.error(`✗ ${item.name}: исключение — ${e.message}`);
    failed++;
    continue;
  }
  const ok = count >= item.min;
  console.log(`${ok ? "✓" : "✗"} ${item.name}: разметок ${count} (ожидалось ≥ ${item.min})`);
  if (!ok) failed++;
}

if (failed > 0) {
  console.error(`\nСтенд Live: провалов ${failed}`);
  process.exit(1);
}
console.log("\nСтенд Live: ок");
