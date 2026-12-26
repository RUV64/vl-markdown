import assert from "node:assert/strict";
import test from "node:test";

import { frontmatterMarkup, gridMarkup } from "../src/author/convert";

test("gridMarkup: сетка с ячейками", () => {
  assert.equal(
    gridMarkup(["A", "B"], 2),
    "::::{grid} 2\n:::{grid-item}\nA\n:::\n:::{grid-item}\nB\n:::\n::::\n"
  );
});

test("gridMarkup: пусто → одна пустая ячейка, колонок ≥ 1", () => {
  assert.equal(gridMarkup([], 0), "::::{grid} 1\n:::{grid-item}\n\n:::\n::::\n");
});

test("frontmatterMarkup: поля и теги-список", () => {
  assert.equal(
    frontmatterMarkup([
      { key: "title", value: "Т" },
      { key: "tags", value: "a, b" },
    ]),
    "---\ntitle: Т\ntags:\n  - a\n  - b\n---\n"
  );
});

test("frontmatterMarkup: пустые поля отброшены", () => {
  assert.equal(
    frontmatterMarkup([
      { key: "title", value: "" },
      { key: "author", value: "A" },
    ]),
    "---\nauthor: A\n---\n"
  );
  assert.equal(frontmatterMarkup([{ key: "title", value: "" }]), "");
});
