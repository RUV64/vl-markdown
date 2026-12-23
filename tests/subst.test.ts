import assert from "node:assert/strict";
import test from "node:test";

import { parseDefines, resolveSubstitutions } from "../src/render/subst";

const CTX = {
  title: "Тестовая заметка",
  author: "Иван Тестов",
  version: "1.0",
  фио: "Иванов Сидор Петрович",
  fields: { code: "АБВГ.123456.789", organization: { name: "АО «Тест»" } },
  document: { type: "Тестовый документ" },
};

test("resolveSubstitutions: плоские ключи", () => {
  assert.equal(resolveSubstitutions("{{ title }} / {{ author }}", CTX), "Тестовая заметка / Иван Тестов");
});

test("resolveSubstitutions: вложенные и кириллица", () => {
  assert.equal(resolveSubstitutions("{{ fields.organization.name }}", CTX), "АО «Тест»");
  assert.equal(resolveSubstitutions("{{ fields.code }}", CTX), "АБВГ.123456.789");
  assert.equal(resolveSubstitutions("{{ФИО}}", CTX), "Иванов Сидор Петрович");
});

test("resolveSubstitutions: фильтры", () => {
  assert.equal(resolveSubstitutions("{{ title|upper }}", CTX), "ТЕСТОВАЯ ЗАМЕТКА");
  assert.equal(resolveSubstitutions("{{ title | lower }}", CTX), "тестовая заметка");
});

test("resolveSubstitutions: неизвестное и объект не трогаем", () => {
  assert.equal(resolveSubstitutions("{{ product|upper }}", CTX), "{{ product|upper }}");
  assert.equal(resolveSubstitutions("{{ fields }}", CTX), "{{ fields }}");
  assert.equal(resolveSubstitutions("{{ snippet(\"greeting\") }}", CTX), "{{ snippet(\"greeting\") }}");
});

test("resolveSubstitutions: фильтры text и escape", () => {
  const ctx = { md: "**Жирный** и `код`", html: "<b>x</b>" };
  assert.equal(resolveSubstitutions("{{ md|text }}", ctx), "Жирный и код");
  assert.equal(resolveSubstitutions("{{ html|escape }}", ctx), "&lt;b&gt;x&lt;/b&gt;");
});

test("resolveSubstitutions: сниппет через источник", () => {
  const snippet = (name: string) => (name === "greeting" ? "Привет!" : null);
  assert.equal(
    resolveSubstitutions('{{ snippet("greeting") }} / {{ snippet("missing") }}', {}, { snippet }),
    "Привет! / {{ snippet(\"missing\") }}"
  );
});

test("resolveSubstitutions: сниппет в «умных» кавычках (smart quotes Obsidian)", () => {
  const snippet = (name: string) => (name === "greeting" ? "Привет!" : null);
  assert.equal(resolveSubstitutions("{{ snippet(“greeting”) }}", {}, { snippet }), "Привет!");
  assert.equal(resolveSubstitutions("{{ snippet(«greeting») }}", {}, { snippet }), "Привет!");
});

test("parseDefines: key=value построчно, комментарии игнорируются", () => {
  assert.deepEqual(parseDefines("product=vaultline\n# note\nedition = pro\nbad line"), {
    product: "vaultline",
    edition: "pro",
  });
  assert.deepEqual(parseDefines(""), {});
});
