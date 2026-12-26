import assert from "node:assert/strict";
import test from "node:test";

import {
  activeWrapIds,
  applyInsertable,
  CONSTRUCTS,
  filterByCategory,
  filterInsertables,
  isWrapped,
  previewText,
  slugify,
} from "../src/author/catalog";

test("каталог: уникальные id", () => {
  const ids = CONSTRUCTS.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("каталог: есть ключевые категории", () => {
  const categories = new Set(CONSTRUCTS.map((item) => item.category));
  for (const name of ["Инлайн", "Блоки", "Директивы", "Роли", "Метки", "Подстановки", "Frontmatter"]) {
    assert.ok(categories.has(name), name);
  }
});

test("applyInsertable: обёртка и шаблон", () => {
  const bold = CONSTRUCTS.find((item) => item.id === "bold")!;
  assert.deepEqual(applyInsertable(bold, "текст"), { text: "**текст**", cursorOffset: 2 });

  const fence = CONSTRUCTS.find((item) => item.id === "code-fence")!;
  const { text, cursorOffset } = applyInsertable(fence, "");
  assert.equal(text, "\n```\n\n```\n");
  assert.equal(text.slice(0, cursorOffset), "\n```\n");
});

test("slugify: кириллица → ASCII", () => {
  assert.equal(slugify("Директивы"), "direktivy");
  assert.equal(slugify("symbol:line-break"), "symbol-line-break");
});

test("previewText", () => {
  const bold = CONSTRUCTS.find((item) => item.id === "bold")!;
  assert.equal(previewText(bold, "текст"), "**текст**");
});

test("filterInsertables и filterByCategory", () => {
  assert.ok(filterInsertables("жирн").some((item) => item.id === "bold"));
  const roles = filterByCategory(CONSTRUCTS, "Роли");
  assert.ok(roles.length > 0 && roles.every((item) => item.category === "Роли"));
  assert.equal(filterByCategory(CONSTRUCTS, "").length, CONSTRUCTS.length);
});

test("activeWrapIds: **…** без ложного *…*", () => {
  const text = "**текст**";
  const ids = activeWrapIds(CONSTRUCTS, text, 2, 7);
  assert.ok(ids.includes("bold"));
  assert.ok(!ids.includes("italic"));
  assert.equal(isWrapped(text, 2, 7, "**", "**"), true);
});
