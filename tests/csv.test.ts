import assert from "node:assert/strict";
import test from "node:test";

import { csvTableHtml, parseCsv, resolveDelim } from "../src/render/csv";
import { parseDirectiveOptions } from "../src/render/myst";

const opts = { delim: ",", quote: '"', escape: '"', keepspace: false };

test("csv pipeline: options + body (репро директивы)", () => {
  const raw = ":header-rows: 1\n\nИмя,Роль\nАлиса,админ\nБоб,гость\n";
  const { options, body } = parseDirectiveOptions(raw);
  assert.equal(options["header-rows"], "1");
  const rows = parseCsv(body, opts);
  assert.equal(rows.length, 3);
  assert.ok(csvTableHtml(rows, { headerRows: 1, align: "", caption: "", label: "", cls: "" }));
});

test("resolveDelim: tab/space/символ/по умолчанию", () => {
  assert.equal(resolveDelim("tab"), "\t");
  assert.equal(resolveDelim("space"), " ");
  assert.equal(resolveDelim(";"), ";");
  assert.equal(resolveDelim(""), ",");
});

test("parseCsv: кавычки, запятые и переносы внутри полей", () => {
  const rows = parseCsv('a,"b,c",d\n"x\ny",e,f', opts);
  assert.deepEqual(rows, [
    ["a", "b,c", "d"],
    ["x\ny", "e", "f"],
  ]);
});

test("parseCsv: удвоенная кавычка как escape", () => {
  assert.deepEqual(parseCsv('"a""b",c', opts), [['a"b', "c"]]);
});

test("parseCsv: delim=tab", () => {
  assert.deepEqual(parseCsv("a\tb\nc\td", { ...opts, delim: "\t" }), [
    ["a", "b"],
    ["c", "d"],
  ]);
});

test("csvTableHtml: thead по header-rows, caption, label, выравнивание", () => {
  const html = csvTableHtml(
    [
      ["H1", "H2"],
      ["a", "b"],
    ],
    { headerRows: 1, align: "center", caption: "Табл.", label: "t1", cls: "" }
  );
  assert.ok(html);
  assert.match(html!, /<caption>Табл\.<\/caption>/);
  assert.match(html!, /<thead><tr><th>H1<\/th><th>H2<\/th><\/tr><\/thead>/);
  assert.match(html!, /<tbody><tr><td>a<\/td><td>b<\/td><\/tr><\/tbody>/);
  assert.match(html!, /class="vl-csv-table vl-align-center"/);
  assert.match(html!, /id="t1"/);
});

test("csvTableHtml: без header → нет thead; экранирование ячеек", () => {
  const html = csvTableHtml([["<x>"]], {
    headerRows: 0,
    align: "",
    caption: "",
    label: "",
    cls: "",
  });
  assert.ok(html);
  assert.doesNotMatch(html!, /<thead>/);
  assert.match(html!, /&lt;x&gt;/);
  assert.equal(csvTableHtml([], { headerRows: 0, align: "", caption: "", label: "", cls: "" }), null);
});
