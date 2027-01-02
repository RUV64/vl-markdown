import assert from "node:assert/strict";
import test from "node:test";

import profile from "../spec/shared/markdown-profile.json";
import { MARKDOWN_PROFILE, createVLMarkdown, listMdPlugins } from "../src/render/pipeline";

/**
 * Этап 3: профиль markdown-конвейера зафиксирован и совпадает со спекой.
 * Дрейф (добавили/убрали плагин или правило) виден в тесте.
 */

test("markdown profile: код совпадает со спекой", () => {
  assert.equal(MARKDOWN_PROFILE.engine, profile.engine);
  assert.equal(MARKDOWN_PROFILE.core, profile.core);
  assert.deepEqual(MARKDOWN_PROFILE.options, profile.options);
  assert.deepEqual([...MARKDOWN_PROFILE.enable], profile.enable);
});

test("markdown profile: реестр VL-плагинов и порядок совпадают", () => {
  assert.deepEqual(
    listMdPlugins().map((p) => p.id),
    profile.vlPlugins
  );
});

test("markdown profile: конвейер реально применяет заявленные правила", () => {
  const md = createVLMarkdown();
  assert.equal(md.options.html, profile.options.html);
  assert.equal(md.options.linkify, profile.options.linkify);
  // таблица и зачёркивание включены
  assert.match(md.render("| A | B |\n|--|--|\n| 1 | 2 |"), /<table>/);
  assert.match(md.render("~~x~~"), /<s>x<\/s>/);
  // `==` — собственный маркер VL
  assert.match(md.render("==hi=="), /<mark>hi<\/mark>/);
});
