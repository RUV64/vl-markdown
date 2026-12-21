import assert from "node:assert/strict";
import test from "node:test";

import { codeLineMask, inlineCodeRanges, parseCodeFences } from "../src/render/code-regions";

const indexOf = (mask: boolean[]): number[] =>
  mask.reduce<number[]>((acc, v, i) => (v ? [...acc, i] : acc), []);

test("codeLineMask: блок кода вместе с фенс-линиями", () => {
  const text = ["текст", "```python", "print(1)", "```", "текст"].join("\n");
  assert.deepEqual(indexOf(codeLineMask(text)), [1, 2, 3]);
});

test("codeLineMask: тильды и закрытие длиннее", () => {
  const text = ["~~~", "a", "~~~~", "b"].join("\n");
  assert.deepEqual(indexOf(codeLineMask(text)), [0, 1, 2]);
});

test("codeLineMask: keep сохраняет фенс-конструкцию, но не её тело в маске", () => {
  const text = ["```math", "x = 1", "```", "```", "code", "```"].join("\n");
  const mask = codeLineMask(text, (info) => info === "math");
  // math-блок не маскируется, обычный — маскируется
  assert.deepEqual(indexOf(mask), [3, 4, 5]);
});

test("codeLineMask: директивный фенс через keep", () => {
  const text = ["```{figure} a.png", "тело", "```"].join("\n");
  assert.deepEqual(indexOf(codeLineMask(text, (info) => info.startsWith("{"))), []);
  assert.deepEqual(indexOf(codeLineMask(text)), [0, 1, 2]);
});

test("codeLineMask: незакрытый блок маскируется до конца", () => {
  const text = ["```", "a", "b"].join("\n");
  assert.deepEqual(indexOf(codeLineMask(text)), [0, 1, 2]);
});

test("parseCodeFences: содержимое и границы блока кода", () => {
  const text = ["до", "```python", "x = 1", "%% не комментарий %%", "```", "после"].join("\n");
  const fences = parseCodeFences(text);
  assert.equal(fences.length, 1);
  assert.equal(fences[0].startLine, 1);
  assert.equal(fences[0].endLine, 4);
  assert.equal(fences[0].lang, "python");
  assert.equal(fences[0].content, "x = 1\n%% не комментарий %%");
});

test("parseCodeFences: директивы и тильды, закрытие длиннее", () => {
  const text = ["~~~", "тело", "~~~~", "```{note}", ":class: tip", "```"].join("\n");
  const fences = parseCodeFences(text);
  assert.deepEqual(
    fences.map((f) => [f.startLine, f.endLine, f.lang]),
    [
      [0, 2, ""],
      [3, 5, "{note}"],
    ]
  );
  assert.equal(fences[1].content, ":class: tip");
});

test("inlineCodeRanges: пары бэктик-ранов", () => {
  assert.deepEqual(inlineCodeRanges("a `код` b"), [[2, 7]]);
  // пары считаются по порядку ранов (приближение CommonMark — так и задумано)
  assert.deepEqual(inlineCodeRanges("`{index}`term`` и `[#fig:x]`"), [
    [0, 9],
    [13, 19],
  ]);
  assert.deepEqual(inlineCodeRanges("без кода"), []);
});

test("inlineCodeRanges: одиночный бэктик не закрывает диапазон", () => {
  assert.deepEqual(inlineCodeRanges("`незакрытый"), []);
});
