import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { applyChips } from "../src/render/chips";
import { applyImageCaptions } from "../src/render/images";
import { applyDefinitionLists } from "../src/render/deflist";
import { applyInlineAttributes } from "../src/render/attributes";
import { applyRoles } from "../src/render/roles";
import { applyXrefs, collectLabels, unwrapBracketTags } from "../src/render/xref";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("applyChips идемпотентен (не вкладывает чипы)", () => {
  const d = doc("<p>Значение {{ key }} и алиас {page}.</p>");
  applyChips(d.body);
  const once = d.querySelectorAll(".vl-chip").length;
  applyChips(d.body);
  assert.equal(d.querySelectorAll(".vl-chip").length, once);
  assert.equal(d.querySelectorAll(".vl-chip .vl-chip").length, 0);
});

test("applyXrefs идемпотентен (не дублирует ссылки и якоря)", () => {
  const d = doc("<p>См. [#fig:logo] и {#fig:logo}</p>");
  const labels = collectLabels("{#fig:logo}");
  applyXrefs(d.body, labels);
  applyXrefs(d.body, labels);
  assert.equal(d.querySelectorAll("a.vl-xref").length, 1);
  assert.equal(d.querySelectorAll("span.vl-label").length, 1);
});

test("applyImageCaptions идемпотентен (одна <figure> на картинку)", () => {
  const d = doc('<p><img src="a.png" alt="Схема"></p>');
  applyImageCaptions(d.body);
  applyImageCaptions(d.body);
  assert.equal(d.querySelectorAll("figure.vl-figure").length, 1);
  assert.equal(d.querySelectorAll("figcaption").length, 1);
});

test("applyDefinitionLists идемпотентен", () => {
  const d = doc("<p>Термин\n: Определение</p>");
  applyDefinitionLists(d.body);
  const once = d.querySelectorAll("dl.vl-deflist").length;
  applyDefinitionLists(d.body);
  assert.equal(d.querySelectorAll("dl.vl-deflist").length, once);
});

test("unwrapBracketTags: повторный вызов безопасен", () => {
  const d = doc("<p>[<a class='tag'>#fig</a>:logo]</p>");
  unwrapBracketTags(d.body);
  unwrapBracketTags(d.body);
  assert.equal(d.querySelectorAll("a.tag").length, 0);
  assert.equal(d.querySelector("p")!.textContent, "[#fig:logo]");
});

test("applyInlineAttributes идемпотентен", () => {
  const d = doc("<p>Заголовок {#sec:a .unnumbered} и ^blk</p>");
  applyInlineAttributes(d.body);
  const once = d.body.innerHTML;
  applyInlineAttributes(d.body);
  assert.equal(d.body.innerHTML, once);
});

test("applyRoles идемпотентен", () => {
  const d = doc("<p>см. {cite}<code>smith2020</code></p>");
  const handler = (target: string, doc0: Document): Element => doc0.createElement("span");
  applyRoles(d.body, { cite: handler });
  const once = d.body.innerHTML;
  applyRoles(d.body, { cite: handler });
  assert.equal(d.body.innerHTML, once);
});
