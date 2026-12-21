import assert from "node:assert/strict";
import test from "node:test";

import {
  countTableGroups,
  findTableBlockRanges,
  findTableBlocks,
  isMmdTable,
  isTableRow,
  parseTableCaption,
  renderMmdTable,
  tableCaption,
} from "../src/render/mmd-table";

const raw = (t: string) => t; // inline без markdown → как есть

test("renderMmdTable: базовая таблица с шапкой", () => {
  const html = renderMmdTable(
    ["| A | B |", "|---|---|", "| 1 | 2 |"],
    { inline: raw }
  );
  assert.ok(html);
  assert.match(html!, /<th>A<\/th><th>B<\/th>/);
  assert.match(html!, /<td>1<\/td><td>2<\/td>/);
  assert.equal((html!.match(/<tbody>/g) ?? []).length, 1);
});

test("renderMmdTable: выравнивание", () => {
  const html = renderMmdTable(["| A | B | C |", "|:--|:-:|--:|", "| 1 | 2 | 3 |"], {
    inline: raw,
  })!;
  assert.match(html, /<th style="text-align:center">B<\/th>/);
  assert.match(html, /<th style="text-align:right">C<\/th>/);
  assert.doesNotMatch(html, /<th style="text-align:left">A<\/th>/);
});

test("renderMmdTable: caption [ … ]", () => {
  const html = renderMmdTable(["| A |", "|---|", "| 1 |", "[ Параметры ]"], {
    inline: raw,
  })!;
  assert.match(html, /<caption>Параметры<\/caption>/);
  assert.doesNotMatch(html, /\[ Параметры \]/);
});

test("renderMmdTable: colspan ||", () => {
  const html = renderMmdTable(["| A | B | C |", "|---|---|---|", "| x || z |"], {
    inline: raw,
  })!;
  // `x ||` → ячейка x с colspan=2
  assert.match(html, /<td colspan="2">x<\/td>/);
  assert.match(html, /<td>z<\/td>/);
  assert.doesNotMatch(html, /\|\|/);
});

test("renderMmdTable: rowspan ^^", () => {
  const html = renderMmdTable(
    ["| A | B |", "|---|---|", "| 1 | 2 |", "| ^^ | 3 |"],
    { inline: raw }
  )!;
  assert.match(html, /<td rowspan="2">A<\/td>|<td rowspan="2">1<\/td>/);
  assert.doesNotMatch(html, /\^\^/);
});

test("renderMmdTable: multibody (два tbody)", () => {
  const html = renderMmdTable(
    ["| A |", "|---|", "| 1 |", "", "| 2 |"],
    { inline: raw }
  )!;
  assert.equal((html.match(/<tbody>/g) ?? []).length, 2);
});

test("isMmdTable: отличает MMD от GFM", () => {
  assert.equal(
    isMmdTable(["| A | B |", "|---|---|", "| 1 | 2 |"]),
    false
  );
  assert.equal(isMmdTable(["| A | B |", "|---|---|", "| x || y |"]), true);
  assert.equal(isMmdTable(["| A |", "|---|", "| ^^ |"]), true);
  assert.equal(isMmdTable(["| A |", "|---|", "| 1 |", "[ Cap ]"]), true);
  assert.equal(isMmdTable(["| A |", "|---|", "| 1 |", "", "| 2 |"]), true);
});

test("findTableBlocks: находит таблицу и caption", () => {
  const src = "Текст\n\n| A | B |\n|---|---|\n| 1 | 2 |\n[ Подпись ]\n\nЕщё.";
  const blocks = findTableBlocks(src);
  assert.equal(blocks.length, 1);
  assert.deepEqual(blocks[0], ["| A | B |", "|---|---|", "| 1 | 2 |", "[ Подпись ]"]);
});

test("findTableBlocks: две таблицы", () => {
  const src = "| A |\n|---|\n| 1 |\n\n| B |\n|---|\n| 2 |";
  assert.equal(findTableBlocks(src).length, 2);
});

test("findTableBlockRanges: номера строк", () => {
  const src = "текст\n\n| A |\n|---|\n| 1 |\n[ Cap ]\n\nконец";
  const ranges = findTableBlockRanges(src);
  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].startLine, 2);
  assert.equal(ranges[0].endLine, 5);
  assert.deepEqual(ranges[0].lines, ["| A |", "|---|", "| 1 |", "[ Cap ]"]);
});

test("isTableRow: строго по краям (не текст с | внутри)", () => {
  assert.equal(isTableRow("| a | b |"), true);
  assert.equal(isTableRow("  | a |"), true);
  assert.equal(isTableRow("Имя: {{ product|upper }}"), false);
  assert.equal(isTableRow("просто | текст"), false);
});

test("findTableBlockRanges: строки без разделителя (grid/`|` в тексте) не таблицы", () => {
  const src = [
    "| Заголовок A | Заголовок B |",
    "+---------------+---------------+",
    "| 1           | 2           |",
    "",
    "Имя: {{ product|upper }}",
  ].join("\n");
  assert.equal(findTableBlockRanges(src).length, 0);
});

test("countTableGroups: multibody", () => {
  assert.equal(countTableGroups(["| A |", "|---|", "| 1 |"]), 1);
  assert.equal(countTableGroups(["| A |", "|---|", "| 1 |", "", "| 2 |"]), 2);
});

test("renderMmdTable: inline-рендер ячеек", () => {
  const html = renderMmdTable(["| A |", "|---|", "| **ж** |"], {
    inline: (t) => `<b>${t}</b>`,
  })!;
  assert.match(html, /<td><b>\*\*ж\*\*<\/b><\/td>/);
});

test("tableCaption: подпись из строки «[ … ]»", () => {
  assert.equal(tableCaption(["| A |", "|---|", "| 1 |", "[Параметры]"]), "Параметры");
  assert.equal(tableCaption(["| A |", "|---|", "| 1 |"]), null);
  assert.equal(tableCaption(["| A |", "|---|", "| 1 |", "[ ]"]), null);
  assert.equal(tableCaption(["| [ не подпись ] |", "|---|"]), null);
});

test("parseTableCaption: канон, алиасы и метка", () => {
  assert.deepEqual(parseTableCaption("[ Подпись ]"), { text: "Подпись", label: null });
  assert.deepEqual(parseTableCaption("Table: Подпись"), { text: "Подпись", label: null });
  assert.deepEqual(parseTableCaption(": Подпись"), { text: "Подпись", label: null });
  assert.deepEqual(parseTableCaption("[ Подпись ] {#tbl:params}"), {
    text: "Подпись",
    label: "tbl:params",
  });
  assert.deepEqual(parseTableCaption("Table: Подпись {#tbl:x}"), { text: "Подпись", label: "tbl:x" });
  assert.equal(parseTableCaption("| A | B |"), null);
  assert.equal(parseTableCaption("обычный текст"), null);
  assert.equal(parseTableCaption(":::"), null);
});

test("`+` в разделителе (перенос в LaTeX): таблица распознаётся", () => {
  const lines = ["| Ячейка |", "|:-------+|", "| строка один |"];
  assert.equal(isMmdTable(lines), true);
  const html = renderMmdTable(lines, { inline: raw })!;
  assert.match(html, /<table/);
  assert.match(html, /строка один/);
});

test("алиас подписи `Table: …` делает таблицу MMD и попадает в caption", () => {
  const lines = ["| A | B |", "|---|---|", "| 1 | 2 |", "Table: Подпись"];
  assert.equal(isMmdTable(lines), true);
  const html = renderMmdTable(lines, { inline: raw })!;
  assert.match(html, /<caption>Подпись<\/caption>/);
  assert.doesNotMatch(html, /Table:/);
});

test("метка в строке подписи → якорь, из текста убрана", () => {
  const lines = ["| A | B |", "|---|---|", "| 1 | 2 |", "[Подпись] {#tbl:params}"];
  const html = renderMmdTable(lines, { inline: raw })!;
  assert.match(html, /<caption>Подпись<span class="vl-label" id="tbl:params"><\/span><\/caption>/);
  assert.doesNotMatch(html, /\{#tbl:params\}/);
});

test("findTableBlockRanges: алиасная подпись входит в блок, но не через пустую строку", () => {
  const withCaption = findTableBlockRanges(["| A | B |", "|---|---|", "| 1 | 2 |", ": Подпись"].join("\n"));
  assert.equal(withCaption.length, 1);
  assert.deepEqual([withCaption[0].startLine, withCaption[0].endLine], [0, 3]);

  const withBlank = findTableBlockRanges(["| A | B |", "|---|---|", "| 1 | 2 |", "", ": Подпись"].join("\n"));
  assert.deepEqual([withBlank[0].startLine, withBlank[0].endLine], [0, 2]);
});
