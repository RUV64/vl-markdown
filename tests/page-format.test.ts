import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { applyPageFormatMarkers, markFillPage, PAGE_FORMATS } from "../src/render/page-format";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("page-format: секции получают бейдж формата", () => {
  const d = doc('<div class="landscape"><p>x</p></div><div class="a3-landscape"><p>y</p></div>');
  assert.equal(applyPageFormatMarkers(d.body), 2);
  assert.ok(d.querySelector("div.landscape .vl-page-format-badge"));
  assert.equal(
    d.querySelector("div.a3-landscape .vl-page-format-badge")?.textContent,
    "A3 landscape"
  );
});

test("page-format: идемпотентно и без лишних секций", () => {
  const d = doc('<div class="landscape"><p>x</p></div><div class="note"><p>z</p></div>');
  applyPageFormatMarkers(d.body);
  assert.equal(applyPageFormatMarkers(d.body), 0);
  assert.equal(d.querySelectorAll(".vl-page-format-badge").length, 1);
});

test("page-format: fill_page бейдж на таблице", () => {
  const d = doc("<div><table><tr><td></td></tr></table></div>");
  const target = d.querySelector("div") as unknown as HTMLElement;
  markFillPage(target, "fill_page · 8");
  assert.ok(target.classList.contains("vl-fill-page"));
  assert.equal(target.querySelector(".vl-page-format-badge")?.textContent, "fill_page · 8");
});

test("page-format: набор форматов", () => {
  assert.equal(PAGE_FORMATS.landscape, "A4 landscape");
  assert.equal(PAGE_FORMATS.a3, "A3 portrait");
});
