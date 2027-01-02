import assert from "node:assert/strict";
import test from "node:test";

import { parseIR } from "../src/render/ir";
import { collectLabelsWithNumlist } from "../src/render/note-index";

/** IR — единый структурный разбор: метки (вкл. numlist) совпадают с индексом. */
test("parseIR: labels совпадают с collectLabelsWithNumlist", () => {
  const text = [
    "## Введение {#sec:intro}",
    "",
    ":::{numlist} 1",
    "; Пункт {#sec:item}",
    ":::",
    "",
    "```{figure} a.png",
    ":name: fig:logo",
    "```",
  ].join("\n");
  const ir = parseIR(text);
  const index = collectLabelsWithNumlist(text, true);
  assert.deepEqual(
    ir.labels.map((l) => l.id).sort(),
    [...index.keys()].sort()
  );
});
