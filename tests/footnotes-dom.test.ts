import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { applyFootnotes } from "../src/render/footnotes-dom";

function root(body: string): HTMLElement {
  const doc = parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
  return doc.body as unknown as HTMLElement;
}

test("footnotes-dom: инлайн → sup + список", () => {
  const el = root("<p>Текст^[Сноска.]</p>");
  assert.equal(applyFootnotes(el), 1);
  assert.ok(el.querySelector("sup.vl-fn"));
  assert.equal(el.querySelector(".vl-fn-list li")?.textContent, "Сноска.");
});

test("footnotes-dom: идемпотентно (второй прогон — ноль)", () => {
  const el = root("<p>Текст^[Сноска.]</p>");
  applyFootnotes(el);
  assert.equal(applyFootnotes(el), 0);
});

test("footnotes-dom: код не трогаем", () => {
  assert.equal(applyFootnotes(root("<p><code>a^[b]</code></p>")), 0);
});
