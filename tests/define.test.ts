import assert from "node:assert/strict";
import test from "node:test";

import { defineConstruct } from "../src/render/constructs/define";
import { listLiveBlockPasses } from "../src/render/registry";
import { listReadingPasses } from "../src/render/reading-pass-registry";

/**
 * defineConstruct: одна декларация регистрирует конструкцию во всех реестрах.
 * (Виджет Live Preview регистрируется хуком, если livepreview загружен.)
 */
test("defineConstruct: live + reading в одном объявлении", () => {
  defineConstruct({
    id: "__test_construct__",
    order: 100000,
    livePass: { enabled: () => false, collect: () => [] },
    reading: { enabled: () => false, run: () => {} },
  });
  assert.ok(listLiveBlockPasses().some((p) => p.id === "__test_construct__"));
  assert.ok(listReadingPasses().some((p) => p.id === "__test_construct__"));
});
