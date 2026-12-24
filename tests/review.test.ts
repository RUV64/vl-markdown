import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { findReviewRanges, reviewColor, reviewInfo, reviewText } from "../src/render/review";

function el(html: string): Element {
  const { document } = parseHTML(`<html><body>${html}</body></html>`);
  return document.querySelector("span")!;
}

test("reviewInfo читает атрибуты примечания", () => {
  const info = reviewInfo(
    el(
      '<span class="vl-review" data-author="Аня" data-note="проверь" data-to="Борис" data-color="#000" data-mode="margin">x</span>'
    )
  );
  assert.equal(info.author, "Аня");
  assert.equal(info.note, "проверь");
  assert.equal(info.to, "Борис");
  assert.equal(info.color, "#000");
  assert.equal(info.margin, true);
});

test("reviewInfo: пустые значения по умолчанию", () => {
  const info = reviewInfo(el('<span class="vl-review">x</span>'));
  assert.equal(info.author, "");
  assert.equal(info.color, "");
  assert.equal(info.margin, false);
});

test("reviewColor: явный цвет → иначе из имени", () => {
  const base = { author: "Аня", note: "", to: "", color: "", margin: false };
  assert.equal(reviewColor({ ...base, color: "#000" }), "#000");
  assert.match(reviewColor(base), /^hsl\(\d+ 65% 45%\)$/);
});

test("reviewText: «автор → кому: примечание»", () => {
  assert.equal(
    reviewText({ author: "Аня", note: "проверь", to: "Борис", color: "", margin: false }),
    "Аня → Борис: проверь"
  );
  assert.equal(
    reviewText({ author: "Аня", note: "", to: "", color: "", margin: false }),
    "Аня"
  );
});

test("findReviewRanges: границы тегов и данные", () => {
  const text = 'до <span class="vl-review" data-author="Аня" data-note="проверь">термин</span> после';
  const ranges = findReviewRanges(text);
  assert.equal(ranges.length, 1);
  const range = ranges[0];
  assert.equal(text.slice(range.innerStart, range.innerEnd), "термин");
  assert.equal(text.slice(range.start, range.innerStart).startsWith("<span"), true);
  assert.equal(text.slice(range.innerEnd, range.end), "</span>");
  assert.equal(range.info.author, "Аня");
  assert.equal(range.info.note, "проверь");
});

test("findReviewRanges: обычный span не считается примечанием", () => {
  assert.equal(findReviewRanges('<span class="other">x</span>').length, 0);
});
