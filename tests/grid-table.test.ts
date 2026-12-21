import assert from "node:assert/strict";
import test from "node:test";

import { findGridBlocks } from "../src/render/grid-table";

const SRC = [
  "текст",
  "",
  "+------+------+",
  "| A    | B    |",
  "+======+======+",
  "| 1    | 2    |",
  "| 3    | 4    |",
  "+------+------+",
  "",
  "после",
].join("\n");

test("findGridBlocks: находит grid-таблицу и рендерит", () => {
  const blocks = findGridBlocks(SRC);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].startLine, 2);
  assert.equal(blocks[0].endLine, 7);
  assert.match(blocks[0].html, /<thead>/);
  assert.match(blocks[0].html, /<th>A<\/th><th>B<\/th>/);
  // Многострочная ячейка (две текстовые строки между рамками) склеена пробелом.
  assert.match(blocks[0].html, /<td>1 3<\/td><td>2 4<\/td>/);
});

test("findGridBlocks: вне кода и без рамки — ничего", () => {
  assert.equal(findGridBlocks("просто | текст | тут").length, 0);
  assert.equal(findGridBlocks("```\n+---+\n| x |\n+---+\n```").length, 0);
});
