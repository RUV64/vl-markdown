import assert from "node:assert/strict";
import test from "node:test";

import { buildNoteIndex } from "../src/render/note-index";

test("buildNoteIndex собирает метки и ключи цитат за один проход", () => {
  const text = [
    "{#fig:logo}",
    "![Логотип](a.png)",
    "{#eq:einstein}",
    "$$ E = mc^2 $$",
    "{cite}`knuth1984`",
    "{cite}`knuth1984, lamport1994`",
  ].join("\n");

  const index = buildNoteIndex(text);

  assert.equal(index.labels.get("fig:logo")?.kind, "fig");
  assert.equal(index.labels.get("fig:logo")?.num, 1);
  assert.equal(index.labels.get("eq:einstein")?.kind, "eq");
  assert.equal(index.labels.get("eq:einstein")?.num, 1);
  assert.deepEqual(index.citedKeys, ["knuth1984", "lamport1994"]);
});

test("buildNoteIndex: пустой текст — пустой индекс", () => {
  const index = buildNoteIndex("");
  assert.equal(index.labels.size, 0);
  assert.deepEqual(index.citedKeys, []);
});
