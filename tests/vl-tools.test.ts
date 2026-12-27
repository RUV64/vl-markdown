import assert from "node:assert/strict";
import test from "node:test";
import type { Editor } from "obsidian";

import { CONSTRUCTS, type Insertable } from "../src/author/catalog";
import { setLocale } from "../src/i18n/core";
import { buildVlProvider, groupForCategory, VL_CONTRACT_VERSION, VL_PROVIDER_ID, type VlProviderHost } from "../src/vl-tools";

/** Хост-заглушка: пишет вызовы в `calls`. */
function makeHost(smartAvailable = false): VlProviderHost & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    insert: (_editor, item: Insertable) => calls.push(`insert:${item.id}`),
    openPalette: (_editor, category) => calls.push(category ? `palette:${category}` : "palette"),
    gridWizard: () => calls.push("grid-wizard"),
    frontmatterWizard: () => calls.push("frontmatter-wizard"),
    stripMarkup: () => calls.push("strip"),
    smartActionAvailable: () => smartAvailable,
    smartAction: () => calls.push("smart"),
    setMode: (mode) => calls.push(`mode:${mode}`),
  };
}

const editor = {} as Editor;
const needed = new Set([
  "insert",
  "directives",
  "roles",
  "labels",
  "substitutions",
  "containers",
  "view",
]);

test("buildVlProvider: id/версия контракта и группы", () => {
  setLocale("en");
  const provider = buildVlProvider(makeHost());
  assert.equal(provider.pluginId, VL_PROVIDER_ID);
  assert.equal(provider.version, VL_CONTRACT_VERSION);
  assert.equal(provider.handlers.length > 0, true);
  for (const id of needed) {
    assert.ok(provider.groups.some((group) => group.id === id), id);
  }
});

test("buildVlProvider: обработчик на каждый элемент каталога, id уникальны", () => {
  setLocale("en");
  const provider = buildVlProvider(makeHost());
  const ids = provider.handlers.map((handler) => handler.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const item of CONSTRUCTS) {
    assert.ok(ids.includes(`vl-insert-${item.id}`), item.id);
  }
  for (const id of [
    "vl-insert",
    "vl-grid-wizard",
    "vl-frontmatter-wizard",
    "vl-strip-markup",
    "vl-smart-action",
    "vl-mode-reading",
    "vl-mode-live",
    "vl-mode-source",
  ]) {
    assert.ok(ids.includes(id), id);
  }
  // Каждый обработчик ссылается на существующую группу.
  const groupIds = new Set(provider.groups.map((group) => group.id));
  for (const handler of provider.handlers) {
    assert.ok(groupIds.has(handler.group), handler.id);
  }
});

test("groupForCategory: директивы отдельно, инлайн/блоки → вставка", () => {
  assert.equal(groupForCategory("Директивы"), "directives");
  assert.equal(groupForCategory("Роли"), "roles");
  assert.equal(groupForCategory("Контейнеры"), "containers");
  assert.equal(groupForCategory("Инлайн"), "insert");
  assert.equal(groupForCategory("Блоки"), "insert");
  assert.equal(groupForCategory("Frontmatter"), "insert");
});

test("buildVlProvider: локализация (en/ru, русское название — из данных)", () => {
  setLocale("en");
  const en = buildVlProvider(makeHost());
  const boldEn = en.handlers.find((handler) => handler.id === "vl-insert-bold")!;
  assert.equal(boldEn.title, "Bold");
  assert.equal(boldEn.titleKey, "insert.bold");
  assert.equal(en.groups.find((group) => group.id === "insert")!.title, "Insert"); 

  setLocale("ru");
  const ru = buildVlProvider(makeHost());
  const boldRu = ru.handlers.find((handler) => handler.id === "vl-insert-bold")!;
  assert.equal(boldRu.title, "Полужирный");
  assert.equal(ru.groups.find((group) => group.id === "insert")!.title, "Вставка");
});

test("buildVlProvider: run вызывает методы хоста", () => {
  setLocale("en");
  const host = makeHost();
  const provider = buildVlProvider(host);

  provider.handlers.find((handler) => handler.id === "vl-insert-bold")!.run({ editor, selection: "" });
  provider.handlers.find((handler) => handler.id === "vl-insert")!.run({ editor, selection: "" });
  provider.handlers.find((handler) => handler.id === "vl-mode-live")!.run({ editor, selection: "" });
  assert.deepEqual(host.calls, ["insert:bold", "palette", "mode:live"]);
});

test("buildVlProvider: available — редактор и наличие VL-действий", () => {
  setLocale("en");
  const noSmart = buildVlProvider(makeHost(false));
  const withSmart = buildVlProvider(makeHost(true));

  const bold = noSmart.handlers.find((handler) => handler.id === "vl-insert-bold")!;
  assert.equal(bold.available!({ editor: null, selection: "" }), false);
  assert.equal(bold.available!({ editor, selection: "" }), true);

  const smartOff = noSmart.handlers.find((handler) => handler.id === "vl-smart-action")!;
  assert.equal(smartOff.available!({ editor, selection: "x" }), false);

  const smartOn = withSmart.handlers.find((handler) => handler.id === "vl-smart-action")!;
  assert.equal(smartOn.available!({ editor, selection: "x" }), true);

  const mode = noSmart.handlers.find((handler) => handler.id === "vl-mode-reading")!;
  assert.equal(mode.available?.({ editor, selection: "" }), undefined);
});

test("buildVlProvider: у обработчиков каталога есть иконка", () => {
  setLocale("en");
  const provider = buildVlProvider(makeHost());
  for (const handler of provider.handlers) {
    assert.equal(typeof handler.icon, "string");
    assert.ok(handler.icon && handler.icon.length > 0, handler.id);
  }
});
