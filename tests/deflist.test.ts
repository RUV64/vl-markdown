import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import {
  applyDefinitionLists,
  buildDefListFromSource,
  isDefinitionList,
  parseDefListRanges,
  plainInline,
  splitIntoLines,
} from "../src/render/deflist";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("splitIntoLines: \\n и <br> дают отдельные строки", () => {
  const d1 = doc("<p>Термин\n: Опр</p>");
  assert.equal(splitIntoLines(d1.querySelector("p")!).length, 2);
  const d2 = doc("<p>Термин<br>: Опр</p>");
  assert.equal(splitIntoLines(d2.querySelector("p")!).length, 2);
});

test("isDefinitionList: термин + строка «: …»", () => {
  const ok = doc("<p>Термин\n: Опр</p>");
  assert.equal(isDefinitionList(splitIntoLines(ok.querySelector("p")!)), true);
  const no = doc("<p>Обычный текст</p>");
  assert.equal(isDefinitionList(splitIntoLines(no.querySelector("p")!)), false);
  const no2 = doc("<p>Термин\nбез двоеточия</p>");
  assert.equal(isDefinitionList(splitIntoLines(no2.querySelector("p")!)), false);
});

test("applyDefinitionLists: абзац → <dl>", () => {
  const d = doc("<p>Термин\n: Определение</p>");
  applyDefinitionLists(d.body);
  const dl = d.querySelector("dl.vl-deflist");
  assert.ok(dl);
  assert.equal(dl!.querySelector("dt")!.textContent, "Термин");
  assert.equal(dl!.querySelector("dd")!.textContent, "Определение");
  assert.equal(d.querySelector("p"), null);
});

test("applyDefinitionLists: несколько определений у термина", () => {
  const d = doc("<p>Термин\n: Опр 1\n: Опр 2</p>");
  applyDefinitionLists(d.body);
  assert.equal(d.querySelectorAll("dd").length, 2);
  assert.deepEqual(
    Array.from(d.querySelectorAll("dd")).map((x) => x.textContent),
    ["Опр 1", "Опр 2"]
  );
});

test("applyDefinitionLists: соседние абзацы сливаются в один <dl>", () => {
  const d = doc("<p>Термин 1\n: Опр 1</p><p>Термин 2\n: Опр 2</p>");
  applyDefinitionLists(d.body);
  assert.equal(d.querySelectorAll("dl.vl-deflist").length, 1);
  assert.equal(d.querySelectorAll("dt").length, 2);
  assert.equal(d.querySelectorAll("dd").length, 2);
});

test("applyDefinitionLists: обычный абзац не трогается", () => {
  const d = doc("<p>Просто текст</p>");
  applyDefinitionLists(d.body);
  assert.ok(d.querySelector("p"));
  assert.equal(d.querySelector("dl"), null);
});

test("applyDefinitionLists: inline-разметка внутри определения сохраняется", () => {
  const d = doc('<p>Термин\n: <strong>важно</strong> и <a href="x">ссылка</a></p>');
  applyDefinitionLists(d.body);
  assert.equal(d.querySelector("dd")!.innerHTML.trim(), '<strong>важно</strong> и <a href="x">ссылка</a>');
});

test("parseDefListRanges: термин и определения с номерами строк", () => {
  const text = ["Вступление", "Термин", ": Опр 1", ": Опр 2", "", "Ещё"].join("\n");
  const ranges = parseDefListRanges(text);
  assert.equal(ranges.length, 1);
  assert.deepEqual(ranges[0], {
    startLine: 1,
    endLine: 3,
    term: "Термин",
    defs: ["Опр 1", "Опр 2"],
  });
});

test("parseDefListRanges: два блока подряд", () => {
  const text = ["Термин A", ": A1", "Термин B", ": B1"].join("\n");
  const ranges = parseDefListRanges(text);
  assert.deepEqual(
    ranges.map((r) => [r.startLine, r.endLine, r.term]),
    [
      [0, 1, "Термин A"],
      [2, 3, "Термин B"],
    ]
  );
});

test("parseDefListRanges: одиночное «: …» и пункт списка не срабатывают", () => {
  assert.deepEqual(parseDefListRanges(": одинокое определение"), []);
  assert.deepEqual(parseDefListRanges(["- пункт", ": опр"].join("\n")), []);
  assert.deepEqual(parseDefListRanges(["", ": опр"].join("\n")), []);
  assert.deepEqual(parseDefListRanges(["# Заголовок", ": опр"].join("\n")), []);
});

test("parseDefListRanges: фенс-линии и алиасы подписи — не определения", () => {
  assert.deepEqual(parseDefListRanges(["Текст", "::: {.note}", ":::"].join("\n")), []);
  assert.deepEqual(parseDefListRanges(["A", ":::{grid-item}", "B", ":::"].join("\n")), []);
  assert.deepEqual(parseDefListRanges(["| A | B |", "|:--|--:|"].join("\n")), []);
  assert.deepEqual(parseDefListRanges(["Table: Подпись", ": Подпись двоеточием"].join("\n")), []);
});

test("parseDefListRanges: определение с отступом", () => {
  assert.deepEqual(parseDefListRanges(["  Термин", "  : Опр"].join("\n")), [
    { startLine: 0, endLine: 1, term: "Термин", defs: ["Опр"] },
  ]);
});

test("applyDefinitionLists: слияние через границу секций Obsidian", () => {
  const d = doc(
    '<div id="prev"><dl class="vl-deflist"><dt>Давление</dt><dd>Сила на площадь.</dd></dl></div>' +
      '<div id="section"><p>Температура\n: Мера энергии.</p></div>'
  );
  const section = d.querySelector("#section")!;
  applyDefinitionLists(section);
  const dl = d.querySelector("#prev dl")!;
  assert.equal(dl.querySelectorAll("dt").length, 2);
  assert.equal(dl.querySelectorAll("dd").length, 2);
  assert.equal(dl.querySelectorAll("dt")[1].textContent, "Температура");
  assert.equal(section.querySelector("p"), null);
});

test("applyDefinitionLists: секция — сам абзац (корень тоже обрабатывается)", () => {
  const d = doc("<p>Термин\n: Определение</p>");
  applyDefinitionLists(d.querySelector("p")!);
  const dl = d.querySelector("dl.vl-deflist")!;
  assert.ok(dl, "абзац-корень должен превратиться в <dl>");
  assert.equal(dl.querySelector("dt")!.textContent, "Термин");
  assert.equal(dl.querySelector("dd")!.textContent, "Определение");
  assert.equal(d.querySelector("p"), null);
});

test("buildDefListFromSource: <dl> строится по исходнику секции", () => {
  const d = doc("");
  const dl = buildDefListFromSource(d, {
    startLine: 0,
    endLine: 2,
    term: "Термин",
    defs: ["Опр 1", "Опр 2"],
  });
  assert.equal(dl.className, "vl-deflist");
  assert.equal(dl.querySelectorAll("dt").length, 1);
  assert.equal(dl.querySelectorAll("dd").length, 2);
  assert.equal(dl.querySelector("dt")!.textContent, "Термин");
  assert.deepEqual(
    Array.from(dl.querySelectorAll("dd")).map((dd) => dd.textContent),
    ["Опр 1", "Опр 2"]
  );
});

test("структура Obsidian: <br> + текст с ведущим \\n (лишняя пустая строка)", () => {
  // Ровно так отдаёт Obsidian: мягкий перенос — <br>, а текст после него с "\n".
  const d = doc('<div class="el-p"><p dir="auto">Термин<br>\n: Определение термина.</p></div>');
  const p = d.querySelector("p")!;
  const lines = splitIntoLines(p);
  assert.equal(lines.length, 3, "в разборе появляется пустая строка");
  assert.equal(isDefinitionList(lines), true, "пустая строка не должна ломать распознавание");
  applyDefinitionLists(p);
  const dl = d.querySelector("dl.vl-deflist")!;
  assert.equal(dl.querySelector("dt")!.textContent, "Термин");
  assert.equal(dl.querySelector("dd")!.textContent, "Определение термина.");
});

test("plainInline: снимает разметку для сопоставления термина", () => {
  assert.equal(plainInline("Термин с **разметкой** и [ссылкой](https://a)"), "Термин с разметкой и ссылкой");
  assert.equal(plainInline("`код` и ==выделение=="), "код и выделение");
});
