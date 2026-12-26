import assert from "node:assert/strict";
import test from "node:test";

import { stripVlMarkup } from "../src/author/strip";

test("stripVlMarkup: метки, блок-ссылки и роли", () => {
  assert.equal(stripVlMarkup("Заголовок {#sec:a .unnumbered}").trim(), "Заголовок");
  assert.equal(stripVlMarkup("текст ^blk-id"), "текст");
  assert.equal(stripVlMarkup("{#fig:logo}"), "");
  assert.equal(stripVlMarkup("{ref}`fig:logo` тут"), "fig:logo тут");
  assert.equal(stripVlMarkup("(sec:a)="), "");
});
