import assert from "node:assert/strict";
import test from "node:test";

import { getLocale, hasMessage, localizedKey, setLocale, t } from "../src/i18n/core";

test("t: английский по умолчанию, ключ — последний фолбэк", () => {
  setLocale("en");
  assert.equal(t("commands.insert"), "Insert VL construct");
  assert.equal(t("нет.такого.ключа"), "нет.такого.ключа");
});

test("t: русский словарь", () => {
  setLocale("ru");
  assert.equal(t("commands.insert"), "Вставить конструкцию VL");
  assert.equal(t("groups.directives"), "Директивы");
});

test("t: интерполяция {name}", () => {
  setLocale("en");
  assert.equal(t("нет {name}", { name: "x" }), "нет x");
  assert.equal(t("нет {name}"), "нет {name}");
});

test("hasMessage/localizedKey: русский источник берём из данных", () => {
  setLocale("ru");
  assert.equal(hasMessage("insert.bold"), false);
  assert.equal(localizedKey("insert.bold", "Полужирный"), "Полужирный");

  setLocale("en");
  assert.equal(hasMessage("insert.bold"), true);
  assert.equal(localizedKey("insert.bold", "Полужирный"), "Bold");
});

test("setLocale: неизвестная локаль откатывается на en", () => {
  setLocale("ru");
  setLocale("xx" as unknown as "ru");
  assert.equal(getLocale(), "en");
});
