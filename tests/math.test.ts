import assert from "node:assert/strict";
import test from "node:test";

import { parseMathFences } from "../src/render/math";

test("parseMathFences: ```math", () => {
  const src = ["до", "```math", "\\frac{d}{dx}", "```", "после"].join("\n");
  const fences = parseMathFences(src);
  assert.equal(fences.length, 1);
  assert.equal(fences[0].startLine, 1);
  assert.equal(fences[0].endLine, 3);
  assert.equal(fences[0].content, "\\frac{d}{dx}");
});

test("parseMathFences: ```{math} и ~~~math", () => {
  assert.equal(parseMathFences("```{math}\nx\n```")[0].content, "x");
  assert.equal(parseMathFences("~~~math\ny\n~~~")[0].content, "y");
});

test("parseMathFences: обычный код не трогается", () => {
  assert.deepEqual(parseMathFences("```python\nx=1\n```"), []);
});
