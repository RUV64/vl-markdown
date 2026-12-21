import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { parseColumnBlocks, renderColumns } from "../src/render/columns";
import { createVLMarkdown } from "../src/render/pipeline";

const SRC = [
  "Вступление",
  "::::{grid} 2",
  ":::{grid-item}",
  "Первая",
  ":::",
  ":::{grid-item}",
  "**Вторая**",
  ":::",
  "::::",
  "После",
].join("\n");

test("parseColumnBlocks: позиции, cols, элементы", () => {
  const blocks = parseColumnBlocks(SRC);
  assert.equal(blocks.length, 1);
  const b = blocks[0];
  assert.equal(b.cols, 2);
  assert.equal(b.startLine, 1);
  assert.equal(b.endLine, 8);
  assert.equal(b.items.length, 2);
  assert.equal(b.items[0].markdown, "Первая");
  assert.equal(b.items[1].markdown, "**Вторая**");
});

test("parseColumnBlocks: нет сеток — пусто", () => {
  assert.deepEqual(parseColumnBlocks("обычный текст\n\n::: {.note}\nA\n:::"), []);
});

test("renderColumns: сетка и ячейки", () => {
  const { document } = parseHTML("<html><body></body></html>");
  const md = createVLMarkdown();
  const [block] = parseColumnBlocks(SRC);
  const grid = renderColumns(document as unknown as Document, block, md);
  assert.equal(grid.className, "vl-grid");
  assert.match(grid.getAttribute("style") ?? "", /--vl-cols:\s*2/);
  const items = grid.querySelectorAll(".vl-grid-item");
  assert.equal(items.length, 2);
  assert.match(items[1].innerHTML, /<strong>Вторая<\/strong>/);
});
