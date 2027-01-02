import assert from "node:assert/strict";
import test from "node:test";

import { createApi } from "../src/api";

test("api.fenceAt: находит блок-фенс под смещением", () => {
  const api = createApi("test");
  const text = "до\n\n:::{.note}\nвнутри\n:::\n\nпосле";
  const offset = text.indexOf("внутри") + 1;
  const block = api.fenceAt(text, offset);
  assert.ok(block);
  assert.equal(block!.startLine, 2);
  assert.equal(block!.endLine, 4);
});

test("api.fenceAt: вне блока → null", () => {
  const api = createApi("test");
  assert.equal(api.fenceAt("просто текст", 3), null);
});

test("api.parseFences: возвращает блоки", () => {
  const api = createApi("test");
  assert.equal(api.parseFences(":::{.note}\nA\n:::").length, 1);
});

test("api.renderMarkdown: VL-конструкции → HTML (headless)", () => {
  const api = createApi("test");
  const html = api.renderMarkdown("==hi==\n\n| A | B |\n|--|--|\n| 1 | 2 |\n[Cap]");
  assert.match(html, /<mark>hi<\/mark>/);
  assert.match(html, /<caption>Cap<\/caption>/);
});

test("api.renderInline: без обёртки <p>", () => {
  const api = createApi("test");
  assert.equal(api.renderInline("**x**"), "<strong>x</strong>");
});

test("api.parseDocument: агрегирует VL-конструкции", () => {
  const api = createApi("test");
  const text = [
    ":::{.note}",
    "hi",
    ":::",
    "```{figure} a.png",
    "x",
    "```",
    "::: {numlist}",
    "* A",
    ":::",
    "| A | B |",
    "|--|--|",
    "| 1 | 2 |",
    "{#tbl:t}",
  ].join("\n");
  const doc = api.parseDocument(text);
  assert.ok(doc.fences.length >= 1);
  assert.ok(doc.directives.some((d) => d.name === "figure"));
  assert.ok(doc.tables.length >= 1);
  assert.ok(doc.labels.size >= 1);
});

test("api.apiVersion: экспортируется контракт", () => {
  const api = createApi("test");
  assert.equal(api.apiVersion, 2);
});
