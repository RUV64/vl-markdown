import assert from "node:assert/strict";
import test from "node:test";

import { createVLMarkdown, renderFragment } from "../src/render/pipeline";
import { getDirectiveHandler, listRegisteredDirectives, registerDirective, resetDirectiveRegistry } from "../src/render/directive-registry";
import { listLiveBlockPasses, planLiveBlocks, registerLiveBlockPass, setLiveBlockPassOrder } from "../src/render/liveplan";
import { READING_PASS_ORDER, setReadingPassOrder } from "../src/render/reading-order";

test("pipeline: markdown-it plugins are registered and ordered", () => {
	const md = createVLMarkdown();
	const html = renderFragment(md, "==hi==\n\n| A | B |\n|--|--|\n| 1 | 2 |\n[Cap]");
	assert.match(html, /<mark>hi<\/mark>/);
	assert.match(html, /<caption>Cap<\/caption>/);
});

test("pipeline: extra plugin can be registered (self-declare)", () => {
	const md = createVLMarkdown({
		extraPlugins: [
			{
				id: "bang",
				order: 999,
				apply: (m) => {
					m.core.ruler.push("bang", (state) => {
						for (const t of state.tokens) {
							if (t.type === "inline" && t.content === "PING") t.content = "PONG";
						}
					});
				},
			},
		],
	});
	// inline token content replacement won't affect rendered text, but plugin must not break build
	const out = renderFragment(md, "PING");
	assert.ok(out.includes("PING"));
});

interface TestTarget extends HTMLElement {
	text?: string;
	out?: string;
	called?: string;
}

test("directive registry: register/dispatch by name (self-declare)", async () => {
	resetDirectiveRegistry();
	registerDirective(["note", "tip"], (_ctx, req: { name: string }, target) => {
		(target as TestTarget).text = req.name;
	});
	registerDirective("figure", () => {});
	assert.deepEqual(listRegisteredDirectives().sort(), ["figure", "note", "tip"]);
	const h = getDirectiveHandler("note");
	assert.ok(h);
	const fake = {} as TestTarget;
	await h!({} as never, { name: "note", arg: "", options: {}, body: "" } as never, fake);
	assert.equal(fake.text, "note");
});

test("directive registry: new directive added without switch edits", async () => {
	resetDirectiveRegistry();
	registerDirective("x-test-reg", (_ctx, req: { arg: string }, target) => {
		(target as TestTarget).out = `ok:${req.arg}`;
	});
	const h = getDirectiveHandler("x-test-reg");
	assert.ok(h);
	const fake = {} as TestTarget;
	await h!({} as never, { name: "x-test-reg", arg: "A", options: {}, body: "" } as never, fake);
	assert.equal(fake.out, "ok:A");
});

test("liveplan: block passes are registered with explicit order", () => {
	const ids = listLiveBlockPasses().map((p) => p.id);
	// key order: columns before fenced-div, fenced-div before tables
	assert.ok(ids.indexOf("columns") < ids.indexOf("fenced-div"));
	assert.ok(ids.indexOf("fenced-div") < ids.indexOf("tables"));
	assert.ok(ids.indexOf("tables") < ids.indexOf("def-list"));
});

test("liveplan: order is changeable", () => {
	const before = listLiveBlockPasses().map((p) => p.id);
	setLiveBlockPassOrder({ "def-list": 1, columns: 999 });
	const after = listLiveBlockPasses().map((p) => `${p.id}:${p.order}`);
	assert.ok(after.find((x) => x.startsWith("def-list:"))!.endsWith(":1"));
	assert.ok(after.find((x) => x.startsWith("columns:"))!.endsWith(":999"));
	// restore
	setLiveBlockPassOrder({ "def-list": 60, columns: 10 });
	const restored = listLiveBlockPasses().map((p) => p.id);
	assert.deepEqual(restored, before);
});

test("liveplan: planning uses registered passes", () => {
	const plans = planLiveBlocks("::: {.note}\nhi\n:::\n\n///\n", {
		enableColumns: true,
		enableMath: true,
		enableFencedDivs: true,
		enablePageBreak: true,
		enableDirectives: true,
		enableTables: true,
		enableDefLists: true,
		enableNumlist: true,
	});
	assert.deepEqual(plans.map((p) => p.kind), ["fenced-div", "page-break"]);
});

test("reading: pass order is explicit and changeable", () => {
	assert.equal(READING_PASS_ORDER["restore-code"], 10);
	assert.equal(READING_PASS_ORDER["table-inline"], 220);
	const prev = READING_PASS_ORDER["chips"];
	setReadingPassOrder({ chips: 999 });
	assert.equal(READING_PASS_ORDER["chips"], 999);
	setReadingPassOrder({ chips: prev });
});

test("reading-pass order can be changed (declarative)", () => {
  const before = { ...READING_PASS_ORDER };
  setReadingPassOrder({ "table-inline": 5 });
  assert.equal(READING_PASS_ORDER["table-inline"], 5);
  // restore
  for (const k of Object.keys(READING_PASS_ORDER)) delete READING_PASS_ORDER[k];
  Object.assign(READING_PASS_ORDER, before);
});

test("directive registry dispatches to self-registered handler", async () => {
  // регистрация одной конструкцией (без reset глобальных builtins)
  registerDirective("__demo_test__", (_ctx, req: { name: string }, target) => {
    (target as TestTarget).called = req.name;
  });
  const h = getDirectiveHandler("__demo_test__");
  assert.ok(h);
  const target = {} as TestTarget;
  await h!({} as never, { name: "__demo_test__" } as never, target);
  assert.equal(target.called, "__demo_test__");
});

test("directive registry supports multiple names (self-registration API)", () => {
  const handler = () => {};
  registerDirective(["__a__", "__b__"], handler);
  assert.equal(getDirectiveHandler("__a__"), handler);
  assert.equal(getDirectiveHandler("__b__"), handler);
});

test("live-pass: registration + order change (non-destructive)", () => {
  registerLiveBlockPass({ id: "__late__", order: 100000, collect: () => [] });
  const ids = listLiveBlockPasses().map((p) => p.id);
  assert.ok(ids.includes("__late__"));
  assert.equal(ids[ids.length - 1], "__late__");
  setLiveBlockPassOrder({ "__late__": -100000 });
  assert.equal(listLiveBlockPasses()[0].id, "__late__");
  // restore to end so it does not affect other tests
  setLiveBlockPassOrder({ "__late__": 100000 });
});
