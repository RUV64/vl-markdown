import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import {
  applyFencedDivs,
  applyMultiColumnCallouts,
  applyPageBreaks,
  isPageBreakText,
  parseFenceInfo,
  restoreCodeBlocks,
} from "../src/render/blocks";
import { parseCodeFences } from "../src/render/code-regions";

function doc(body: string) {
  const { document } = parseHTML(`<html><body>${body}</body></html>`);
  return document as unknown as Document;
}

test("isPageBreakText", () => {
  assert.equal(isPageBreakText("///"), true);
  assert.equal(isPageBreakText("  ///  "), true);
  assert.equal(isPageBreakText("////"), false);
  assert.equal(isPageBreakText("text"), false);
});

test("parseFenceInfo: классы, id, аргумент", () => {
  assert.deepEqual(parseFenceInfo("{.grid .wide #x} 2"), {
    classes: ["grid", "wide"],
    id: "x",
    arg: "2",
  });
  assert.deepEqual(parseFenceInfo("warning"), { classes: ["warning"], id: null, arg: "" });
  // `:::{div} text-center` — контейнер `div`, аргумент → классы.
  assert.deepEqual(parseFenceInfo("{div} text-center"), {
    classes: ["text-center"],
    id: null,
    arg: "",
  });
  assert.deepEqual(parseFenceInfo("{div} text-end"), {
    classes: ["text-end"],
    id: null,
    arg: "",
  });
});

test("applyPageBreaks: <p>///</p> → разделитель", () => {
  const d = doc("<p>до</p><p>///</p><p>после</p>");
  applyPageBreaks(d.body);
  assert.equal(d.querySelectorAll(".vl-pagebreak").length, 1);
  assert.doesNotMatch(d.body.textContent ?? "", /\/\/\//);
});

test("applyFencedDivs: контейнер .warning", () => {
  const d = doc("<p>::: {.warning}</p><p>Внутри</p><p>:::</p>");
  applyFencedDivs(d.body);
  const div = d.querySelector("div.warning");
  assert.ok(div);
  assert.match(div!.textContent ?? "", /Внутри/);
  // fences убраны, содержимое — единственный top-level элемент
  assert.equal(d.body.children.length, 1);
  assert.equal(d.body.children[0].tagName, "DIV");
  assert.doesNotMatch(d.body.textContent ?? "", /:::/);
});

test("applyFencedDivs: сетка grid + grid-item", () => {
  const d = doc(
    "<p>::::{grid} 2</p><p>:::{grid-item}</p><p>A</p><p>:::</p>" +
      "<p>:::{grid-item}</p><p>B</p><p>:::</p><p>::::</p>"
  );
  applyFencedDivs(d.body);
  const grid = d.querySelector(".vl-grid");
  assert.ok(grid);
  assert.match(grid!.getAttribute("style") ?? "", /--vl-cols:\s*2/);
  assert.equal(grid!.querySelectorAll(".vl-grid-item").length, 2);
});

test("applyFencedDivs: ::: {.page-break} → разделитель (алиас ///)", () => {
  const d = doc("<p>::: {.page-break}</p><p>:::</p>");
  applyFencedDivs(d.body);
  assert.equal(d.querySelectorAll(".vl-pagebreak").length, 1);
  assert.doesNotMatch(d.body.textContent ?? "", /:::/);
});

test("applyMultiColumnCallouts: [!multi-column] → сетка", () => {
  const d = doc(
    '<div class="callout" data-callout="multi-column">' +
      '<div class="callout-content">' +
      '<div class="callout" data-callout="note">A</div>' +
      '<div class="callout" data-callout="warning">B</div>' +
      "</div></div>"
  );
  applyMultiColumnCallouts(d.body);
  const grid = d.querySelector(".vl-grid");
  assert.ok(grid);
  assert.equal(grid!.querySelectorAll(".vl-grid-item").length, 2);
  assert.equal(d.querySelectorAll('[data-callout="multi-column"]').length, 0);
});

test("applyMultiColumnCallouts: выноска внутри колонки не становится колонкой", () => {
  const d = doc(
    '<div class="callout" data-callout="multi-column">' +
      '<div class="callout-content">' +
      '<div class="callout" data-callout="note">' +
      '<div class="callout-content">' +
      '<div class="callout" data-callout="tip">вложенная</div>' +
      "</div></div>" +
      '<div class="callout" data-callout="warning">B</div>' +
      "</div></div>"
  );
  applyMultiColumnCallouts(d.body);
  const grid = d.querySelector(".vl-grid");
  assert.ok(grid);
  // Две колонки (note, warning); tip остаётся внутри колонки note.
  assert.equal(grid!.querySelectorAll(".vl-grid-item").length, 2);
  assert.equal(
    grid!.querySelectorAll(".vl-grid-item")[0].querySelectorAll(".callout").length,
    2
  );
});

test("restoreCodeBlocks: возвращает текст, из которого Obsidian вырезал %%", () => {
  const text = ["```text", "просто текст", "%% и это текст %%", "```"].join("\n");
  const fences = parseCodeFences(text);
  // Obsidian оставил только первую строку — как он делает с комментарием
  const d = doc("<pre><code>просто текст\n</code></pre>");
  restoreCodeBlocks(d, fences, 0, fences[0].endLine);
  assert.equal(d.querySelector("code")!.textContent, "просто текст\n%% и это текст %%");
});

test("restoreCodeBlocks: сопоставление по содержимому, а не по индексу", () => {
  const text = ["```text", "a", "%% x %%", "```", "", "```text", "b", "%% y %%", "```"].join("\n");
  const fences = parseCodeFences(text);
  // В секции «лишний» <pre> перед целевым — индексы разъехались бы.
  const d = doc("<pre><code>иное</code></pre><pre><code>b\n</code></pre>");
  restoreCodeBlocks(d, fences, fences[1].startLine, fences[1].endLine);
  const pres = d.querySelectorAll("pre");
  assert.equal(pres[0].querySelector("code")!.textContent, "иное");
  assert.equal(pres[1].querySelector("code")!.textContent, "b\n%% y %%");
});

test("restoreCodeBlocks: блок без %% и чужая секция не трогаются", () => {
  const fences = parseCodeFences(["```python", "a = 1", "```"].join("\n"));
  const d = doc("<pre><code>a = 1\n</code></pre>");
  restoreCodeBlocks(d, fences, 0, 2);
  assert.equal(d.querySelector("code")!.textContent, "a = 1\n");

  const other = doc("<pre><code>иное</code></pre>");
  restoreCodeBlocks(other, fences, 10, 12);
  assert.equal(other.querySelector("code")!.textContent, "иное");
});
