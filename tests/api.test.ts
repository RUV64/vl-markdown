import assert from "node:assert/strict";
import test from "node:test";

import { createApi } from "../src/api";

test("api.fenceAt: находит блок-фенс под смещением", () => {
  const api = createApi("test");
  const text = "до\n\n:::{.note}\nвнутри\n:::\n\nпосле";
  const offset = text.indexOf("внутри") + 1;
  const block = api.fenceAt(text, offset);
  assert.ok(block);
  assert.equal(block!.startLine, 2);
  assert.equal(block!.endLine, 4);
});

test("api.fenceAt: вне блока → null", () => {
  const api = createApi("test");
  assert.equal(api.fenceAt("просто текст", 3), null);
});

test("api.parseFences: возвращает блоки", () => {
  const api = createApi("test");
  assert.equal(api.parseFences(":::{.note}\nA\n:::").length, 1);
});
