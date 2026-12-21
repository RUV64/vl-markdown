import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { applyChips, chipBlock } from "../src/render/chips";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("applyChips: {{ … }} → чип", () => {
  const d = doc("<p>Версия: {{ version }} и {{ stand | upper }}.</p>");
  applyChips(d.body);
  const chips = d.querySelectorAll(".vl-chip");
  assert.equal(chips.length, 2);
  assert.match(chips[0].textContent ?? "", /version/);
  // Все {{ … }} обёрнуты в чипы (вне .vl-chip не остаётся).
  for (const chip of Array.from(chips)) chip.remove();
  assert.doesNotMatch(d.body.textContent ?? "", /\{\{/);
});

test("applyChips: {page}/{title} — алиасы {{ … }}", () => {
  const d = doc("<p>Стр. {page} из {pages}, заголовок: {title}</p>");
  applyChips(d.body);
  assert.equal(d.querySelectorAll(".vl-chip").length, 3);
  assert.doesNotMatch(d.body.textContent ?? "", /\{page\}|\{pages\}|\{title\}/);
});

test("applyChips: не трогает {{…}} внутри кода", () => {
  const d = doc("<p><code>{{ x }}</code></p>");
  applyChips(d.body);
  assert.equal(d.querySelectorAll(".vl-chip").length, 0);
});

test("chipBlock: блочный чип с аргументом", () => {
  const el = chipBlock(doc("").ownerDocument ?? doc(""), "include", "intro.md");
  assert.match(el.textContent ?? "", /\{include\} intro\.md/);
  assert.equal(el.getAttribute("title"), "build-time");
});
