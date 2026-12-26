import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import {
  parseNumlist,
  parseNumlistScheme,
  renderCounter,
  type NumlistStyle,
} from "../src/render/numlist";
import { applyNumlistToSection } from "../src/render/numlist-dom";
import { collectLabelsWithNumlist } from "../src/render/note-index";
import { createVLMarkdown } from "../src/render/pipeline";
import { xrefText } from "../src/render/xref";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("renderCounter: арабские, латиница, кириллица", () => {
  assert.equal(renderCounter("1", 7), "7");
  assert.equal(renderCounter("a", 1), "a");
  assert.equal(renderCounter("a", 26), "z");
  assert.equal(renderCounter("a", 27), "aa"); // Excel-style
  assert.equal(renderCounter("A", 28), "AB");
  assert.equal(renderCounter("б", 1), "а");
  assert.equal(renderCounter("Б", 33), "Я");
  assert.equal(renderCounter("б", 34), "аа"); // 33 буквы → Excel-style
});

test("renderCounter: римские и hex", () => {
  assert.equal(renderCounter("I", 4), "IV");
  assert.equal(renderCounter("i", 9), "ix");
  assert.equal(renderCounter("I", 1990), "MCMXC");
  assert.equal(renderCounter("x", 26), "1a");
  assert.equal(renderCounter("X", 255), "FF");
});

test("parseNumlistScheme: стили, nodot, сброс", () => {
  assert.deepEqual(parseNumlistScheme("I,Б,A,1,a,nodot"), {
    styles: ["I", "Б", "A", "1", "a"],
    nodot: true,
  });
  assert.deepEqual(parseNumlistScheme("1"), { styles: ["1"], nodot: false });
  assert.equal(parseNumlistScheme(""), null);
  assert.equal(parseNumlistScheme("nodot"), null); // только флаг → сброс
  // мусорные токены игнорируются, порядок сохраняется, не более 6 уровней
  assert.deepEqual(parseNumlistScheme("1,zz,A,б,i,x,X,7"), {
    styles: ["1", "A", "б", "i", "x", "X"],
    nodot: false,
  });
});

test("parseNumlist: директива + пункты по отступу", () => {
  const text = [":::{numlist} I,1,a", "; Раздел", "  ; Подраздел", "    ; Пункт"].join("\n");
  const { directives, items } = parseNumlist(text);
  assert.equal(directives.length, 1);
  assert.deepEqual(
    items.map((it) => [it.level, it.number, it.text]),
    [
      [1, "I.", "Раздел"],
      [2, "I.1.", "Подраздел"],
      [3, "I.1.a.", "Пункт"],
    ],
  );
});

test("parseNumlist: nodot убирает завершающую точку", () => {
  const text = [":::{numlist} I,Б,A,1,a,nodot", "; Раздел", "  ; Подраздел"].join("\n");
  const { items } = parseNumlist(text);
  assert.deepEqual(items.map((it) => it.number), ["I", "I.А"]);
});

test("parseNumlist: пункты-заголовки (уровень по числу #)", () => {
  const text = [":::{numlist} I,1,a", "# ; Раздел", "## ; Подраздел", "### ; Пункт"].join("\n");
  const { items } = parseNumlist(text);
  assert.deepEqual(
    items.map((it) => [it.heading, it.level, it.number]),
    [
      [1, 1, "I."],
      [2, 2, "I.1."],
      [3, 3, "I.1.a."],
    ],
  );
});

test("parseNumlist: счётчики продолжаются, сброс — новой директивой", () => {
  const text = [
    ":::{numlist} 1",
    "; A",
    "; B",
    ":::{numlist}", // сброс счётчиков (схема сохраняется)
    "; C",
  ].join("\n");
  const { items } = parseNumlist(text);
  assert.deepEqual(items.map((it) => it.number), ["1.", "2.", "1."]);
});

test("parseNumlist: уровень глубже заданных стилей — клампится", () => {
  const text = [
    ":::{numlist} 1,1,1,1,1,1",
    "; L1",
    "  ; L2",
    "    ; L3",
    "      ; L4",
    "        ; L5",
    "          ; L6",
    "            ; L7", // 7-й → 6-й
  ].join("\n");
  const { items } = parseNumlist(text);
  assert.deepEqual(items.map((it) => it.level), [1, 2, 3, 4, 5, 6, 6]);
});

test("parseNumlist: без директивы пункты не нумеруются", () => {
  const { items } = parseNumlist("; просто строка\nтекст");
  assert.equal(items.length, 0);
});

test("parseNumlist: строки внутри код-фенса игнорируются", () => {
  const text = ["```", ":::{numlist} 1", "; в коде", "```", ":::{numlist} 1", "; наружу"].join("\n");
  const { directives, items } = parseNumlist(text);
  assert.equal(directives.length, 1);
  assert.deepEqual(items.map((it) => it.text), ["наружу"]);
});

test("все стили дают непустой номер", () => {
  for (const style of ["a", "A", "б", "Б", "i", "I", "1", "x", "X"] as NumlistStyle[]) {
    assert.ok(renderCounter(style, 3).length > 0, style);
  }
});

test("numlist: метка пункта {#kind:label} и её иерархический номер для xref", () => {
  const text = [":::{numlist} I,1", "; Раздел {#sec:intro}", "  ; Подраздел {#sec:sub}"].join("\n");
  const { items } = parseNumlist(text);
  assert.deepEqual(items[0].label, { kind: "sec", key: "intro" });
  assert.equal(items[1].label?.key, "sub");

  const labels = collectLabelsWithNumlist(text);
  assert.equal(labels.get("sec:intro")?.num, "I");
  assert.equal(labels.get("intro")?.num, "I"); // bare-ключ для `{ref}`intro``
  assert.equal(labels.get("sec:sub")?.num, "I.1");
  assert.equal(xrefText("sec", labels.get("sec:intro")!.num), "разд. I");
});

test("numlist: пункт без метки не добавляет xref-метку", () => {
  const text = [":::{numlist} 1", "; Обычный пункт"].join("\n");
  const labels = collectLabelsWithNumlist(text);
  assert.equal(labels.size, 0);
});

test("applyNumlistToSection: скрывает директиву и нумерует пункты", () => {
  const source = [":::{numlist} I,1,a", "; Раздел", "  ; Подраздел"].join("\n");
  const parse = parseNumlist(source);
  const d = doc("<p>:::{numlist} I,1,a<br>; Раздел<br>  ; Подраздел</p>");
  const el = d.querySelector("p")!;
  const n = applyNumlistToSection(el, { text: source, lineStart: 0, lineEnd: 2 }, parse, createVLMarkdown());
  assert.equal(n, 3);
  const items = Array.from(el.querySelectorAll(".vl-numlist-item"));
  assert.equal(items.length, 2);
  assert.equal(items[0].textContent, "I. Раздел");
  assert.equal(items[1].querySelector(".vl-numlist-num")!.textContent, "I.1. ");
  assert.equal(items[1].getAttribute("data-level"), "2");
});

test("applyNumlistToSection: пункт-заголовок сохраняет уровень заголовка", () => {
  const source = [":::{numlist} 1,nodot", "## ; Раздел"].join("\n");
  const parse = parseNumlist(source);
  const d = doc("<h2>## ; Раздел</h2>");
  const el = d.querySelector("h2")!;
  applyNumlistToSection(el, { text: source, lineStart: 0, lineEnd: 1 }, parse, createVLMarkdown());
  const item = el.querySelector(".vl-numlist-item")!;
  assert.equal(item.tagName, "H2");
  assert.equal(item.classList.contains("vl-numlist-heading"), true);
  assert.equal(item.textContent, "1 Раздел");
});

test("applyNumlistToSection: секция без numlist не трогается", () => {
  const d = doc("<p>обычный текст</p>");
  const el = d.querySelector("p")!;
  const n = applyNumlistToSection(el, { text: "обычный текст", lineStart: 0, lineEnd: 0 }, parseNumlist(""), createVLMarkdown());
  assert.equal(n, 0);
  assert.equal(el.textContent, "обычный текст");
});
