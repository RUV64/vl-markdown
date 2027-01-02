import assert from "node:assert/strict";
import test from "node:test";

import { parseFootnotes } from "../src/render/footnotes";

test("footnotes: инлайн", () => {
  const fn = parseFootnotes("текст^[Сноска.]\n");
  assert.equal(fn.length, 1);
  assert.equal(fn[0].inline, true);
  assert.equal(fn[0].label, null);
  assert.equal(fn[0].text, "Сноска.");
});

test("footnotes: определение и ссылка", () => {
  const fn = parseFootnotes("Текст[^stand].\n\n[^stand]: Текст сноски.\n");
  const defs = fn.filter((f) => f.label === "stand" && f.text === "Текст сноски.");
  assert.equal(defs.length, 1);
  assert.equal(defs[0].inline, false);
  assert.ok(fn.some((f) => f.label === "stand" && f.inline === false));
});

test("footnotes: групповая форма", () => {
  const fn = parseFootnotes("слово[группа]^[сноска]\n");
  assert.equal(fn[0].group, "группа");
  assert.equal(fn[0].text, "сноска");
  assert.equal(fn[0].inline, true);
});

test("footnotes: код-фенс пропускается", () => {
  assert.equal(parseFootnotes("```\n^[не сноска]\n```\n").length, 0);
});
