import assert from "node:assert/strict";
import test from "node:test";

import { parseHeadings } from "../src/render/headings";

test("headings: класс и ключ атрибута", () => {
  const [h] = parseHeadings('# Схема {.appendix subtitle="(справочное)"}\n');
  assert.equal(h.level, 1);
  assert.equal(h.text, "Схема");
  assert.deepEqual(h.classes, ["appendix"]);
  assert.equal(h.attrs.subtitle, "(справочное)");
});

test("headings: метка и id", () => {
  const [label] = parseHeadings("## Введение {#sec:intro}\n");
  assert.deepEqual(label.label, { kind: "sec", key: "intro" });
  assert.equal(label.id, null);
  assert.equal(label.text, "Введение");

  const [withId] = parseHeadings("# Заголовок {#intro .center}\n");
  assert.equal(withId.id, "intro");
  assert.deepEqual(withId.classes, ["center"]);
});

test("headings: код-фенс пропускается", () => {
  assert.equal(parseHeadings("```\n# не заголовок\n```\n").length, 0);
  assert.equal(parseHeadings("обычный текст\n").length, 0);
});
