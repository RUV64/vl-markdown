import assert from "node:assert/strict";
import test from "node:test";

import { outputModeState } from "../src/output-mode";

test("outputModeState: чтение → preview", () => {
  assert.deepEqual(outputModeState("reading"), { mode: "preview", source: false });
});

test("outputModeState: Live → source=true", () => {
  assert.deepEqual(outputModeState("live"), { mode: "source", source: true });
});

test("outputModeState: исходник → source=false", () => {
  assert.deepEqual(outputModeState("source"), { mode: "source", source: false });
});
