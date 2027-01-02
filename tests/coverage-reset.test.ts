import assert from "node:assert/strict";
import test from "node:test";

import { listLiveBlockPasses, resetLiveBlockPassRegistry } from "../src/render/registry";

test("registry: resetLiveBlockPassRegistry", () => {
  resetLiveBlockPassRegistry();
  assert.deepEqual(listLiveBlockPasses(), []);
});
