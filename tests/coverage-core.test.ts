import assert from "node:assert/strict";
import test from "node:test";

import { clearLog, dumpLog, logSize, logStep } from "../src/debug";
import { defineConstruct, setBlockRendererRegistrar } from "../src/render/constructs/define";
import { getDirectiveHandler, listRegisteredDirectives, registerDirective, resetDirectiveRegistry } from "../src/render/directive-registry";
import { aliasDirectiveNames, aliasRoleNames, resolveDirectiveName, resolveRoleName } from "../src/render/aliases";
import { phaseOf, sortOrdered, type Ordered } from "../src/render/order";
import { READING_PASS_ORDER, setReadingPassOrder, syncReadingPassOrder } from "../src/render/reading-order";
import {
  clearReadingPasses,
  getReadingPass,
  getReadingPassOrder,
  listReadingPasses,
  listReadingPassSpecs,
  registerReadingPass,
  registerReadingPassSpec,
  clearReadingPassSpecs,
} from "../src/render/reading-pass-registry";
import { listMdPlugins, registerMdPlugin, resetMdPluginRegistry, setMdPluginOrder } from "../src/render/registry";
import {
  clearRoleSpecs,
  listRoleSpecs,
  registerRoleSpec,
  roleNamesByKind,
  allRoleNames,
  setRoleSpecOrder,
} from "../src/render/role-registry";

/* ───────────────────────────── debug ───────────────────────────── */

test("debug: лог, фильтр, размер, очистка", () => {
  clearLog();
  assert.equal(dumpLog(), "  (пусто)");
  logStep("a", "1");
  logStep("b", "2");
  assert.equal(logSize(), 2);
  assert.match(dumpLog(), /a: 1/);
  assert.equal(dumpLog((e) => e.step === "b"), "  b: 2");
  clearLog();
  assert.equal(logSize(), 0);
});

test("debug: кольцевой буфер ограничен", () => {
  clearLog();
  for (let i = 0; i < 450; i++) logStep("s", String(i));
  assert.equal(logSize(), 400);
  clearLog();
});

/* ───────────────────────────── order ───────────────────────────── */

const item = (id: string, order: number, extra: Partial<Ordered> = {}): Ordered => ({ id, order, ...extra });

test("order: phaseOf по умолчанию block", () => {
  assert.equal(phaseOf(item("x", 1)), phaseOf({ id: "y", order: 1, phase: "block" }));
  assert.ok(phaseOf({ id: "x", order: 1, phase: "normalize" }) < phaseOf({ id: "y", order: 1, phase: "post" }));
});

test("order: база phase → order → id", () => {
  const out = sortOrdered([
    item("b", 1),
    item("a", 1),
    item("c", 0, { phase: "normalize" }),
  ]);
  assert.deepEqual(out.map((x) => x.id), ["c", "a", "b"]);
});

test("order: after переставляет приоритеты", () => {
  const out = sortOrdered([
    item("late", 10),
    item("dep", 20, { after: ["late"] }),
  ]);
  assert.deepEqual(out.map((x) => x.id), ["late", "dep"]);
});

test("order: неизвестная/собственная зависимость игнорируется", () => {
  const out = sortOrdered([item("a", 1, { after: ["nope", "a"] }), item("b", 2)]);
  assert.deepEqual(out.map((x) => x.id), ["a", "b"]);
});

test("order: цикл не ломает сортировку", () => {
  const out = sortOrdered([
    item("a", 1, { after: ["b"] }),
    item("b", 2, { after: ["a"] }),
  ]);
  assert.deepEqual(out.map((x) => x.id).sort(), ["a", "b"]);
});

test("order: пустой список", () => {
  assert.deepEqual(sortOrdered([]), []);
});

/* ───────────────────────────── registry (md + live) ───────────────────────────── */

test("registry: md-плагины — регистрация, порядок, сброс", () => {
  resetMdPluginRegistry();
  registerMdPlugin({ id: "b", order: 20, apply: () => {} });
  registerMdPlugin({ id: "a", order: 10, apply: () => {} });
  assert.deepEqual(listMdPlugins().map((p) => p.id), ["a", "b"]);
  setMdPluginOrder({ b: 5 });
  assert.deepEqual(listMdPlugins().map((p) => p.id), ["b", "a"]);
  resetMdPluginRegistry();
  assert.deepEqual(listMdPlugins(), []);
});

/* ───────────────────────────── reading pass registry ───────────────────────────── */

test("reading-pass-registry: get/order/specs/clear", () => {
  clearReadingPasses();
  registerReadingPass({ id: "p", order: 10, run: () => {} });
  assert.ok(getReadingPass("p"));
  assert.equal(getReadingPass("nope"), undefined);
  assert.deepEqual(getReadingPassOrder(), { p: 10 });
  assert.deepEqual(listReadingPassSpecs().map((s) => s.id), ["p"]);

  // регистрация spec поверх существующего обновляет поля
  registerReadingPassSpec({ id: "p", order: 99, phase: "post", after: ["x"] });
  const spec = listReadingPassSpecs().find((s) => s.id === "p");
  assert.equal(spec?.order, 99);
  assert.equal(spec?.phase, "post");

  // новый spec создаёт пассивный проход
  registerReadingPassSpec({ id: "q", order: 1 });
  assert.ok(getReadingPass("q"));
  clearReadingPassSpecs();
  assert.deepEqual(listReadingPasses(), []);
});

test("reading-order: set + sync из реестра", () => {
  clearReadingPasses();
  registerReadingPass({ id: "roles", order: 140, run: () => {} });
  setReadingPassOrder({ roles: 999 });
  assert.equal(READING_PASS_ORDER.roles, 999);
  syncReadingPassOrder();
  assert.equal(READING_PASS_ORDER.roles, 999);
});

/* ───────────────────────────── role registry ───────────────────────────── */

test("role-registry: регистрация/виды/порядок/сброс", () => {
  clearRoleSpecs();
  registerRoleSpec({ id: "b", kind: "cite", names: ["cite", "cite:p"], order: 20 });
  registerRoleSpec({ id: "a", kind: "ref", names: ["ref"], order: 10 });
  assert.deepEqual(listRoleSpecs().map((s) => s.id), ["a", "b"]);
  assert.deepEqual(roleNamesByKind("cite"), ["cite", "cite:p"]);
  assert.deepEqual(roleNamesByKind("simple"), []);
  assert.deepEqual(allRoleNames(), ["cite:p", "cite", "ref"]);
  setRoleSpecOrder({ a: 99 });
  assert.equal(listRoleSpecs().find((s) => s.id === "a")?.order, 99);
  clearRoleSpecs();
  assert.deepEqual(listRoleSpecs(), []);
});

/* ───────────────────────────── directive registry + aliases ───────────────────────────── */

test("directive-registry: list/reset/alias-резолв", () => {
  resetDirectiveRegistry();
  registerDirective("figure", () => {});
  registerDirective(["table", "list-table"], () => {});
  assert.deepEqual(listRegisteredDirectives(), ["figure", "list-table", "table"]);
  assert.ok(getDirectiveHandler("figure"));
  assert.ok(getDirectiveHandler("рисунок")); // алиас
  resetDirectiveRegistry();
  assert.deepEqual(listRegisteredDirectives(), []);
});

test("aliases: списки алиасов", () => {
  assert.ok(aliasDirectiveNames().includes("рисунок"));
  assert.ok(aliasRoleNames().includes("ссылка"));
  assert.equal(resolveDirectiveName("Примечание"), "note");
  assert.equal(resolveRoleName("ссылка"), "ref");
  assert.equal(resolveDirectiveName("unknown"), "unknown");
  assert.equal(resolveRoleName("unknown"), "unknown");
});

/* ───────────────────────────── defineConstruct (все ветки) ───────────────────────────── */

test("defineConstruct: mdPlugin/livePass/liveRender/reading/directives/roles", () => {
  resetMdPluginRegistry();
  resetDirectiveRegistry();
  clearRoleSpecs();
  clearReadingPasses();

  const rendered: string[] = [];
  setBlockRendererRegistrar((kind, _render) => rendered.push(kind));

  defineConstruct({
    id: "__all__",
    order: 42,
    phase: "inline",
    after: ["x"],
    mdPlugin: { apply: () => {} },
    livePass: { enabled: () => false, collect: () => [] },
    liveRender: { kind: "math", render: () => ({}) as never },
    reading: { run: () => {}, enabled: () => false },
    directives: { names: "demo", handler: () => {} },
    roles: { id: "r", kind: "simple", names: ["r"], order: 1 },
  });

  assert.ok(listMdPlugins().some((p) => p.id === "__all__"));
  assert.deepEqual(rendered, ["math"]);
  assert.ok(getReadingPass("__all__"));
  assert.ok(getDirectiveHandler("demo"));
  assert.ok(listRoleSpecs().some((s) => s.id === "r"));
});

test("defineConstruct: без liveRender и без директив", () => {
  setBlockRendererRegistrar(() => {
    throw new Error("не должен вызываться");
  });
  defineConstruct({ id: "__min__", order: 1, livePass: { collect: () => [] } });
  assert.ok(listReadingPasses().every((p) => p.id !== "__min__"));
});
