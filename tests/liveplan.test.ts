import assert from "node:assert/strict";
import test from "node:test";

import { planLiveBlocks, tableHasVlMarkup, type LivePlanSettings } from "../src/render/liveplan";

const ALL: LivePlanSettings = {
  enableColumns: true,
  enableMath: true,
  enableFencedDivs: true,
  enablePageBreak: true,
  enableDirectives: true,
  enableTables: true,
  enableDefLists: true,
};

const shape = (plans: ReturnType<typeof planLiveBlocks>) =>
  plans
    .slice()
    .sort((a, b) => a.startLine - b.startLine || a.endLine - b.endLine)
    .map((p) => `${p.kind}:${p.startLine}-${p.endLine}`);

test("planLiveBlocks: fenced div — простой, с классами/id, ::{div} и вложенный", () => {
  const text = [
    "## Fenced div", // 0
    "", // 1
    "::: {.note}", // 2
    "Простой контейнер.", // 3
    ":::", // 4
    "", // 5
    "::: {.warning #warn-1}", // 6
    "Внутри — **жирный** и список:", // 7
    ":::", // 8
    "", // 9
    "::: {.div} text-center", // 10
    "По центру.", // 11
    ":::", // 12
    "", // 13
    ":::: {.note}", // 14
    "Внешний.", // 15
    "", // 16
    "::: {.tip}", // 17
    "Внутренний.", // 18
    ":::", // 19
    "::::", // 20
  ].join("\n");

  assert.deepEqual(shape(planLiveBlocks(text, ALL)), [
    "fenced-div:2-4",
    "fenced-div:6-8",
    "fenced-div:10-12",
    "fenced-div:14-20",
  ]);
});

test("planLiveBlocks: разрыв `///` и алиас `::: {.page-break}`", () => {
  const text = ["Текст до.", "", "///", "", "::: {.page-break}", ":::", "", "Текст после."].join("\n");
  assert.deepEqual(shape(planLiveBlocks(text, ALL)), ["page-break:2-2", "fenced-div:4-5"]);
});

test("planLiveBlocks: слэши не в нулевой колонке — не разрыв", () => {
  const text = ["Текст.", "  ///", "текст"].join("\n");
  assert.deepEqual(shape(planLiveBlocks(text, ALL)), []);
});

test("planLiveBlocks: список определений", () => {
  const text = ["Вступление", "", "Термин", ": Определение", ": Второе", "", "Конец"].join("\n");
  assert.deepEqual(shape(planLiveBlocks(text, ALL)), ["def-list:2-4"]);
});

test("planLiveBlocks: директивы, math-фенс, колонки, таблица", () => {
  const text = [
    "```{note}", // 0
    "Тело выноски.", // 1
    "```", // 2
    "", // 3
    "```math", // 4
    "x = 1", // 5
    "```", // 6
    "", // 7
    "::::{grid} 2", // 8
    ":::{grid-item}", // 9
    "A", // 10
    ":::", // 11
    "::::", // 12
    "", // 13
    "| A | B |", // 14
    "|---|---|", // 15
    "| 1 ||  |", // 16
    "[Подпись]", // 17
  ].join("\n");

  assert.deepEqual(shape(planLiveBlocks(text, ALL)), [
    "directive:0-2",
    "math:4-6",
    "columns:8-12",
    "table:14-17",
  ]);
});

test("planLiveBlocks: примеры в блоках кода не дают конструкций", () => {
  const text = [
    "```text", // 0
    "::: {.note}", // 1
    ":::", // 2
    "///", // 3
    "```", // 4
    "", // 5
    "Термин", // 6
    ": Опр", // 7
    "///", // 8
  ].join("\n");
  assert.deepEqual(shape(planLiveBlocks(text, ALL)), ["def-list:6-7", "page-break:8-8"]);
});

test("planLiveBlocks: курсор внутри блока — виджета нет", () => {
  const text = ["::: {.note}", "Текст.", ":::"].join("\n");
  assert.deepEqual(shape(planLiveBlocks(text, ALL, { isEditing: () => true })), []);
  assert.deepEqual(shape(planLiveBlocks(text, ALL, { isEditing: (a, b) => a === 0 && b === 2 })), []);
});

test("planLiveBlocks: выключенные настройки не дают блоков", () => {
  const text = ["::: {.note}", "Текст.", ":::", "", "///"].join("\n");
  const off: LivePlanSettings = {
    enableColumns: false,
    enableMath: false,
    enableFencedDivs: false,
    enablePageBreak: false,
    enableDirectives: false,
    enableTables: false,
    enableDefLists: false,
  };
  assert.deepEqual(shape(planLiveBlocks(text, off)), []);
});

test("tableHasVlMarkup: таблицу с VL-разметкой рисуем сами", () => {
  assert.equal(tableHasVlMarkup(["| A | B |", "|---|---|", "| [#fig:logo] | рис. 1 |"]), true);
  assert.equal(tableHasVlMarkup(["| A | B |", "|---|---|", "| {ref}`fig:a` | рис. |"]), true);
  assert.equal(tableHasVlMarkup(["| A | B |", "|---|---|", "| {{ key }} | 1 |"]), true);
  assert.equal(tableHasVlMarkup(["| A | B |", "|---|---|", "| 1 | 2 |"]), false);
});

test("planLiveBlocks: GFM-таблица со ссылкой-подписью попадает в план", () => {
  const text = ["| Ссылка | Текст |", "|---|---|", "| [#fig:logo] | рис. 1 |"].join("\n");
  assert.deepEqual(
    planLiveBlocks(text, ALL).map((p) => `${p.kind}:${p.startLine}-${p.endLine}`),
    ["table:0-2"]
  );
});
