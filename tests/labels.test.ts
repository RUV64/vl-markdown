import assert from "node:assert/strict";
import test from "node:test";

import { constructLabel } from "../src/render/labels";

test("constructLabel: таблицы", () => {
  assert.equal(constructLabel("table"), "таблица");
  assert.equal(constructLabel("table", { caption: "Параметры" }), "таблица · [ Параметры ]");
  assert.equal(constructLabel("grid-table"), "таблица (grid)");
});

test("constructLabel: колонки, формулы, разрыв", () => {
  assert.equal(constructLabel("columns", { cols: 3 }), "{grid} 3");
  assert.equal(constructLabel("columns"), "{grid}");
  assert.equal(constructLabel("math"), "```math");
  assert.equal(constructLabel("page-break"), "///");
  assert.equal(constructLabel("page-break-alias"), "::: {.page-break}");
});

test("constructLabel: fenced div", () => {
  assert.equal(constructLabel("fenced-div", { classes: ["note"] }), "::: {.note}");
  assert.equal(
    constructLabel("fenced-div", { classes: ["warning"], id: "warn-1" }),
    "::: {#warn-1 .warning}"
  );
  assert.equal(constructLabel("fenced-div"), ":::");
});

test("constructLabel: список определений и директивы", () => {
  assert.equal(constructLabel("def-list"), "список определений");
  assert.equal(constructLabel("directive", { name: "figure", arg: "assets/x.png" }), "{figure} assets/x.png");
  assert.equal(constructLabel("directive", { name: "include" }), "{include}");
});
