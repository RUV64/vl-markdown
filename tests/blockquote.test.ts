import assert from "node:assert/strict";
import test from "node:test";

import { parseBlockquote } from "../src/render/blockquote";

test("parseBlockquote: абзац-атрибуция с `--`", () => {
  const r = parseBlockquote("Текст цитаты.\n\n-- Автор");
  assert.equal(r.body, "Текст цитаты.");
  assert.equal(r.attribution, "Автор");
});

test("parseBlockquote: `---` и `—`", () => {
  assert.equal(parseBlockquote("Q\n\n--- A").attribution, "A");
  assert.equal(parseBlockquote("Q\n\n— A").attribution, "A");
});

test("parseBlockquote: без атрибуции тело не меняется", () => {
  const r = parseBlockquote("Просто текст.\n\nВторой абзац.");
  assert.equal(r.attribution, "");
  assert.equal(r.body, "Просто текст.\n\nВторой абзац.");
});
