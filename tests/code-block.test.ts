import assert from "node:assert/strict";
import test from "node:test";

import { numberedCodeHtml, parseLineSpec } from "../src/render/code-block";

test("parseLineSpec: номера и диапазоны", () => {
  assert.deepEqual(
    [...parseLineSpec("3,5,7-9")].sort((a, b) => a - b),
    [3, 5, 7, 8, 9]
  );
  assert.deepEqual([...parseLineSpec("x")], []);
});

test("numberedCodeHtml: <ol start>, подсветка, экранирование", () => {
  const html = numberedCodeHtml("a\n<b>\nc", 10, new Set([2]), "cls");
  assert.match(html, /<div class="vl-code-numbered cls">/);
  assert.match(html, /<ol start="10">/);
  assert.match(html, /<li class="vl-cl">a<\/li>/);
  assert.match(html, /<li class="vl-cl vl-line-hl">&lt;b&gt;<\/li>/);
  assert.match(html, /<li class="vl-cl">c<\/li>/);
});
