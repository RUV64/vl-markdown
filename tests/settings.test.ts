import assert from "node:assert/strict";
import test from "node:test";

import { DEFAULT_SETTINGS, SETTINGS } from "../src/settings-spec";

test("каждая настройка из SETTINGS есть в DEFAULT_SETTINGS", () => {
  for (const spec of SETTINGS) {
    assert.ok(spec.key in DEFAULT_SETTINGS, `нет ключа ${spec.key}`);
    const expected = spec.kind === "toggle" ? "boolean" : "string";
    assert.equal(typeof DEFAULT_SETTINGS[spec.key], expected, spec.key);
  }
});

test("ключи SETTINGS уникальны", () => {
  const keys = SETTINGS.map((spec) => spec.key);
  assert.equal(new Set(keys).size, keys.length);
});

test("у всех настроек есть метка и описание", () => {
  for (const spec of SETTINGS) {
    assert.ok(spec.label.length > 0, spec.key);
    assert.ok(spec.desc.length > 0, spec.key);
  }
});
