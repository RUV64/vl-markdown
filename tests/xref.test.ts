import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { applyXrefs, collectLabels, resolveLabel, unwrapBracketTags, xrefText } from "../src/render/xref";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("xrefText", () => {
  assert.equal(xrefText("fig", 3), "рис. 3");
  assert.equal(xrefText("tbl", 1), "табл. 1");
  assert.equal(xrefText("eq", 2), "(2)");
  assert.equal(xrefText("sec", 4), "разд. 4");
});

test("collectLabels нумерует по видам", () => {
  const text = [
    "# Введение {#sec:intro}",
    "![Схема](a.png){#fig:a}",
    "$$x$$ {#eq:one}",
    "![Вторая](b.png){#fig:b}",
    "(my-label)=",
  ].join("\n");
  const labels = collectLabels(text);
  assert.deepEqual(labels.get("fig:a"), { kind: "fig", num: 1 });
  assert.deepEqual(labels.get("fig:b"), { kind: "fig", num: 2 });
  assert.deepEqual(labels.get("eq:one"), { kind: "eq", num: 1 });
  assert.deepEqual(labels.get("sec:intro"), { kind: "sec", num: 1 });
  assert.deepEqual(labels.get("my-label"), { kind: "sec", num: 2 });
});

test("collectLabels: :name: в директивах figure/table/code-block", () => {
  const text = [
    "```{figure} a.png",
    ":name: fig-pixels",
    "Подпись",
    "```",
    "",
    "```{table} Таблица",
    ":name: tbl-formats",
    "```",
    "",
    "```{code-block} python",
    ":name: lst-hello",
    "```",
  ].join("\n");
  const labels = collectLabels(text);
  assert.deepEqual(labels.get("fig-pixels"), { kind: "fig", num: 1 });
  assert.deepEqual(labels.get("fig:fig-pixels"), { kind: "fig", num: 1 });
  assert.deepEqual(labels.get("tbl-formats"), { kind: "tbl", num: 1 });
  assert.deepEqual(labels.get("lst-hello"), { kind: "lst", num: 1 });
});

test("resolveLabel: фолбэк kind:label → kind-label → label", () => {
  const labels = new Map([
    ["sec-top", { kind: "sec", num: 1 }],
    ["fig:gradient", { kind: "fig", num: 2 }],
  ]);
  assert.deepEqual(resolveLabel(labels, "fig:gradient"), { kind: "fig", num: 2 });
  assert.deepEqual(resolveLabel(labels, "sec:top"), { kind: "sec", num: 1 });
  assert.equal(resolveLabel(labels, "fig:none"), undefined);
});

test("collectLabels: {#name} без вида не регистрируется", () => {
  assert.equal(collectLabels("# Раздел {#sec-top}").size, 0);
});

test("applyXrefs: ссылка [#fig:label]", () => {
  const d = doc("<p>см. [#fig:a] и всё</p>");
  applyXrefs(d.body, new Map([["fig:a", { kind: "fig", num: 3 }]]));
  const a = d.querySelector("a.vl-xref");
  assert.ok(a);
  assert.equal(a!.getAttribute("href"), "#fig:a");
  assert.equal(a!.textContent, "рис. 3");
});

test("applyXrefs: неизвестная метка помечается", () => {
  const d = doc("<p>[#fig:nope]</p>");
  applyXrefs(d.body, new Map());
  assert.ok(d.querySelector("a.vl-xref-missing"));
});

test("applyXrefs: объявление {#…} скрывается в якорь", () => {
  const d = doc("<p>Текст {#fig:a} конец</p>");
  applyXrefs(d.body, new Map());
  const label = d.querySelector("span.vl-label");
  assert.ok(label);
  assert.equal(label!.getAttribute("id"), "fig:a");
  assert.doesNotMatch(d.body.textContent ?? "", /\{#fig:a\}/);
});

test("collectLabels: MyST-метка (label)= кириллицей", () => {
  const labels = collectLabels(["Раздел", "(раздел-один)="].join("\n"));
  assert.deepEqual(labels.get("раздел-один"), { kind: "sec", num: 1 });
});

test("unwrapBracketTags: Obsidian-тег `#fig` внутри `[#fig:label]` склеивается", () => {
  const d = doc('<p>См. [<a class="tag">#fig</a>:logo] и всё.</p>');
  unwrapBracketTags(d.body);
  assert.equal(d.body.textContent, "См. [#fig:logo] и всё.");
  // после склейки ссылка-подпись заменяется штатно
  applyXrefs(d.body, new Map([["fig:logo", { kind: "fig", num: 1 }]]));
  assert.match(d.body.innerHTML, /<a class="vl-xref" href="#fig:logo">рис\. 1<\/a>/);
});

test("unwrapBracketTags: обычный #тег не трогается", () => {
  const d = doc('<p>Текст <a class="tag">#тег</a> и [<a class="tag">#fig</a>:x]</p>');
  unwrapBracketTags(d.body);
  assert.match(d.body.innerHTML, /<a class="tag">#тег<\/a>/);
  assert.match(d.body.textContent!, /\[#fig:x\]/);
});

test("collectLabels(withLines): номер строки объявления", () => {
  const text = ["# Введение {#sec:intro}", "", "![Схема](a.png){#fig:a}", "(my-label)="].join("\n");
  const labels = collectLabels(text, true);
  assert.equal(labels.get("sec:intro")!.line, 0);
  assert.equal(labels.get("fig:a")!.line, 2);
  assert.equal(labels.get("my-label")!.line, 3);
  // без флага поле не появляется (форма ответа прежняя)
  assert.deepEqual(collectLabels(text).get("fig:a"), { kind: "fig", num: 1 });
});

test("collectLabels: :name: директивы даёт строку открывающего фенса", () => {
  const text = ["```{figure} a.png", ":name: fig-logo", "```"].join("\n");
  assert.equal(collectLabels(text, true).get("fig:fig-logo")!.line, 0);
});

test("unwrapBracketTags: тег включает двоеточие (`#fig:logo` + `]`)", () => {
  const d = doc('<p>См. [<a class="tag">#fig:logo</a>] и всё.</p>');
  assert.equal(unwrapBracketTags(d.body), 1);
  assert.equal(d.body.textContent, "См. [#fig:logo] и всё.");
  applyXrefs(d.body, new Map([["fig:logo", { kind: "fig", num: 1 }]]));
  assert.match(d.body.innerHTML, /href="#fig:logo">рис\. 1</);
});

test("unwrapBracketTags: чужая вставка после тега не склеивается", () => {
  const d = doc('<p>[<a class="tag">#tag</a>] обычная ссылка</p>');
  assert.equal(unwrapBracketTags(d.body), 0);
  assert.match(d.body.innerHTML, /<a class="tag">#tag<\/a>/);
});

test("applyXrefs: пробел вокруг метки допускается ([#fig: logo])", () => {
  const d = doc("<p>См. [#fig: logo] и всё.</p>");
  applyXrefs(d.body, new Map([["fig:logo", { kind: "fig", num: 1 }]]));
  const a = d.querySelector("a.vl-xref")!;
  assert.equal(a.getAttribute("href"), "#fig:logo");
  assert.equal(a.textContent, "рис. 1");
});
