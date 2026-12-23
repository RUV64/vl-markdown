import assert from "node:assert/strict";
import test from "node:test";

import { roleMatches, xrefMatches } from "../src/render/live-inline";

test("xrefMatches: не трогает wikilink [[#…]]", () => {
  assert.equal(xrefMatches("[[#Метки и ссылки-подписи]]").length, 0);
  assert.equal(xrefMatches("см. [[#Метки и ссылки-подписи]] тут").length, 0);
});

test("xrefMatches: рендерит [#kind:label], пробелы вокруг метки допускаются", () => {
  const m = xrefMatches("[#fig: logo] и [#tbl:params]");
  assert.equal(m.length, 2);
  assert.equal(m[0][1].replace(/\s+/g, ""), "fig:logo");
  assert.equal(m[1][1], "tbl:params");
});

test("xrefMatches: не трогает ссылку внутри инлайн-кода", () => {
  assert.equal(xrefMatches("`[#fig:x]`").length, 0);
});

test("roleMatches: рендерит {ref}`fig:logo` — свои бэктики не считаются кодом", () => {
  const m = roleMatches("- {ref}`fig:logo`");
  assert.equal(m.length, 1);
  assert.equal(m[0][1], "ref");
  assert.equal(m[0][2], "fig:logo");
});

test("roleMatches: не трогает роль внутри инлайн-кода", () => {
  // `{` сразу после бэктика — пример в коде.
  assert.equal(roleMatches("`{ref}`fig:logo`").length, 0);
  // `{` уже внутри код-спана, начавшегося раньше.
  assert.equal(roleMatches("`a {ref}`fig`").length, 0);
});
