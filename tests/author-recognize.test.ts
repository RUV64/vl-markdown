import assert from "node:assert/strict";
import test from "node:test";

import { vlSuggestions } from "../src/author/recognize";

test("vlSuggestions: путь картинки → {figure}", () => {
  const items = vlSuggestions("assets/pic.png");
  const figure = items.find((item) => item.id === "image-figure");
  assert.ok(figure);
  assert.match(figure!.apply("assets/pic.png"), /```\{figure\} assets\/pic\.png/);
});

test("vlSuggestions: заголовок → метка раздела", () => {
  assert.equal(vlSuggestions("# Введение")[0].id, "heading-label");
});

test("vlSuggestions: bib-ключ → {cite}", () => {
  assert.equal(vlSuggestions("knuth1984")[0].apply("knuth1984"), "{cite}`knuth1984`");
});

test("vlSuggestions: обычный текст → пусто", () => {
  assert.deepEqual(vlSuggestions("просто текст"), []);
});
