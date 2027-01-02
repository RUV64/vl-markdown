import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { applyInlineAttributes } from "../src/render/attributes";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("заголовок: {#id} → id, атрибут убран из текста", () => {
  const d = doc("<h2>2. Атрибуты {#sec-attributes}</h2>");
  applyInlineAttributes(d.body);
  const h = d.querySelector("h2")!;
  assert.equal(h.id, "sec-attributes");
  assert.equal(h.textContent, "2. Атрибуты ");
});

test("заголовок: {.class} → класс на элементе, key=\"value\" → data-атрибут", () => {
  const d = doc('<h1>Схема {.appendix subtitle="(справочное)"}</h1>');
  applyInlineAttributes(d.body);
  const h = d.querySelector("h1")!;
  assert.ok(h.classList.contains("appendix"));
  assert.equal(h.getAttribute("data-subtitle"), "(справочное)");
  assert.equal(h.textContent, "Схема ");
});

test("заголовок: {#id .class} → id, класс убран", () => {
  const d = doc("<h3>Раздел {#sec-explicit .custom-class}</h3>");
  applyInlineAttributes(d.body);
  assert.equal(d.querySelector("h3")!.id, "sec-explicit");
});

test("абзац: {#id} → скрытый якорь; {.class}/{-} убираются", () => {
  const d = doc("<p>Текст {#p-with-attrs .lead}</p><h4>Введение {.unnumbered}</h4><h4>Прил {-}</h4>");
  applyInlineAttributes(d.body);
  assert.ok(d.querySelector("span.vl-label#p-with-attrs"));
  assert.doesNotMatch(d.body.textContent ?? "", /\{[.#-]/);
  assert.doesNotMatch(d.querySelector("h4")!.textContent ?? "", /\{/);
});

test("блочная ссылка ^id → id блока, текст убран", () => {
  const d = doc("<p>якорь в конце строки ^blk-test</p>");
  applyInlineAttributes(d.body);
  const p = d.querySelector("p")!;
  assert.equal(p.id, "blk-test");
  assert.equal(p.textContent, "якорь в конце строки");
});

test("блочная ссылка ^id кириллицей → id блока, текст убран", () => {
  const d = doc("<p>Текст блока с меткой. ^блок-id</p>");
  applyInlineAttributes(d.body);
  const p = d.querySelector("p")!;
  assert.equal(p.id, "блок-id");
  assert.equal(p.textContent.trim(), "Текст блока с меткой.");
});

test("заголовок: {#раздел} кириллицей → id, атрибут убран", () => {
  const d = doc("<h2>Раздел {#раздел}</h2>");
  applyInlineAttributes(d.body);
  const h = d.querySelector("h2")!;
  assert.equal(h.id, "раздел");
  assert.equal(h.textContent.trim(), "Раздел");
});

test("заголовок с чужим id: slug сохраняется, наш якорь — отдельно", () => {
  const d = doc('<h2 id="раздел-с-кириллическим-якорем">Раздел {#раздел-якорь}</h2>');
  applyInlineAttributes(d.body);
  const h = d.querySelector("h2")!;
  assert.equal(h.id, "раздел-с-кириллическим-якорем"); // slug Obsidian цел
  assert.ok(h.querySelector("span.vl-label#раздел-якорь")); // наш якорь рядом
});
