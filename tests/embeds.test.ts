import assert from "node:assert/strict";
import test from "node:test";

import {
  findBlockByRef,
  findSectionByLabel,
  looksUnresolved,
  parseBlockEmbedTarget,
} from "../src/render/embeds";

test("parseBlockEmbedTarget: Заметка#^id", () => {
  assert.deepEqual(parseBlockEmbedTarget("вложенная#^блок-вложения"), {
    note: "вложенная",
    id: "блок-вложения",
  });
  assert.deepEqual(parseBlockEmbedTarget("части/вложенная#^embed-block"), {
    note: "части/вложенная",
    id: "embed-block",
  });
  assert.equal(parseBlockEmbedTarget("вложенная"), null);
  assert.equal(parseBlockEmbedTarget("вложенная#раздел"), null);
  assert.equal(parseBlockEmbedTarget("вложенная#^"), null);
  assert.equal(parseBlockEmbedTarget(""), null);
});

test("findBlockByRef: абзац с меткой (кириллица и латиница), метка убрана", () => {
  const text = ["# Заголовок", "", "Текст блока-вложения. ^блок-вложения", "", "Дальше."].join("\n");
  assert.equal(findBlockByRef(text, "блок-вложения"), "Текст блока-вложения.");
  assert.equal(findBlockByRef(text, "нет-такого"), null);

  const multi = ["Первая строка", "вторая строка ^b1", "", "другое"].join("\n");
  assert.equal(findBlockByRef(multi, "b1"), "Первая строка\nвторая строка");
});

test("findBlockByRef: метка не внутри слова", () => {
  assert.equal(findBlockByRef("строка ^ab", "b"), null);
  assert.equal(findBlockByRef("строка ^ab", "ab"), "строка");
});

test("looksUnresolved: класс и текст ошибки", () => {
  const withClass = { classList: { contains: (c: string) => c === "is-unresolved" }, textContent: "" };
  const withText = {
    classList: { contains: () => false },
    textContent: 'Не удалось найти "^блок-вложения" в вложенная',
  };
  const resolved = { classList: { contains: () => false }, textContent: "Содержимое" };
  assert.equal(looksUnresolved(withClass), true);
  assert.equal(looksUnresolved(withText), true);
  assert.equal(looksUnresolved(resolved), false);
});

test("findSectionByLabel: (label)= и {#sec:label}, до следующего заголовка", () => {
  const text = [
    "# Верх",
    "",
    "(intro)=",
    "## Введение",
    "Абзац введения.",
    "### Подраздел",
    "Вложенный.",
    "",
    "## Следующий",
    "Не входит.",
  ].join("\n");
  assert.equal(
    findSectionByLabel(text, "intro"),
    ["## Введение", "Абзац введения.", "### Подраздел", "Вложенный."].join("\n")
  );

  const text2 = ["## Обзор {#sec:overview}", "Текст обзора.", "## Другой", "x"].join("\n");
  assert.equal(
    findSectionByLabel(text2, "sec:overview"),
    ["## Обзор {#sec:overview}", "Текст обзора."].join("\n")
  );
  assert.equal(findSectionByLabel(text2, "нет"), null);
});
