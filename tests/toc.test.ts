import assert from "node:assert/strict";
import test from "node:test";

import { collectHeadings, tocMarkdown } from "../src/render/toc";

test("collectHeadings: уровни, фенсы игнорируются, атрибуты срезаны", () => {
  const md = "# A\n\n```\n# не заголовок\n```\n\n## B {#b .x}\n### C";
  assert.deepEqual(collectHeadings(md), [
    { level: 1, text: "A" },
    { level: 2, text: "B" },
    { level: 3, text: "C" },
  ]);
});

test("tocMarkdown: вложенность и вики-ссылки", () => {
  const md = tocMarkdown(
    [
      { level: 1, text: "A" },
      { level: 2, text: "B" },
      { level: 3, text: "C" },
    ],
    3
  );
  assert.equal(md, "- [[#A]]\n  - [[#B]]\n    - [[#C]]");
});

test("tocMarkdown: depth ограничивает уровни", () => {
  assert.equal(
    tocMarkdown(
      [
        { level: 1, text: "A" },
        { level: 4, text: "D" },
      ],
      3
    ),
    "- [[#A]]"
  );
});
