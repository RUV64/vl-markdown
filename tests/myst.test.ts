import assert from "node:assert/strict";
import test from "node:test";

import {
  admonitionTitle,
  admonitionType,
  collectIndexTerms,
  directiveConstruct,
  evalCondition,
  glossaryEntries,
  listTableToMarkdown,
  parseDirectiveFences,
  parseDirectiveOptions,
  parseSnippets,
  quoteMarkdown,
  resolveConditional,
} from "../src/render/myst";

test("parseDirectiveOptions: опции и тело", () => {
  const { options, body } = parseDirectiveOptions(":name: fig-1\n:alt: Схема\n\nТело");
  assert.deepEqual(options, { name: "fig-1", alt: "Схема" });
  assert.equal(body, "Тело");
});

test("admonitionType / admonitionTitle", () => {
  assert.equal(admonitionType("seealso", {}), "info");
  assert.equal(admonitionType("warning", {}), "warning");
  assert.equal(admonitionType("admonition", { class: "tip extra" }), "tip");
  assert.equal(admonitionType("admonition", {}), "note");
  assert.equal(admonitionTitle("note", "Заголовок"), "Заголовок");
  assert.equal(admonitionTitle("versionadded", "1.0"), "Добавлено в 1.0");
});

test("quoteMarkdown: цитата для callout", () => {
  assert.equal(quoteMarkdown("a\n\nb"), "> a\n>\n> b");
});

test("listTableToMarkdown: GFM-таблица с шапкой", () => {
  const md = listTableToMarkdown("* - Ключ\n  - Значение\n* - `-of`\n  - pdf", 1);
  assert.equal(md, ["| Ключ | Значение |", "| --- | --- |", "| `-of` | pdf |"].join("\n"));
});

test("listTableToMarkdown: без шапки — пустая шапка + разделитель", () => {
  const md = listTableToMarkdown("* - A\n  - B", 0);
  assert.equal(md, ["|   |   |", "| --- | --- |", "| A | B |"].join("\n"));
});

test("glossaryEntries: термин + определения", () => {
  const entries = glossaryEntries("VaultLine\n  Генератор.\n\nVL Markdown\n  Диалект.");
  assert.equal(entries.length, 2);
  assert.equal(entries[0].term, "VaultLine");
  assert.deepEqual(entries[0].defs, ["Генератор."]);
  assert.deepEqual(entries[1].defs, ["Диалект."]);
});

test("parseDirectiveFences: имя, аргумент, опции, тело", () => {
  const src = [
    "до",
    "```{figure} assets/pixel.png",
    ":alt: Схема",
    ":name: fig-1",
    "",
    "Подпись.",
    "```",
    "после",
  ].join("\n");
  const fences = parseDirectiveFences(src);
  assert.equal(fences.length, 1);
  assert.equal(fences[0].startLine, 1);
  assert.equal(fences[0].endLine, 6);
  assert.equal(fences[0].name, "figure");
  assert.equal(fences[0].arg, "assets/pixel.png");
  assert.equal(fences[0].options.alt, "Схема");
  assert.equal(fences[0].body, "Подпись.");
});

test("parseDirectiveFences: обычный код и математика не трогаются", () => {
  assert.deepEqual(parseDirectiveFences("```python\nx=1\n```"), []);
  assert.deepEqual(parseDirectiveFences("```math\nx\n```"), []);
});

test("evalCondition: сравнения, логика, литералы", () => {
  const env = { edition: "pro", platform: "linux", count: 3, flag: true };
  assert.equal(evalCondition('edition == "pro"', env), true);
  assert.equal(evalCondition("edition == 'pro'", env), true);
  assert.equal(evalCondition('edition == "public"', env), false);
  assert.equal(evalCondition("count > 2", env), true);
  assert.equal(evalCondition("count >= 3 and platform == 'linux'", env), true);
  assert.equal(evalCondition("count < 2 or flag", env), true);
  assert.equal(evalCondition("not flag", env), false);
  assert.equal(evalCondition("true", env), true);
  assert.equal(evalCondition("false", env), false);
  assert.equal(evalCondition("(count + 0) > 1", env), true);
});

test("evalCondition: неизвестные имена — ложно", () => {
  assert.equal(evalCondition('missing == "pro"', {}), false);
  assert.equal(evalCondition("missing", {}), false);
  assert.equal(evalCondition("not missing", {}), true);
});

test("resolveConditional: {only}/{if} как в VaultLine", () => {
  assert.equal(resolveConditional("only", "linux", {}, {}), false);
  assert.equal(resolveConditional("only", "linux", {}, { platform: "linux" }), true);
  assert.equal(resolveConditional("only", "linux", {}, { linux: true }), true);
  assert.equal(resolveConditional("if", 'edition == "pro"', {}, {}), false);
  assert.equal(resolveConditional("if", 'edition == "pro"', {}, { edition: "pro" }), true);
  assert.equal(resolveConditional("if", "", { expr: "flag" }, { flag: true }), true);
});

test("collectIndexTerms: термин + отображаемый текст, без повторов", () => {
  const terms = collectIndexTerms("{index}`VaultLine`, {index}`структура <данных>`, {index}`VaultLine`");
  assert.equal(terms.length, 2);
  assert.deepEqual(terms[0], { term: "VaultLine", display: "VaultLine" });
  assert.deepEqual(terms[1], { term: "данных", display: "структура" });
});

test("parseSnippets: тела сниппетов vaultline", () => {
  const text = "<!-- vaultline:snippet greeting -->Привет!<!-- /vaultline:snippet -->";
  assert.equal(parseSnippets(text).get("greeting"), "Привет!");
  assert.equal(parseSnippets("нет тут").size, 0);
});

test("parseSnippets: маркер в код-блоке — пример, а не определение", () => {
  const only = "```markdown\n<!-- vaultline:snippet greeting -->…<!-- /vaultline:snippet -->\n```";
  assert.equal(parseSnippets(only).size, 0);

  const withReal = [
    "```markdown",
    "<!-- vaultline:snippet greeting -->…<!-- /vaultline:snippet -->",
    "```",
    "",
    "<!-- vaultline:snippet greeting -->",
    "Привет!",
    "<!-- /vaultline:snippet -->",
  ].join("\n");
  assert.equal(parseSnippets(withReal).get("greeting"), "Привет!");
});

test("directiveConstruct", () => {
  assert.equal(directiveConstruct("figure", ""), "{figure}");
  assert.equal(directiveConstruct("include", "  _shared/intro.md "), "{include} _shared/intro.md");
});
