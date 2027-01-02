import assert from "node:assert/strict";
import test from "node:test";
import { parseHTML } from "linkedom";

import { createApi } from "../src/api";
import { CONSTRUCTS, allConstructs, filterEnabledCategories } from "../src/author/catalog";
import { nativeName } from "../src/i18n/core";
import { getVlApi, publishProvider, unpublishProvider } from "../src/vl-tools";
import { buildIndexListFromTerms, indexTermNode } from "../src/render/index-term";
import { buildRoleHandlers } from "../src/render/role-handlers";
import { registeredRoleNames } from "../src/render/roles";
import { resolveSubstitutions } from "../src/render/subst";
import {
  countTableGroups,
  findTableBlocks,
  headerCells,
  normalizeRowText,
  renderMmdTable,
} from "../src/render/mmd-table";
import { planLiveBlocks } from "../src/render/liveplan";
import { parseNumlist } from "../src/render/numlist";
import { applyNumlistToSection } from "../src/render/numlist-dom";
import { createVLMarkdown } from "../src/render/pipeline";
import { applyFencesToSection, fragmentNodes, parseFenceBlocks as parseFenceBlocksTest, renderFenceNode, type FenceBlock, type FenceNode } from "../src/render/fences";
import {
  applyDataUriImages,
  applyImageAttributes,
  applyImageCaptions,
  parseImageAttributes,
  resolveDataUriInline,
} from "../src/render/images";
import {
  admonitionTitle,
  admonitionType,
  evalCondition,
  glossaryEntries,
  listTableToMarkdown,
  lookupVar,
  quoteMarkdown,
  truthy,
} from "../src/render/myst";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

/* ───────────────────────────── api / catalog / i18n ───────────────────────────── */

test("api: collectLabels и toIR", () => {
  const api = createApi("test");
  const text = "## A {#sec:a}\n";
  assert.ok(api.collectLabels(text).has("sec:a"));
  assert.equal(api.toIR(text).labels[0]?.id, "sec:a");
});

test("catalog: allConstructs и filterEnabledCategories", () => {
  assert.ok(allConstructs().length > 0);
  assert.equal(allConstructs(), CONSTRUCTS);
  const items = [{ category: "block" }, { category: "inline" }];
  assert.equal(filterEnabledCategories(items, []).length, 2);
  assert.deepEqual(filterEnabledCategories(items, ["block"]), [{ category: "block" }]);
});

test("i18n: nativeName", () => {
  assert.equal(nativeName("ru"), "Русский");
  assert.equal(nativeName("en"), "English");
});

test("vl-tools: api/publish/unpublish", () => {
  const calls: string[] = [];
  const api = {
    registerHandlers: () => calls.push("reg"),
    unregisterHandlers: (id: string) => calls.push(`un:${id}`),
  };
  const app = { plugins: { plugins: { "vl-tools": { api } } } } as never;
  assert.ok(getVlApi(app));
  assert.equal(publishProvider(app, { id: "x" } as never), true);
  unpublishProvider(app);
  assert.deepEqual(calls, ["reg", "un:vl-markdown"]);

  const emptyApp = { plugins: { plugins: {} } } as never;
  assert.equal(getVlApi(emptyApp), null);
  assert.equal(publishProvider(emptyApp, { id: "x" } as never), false);
});

/* ───────────────────────────── index / roles ───────────────────────────── */

test("index-term: buildIndexListFromTerms", () => {
  const d = doc("");
  assert.equal(buildIndexListFromTerms(d, []), null);
  const list = buildIndexListFromTerms(d, [
    { term: "Б", display: "Б" },
    { term: "А", display: "А" },
  ]);
  assert.equal(list?.querySelectorAll("li").length, 2);
  assert.equal(list?.querySelector("a")?.getAttribute("href"), "#vlidx-а");
  assert.ok(indexTermNode("Термин", d));
});

test("roles: registeredRoleNames (все ветки)", () => {
  assert.ok(registeredRoleNames().length > 0);
  assert.ok(registeredRoleNames("ref").length > 0);
  assert.ok(registeredRoleNames("simple").length > 0);
});

test("role-handlers: cite/term/doc/index/simple/math", () => {
  const d = doc("");
  const labels = new Map([["fig:a", { kind: "fig", num: 1 }]]);
  const state = { style: "numeric" as const, entries: new Map(), order: new Map() };
  const roles = buildRoleHandlers({
    labels,
    citeState: state,
    enableIndex: true,
    renderMath: (tex) => {
      const el = d.createElement("span");
      el.textContent = tex;
      return el as unknown as HTMLElement;
    },
  });
  assert.ok(roles.term("T", d));
  assert.ok(roles.doc("D", d));
  assert.ok(roles.index("I", d));
  assert.ok(roles.cite("k", d));
  assert.ok(roles.sub("x", d));
  assert.ok(roles.math("x^2", d));

  // без citeState — нейтральный маркер; math бросает — фолбэк
  const roles2 = buildRoleHandlers({
    labels,
    citeState: null,
    enableIndex: false,
    renderMath: () => {
      throw new Error("boom");
    },
  });
  assert.ok(roles2.cite("k", d));
  assert.equal((roles2.math("y", d) as Element).className, "vl-math-role");
});

/* ───────────────────────────── subst ───────────────────────────── */

test("subst: фильтры title/capitalize/trim/unknown/object", () => {
  const ctx = { v: "  привет мир  " };
  assert.equal(resolveSubstitutions("{{ v | title }}", ctx), "  Привет Мир  ");
  assert.equal(resolveSubstitutions("{{ v | capitalize }}", ctx), "  привет мир  ");
  assert.equal(resolveSubstitutions("{{ v | trim }}", ctx), "привет мир");
  assert.equal(resolveSubstitutions("{{ v | unknown }}", ctx), ctx.v);
  assert.equal(resolveSubstitutions("{{ obj }}", { obj: { a: 1 } }), "{{ obj }}");
  assert.equal(resolveSubstitutions("{{ s }}", { s: Symbol("x") as unknown }), "");
});

/* ───────────────────────────── registries / mmd ───────────────────────────── */

test("mmd-table: defaultInline, headerCells, normalizeRowText, groups, findTableBlocks", () => {
  const lines = ["| A | B |", "|---|:--:|", "| 1 | 2 |", "", "| 3 | 4 |"];
  assert.match(renderMmdTable(lines) ?? "", /<table/);
  assert.deepEqual(headerCells(lines), ["a", "b"]);
  assert.equal(normalizeRowText(" A  B "), "a b");
  assert.equal(countTableGroups(lines), 2);
  assert.equal(countTableGroups(["| A |", "|---|"]), 1);
  assert.equal(findTableBlocks("| A |\n|---|\n| 1 |").length, 1);
});

/* ───────────────────────────── liveplan: grid ───────────────────────────── */

test("liveplan: grid-table из модели", () => {
  const text = "текст\n\n+------+------+\n| A    | B    |\n+======+======+\n| 1    | 2    |\n+------+------+\n";
  const plans = planLiveBlocks(text, {
    enableColumns: false,
    enableMath: false,
    enableFencedDivs: false,
    enablePageBreak: false,
    enableDirectives: false,
    enableTables: true,
    enableDefLists: false,
    enableNumlist: false,
  });
  assert.ok(plans.some((p) => p.kind === "grid-table"));
});

/* ───────────────────────────── numlist-dom ───────────────────────────── */

test("numlist-dom: текст между пунктами и директива", () => {
  const text = ":::{numlist} 1\n; Пункт\nобычный текст\n";
  const d = doc("<div id=s></div>");
  const el = d.querySelector("#s")!;
  const handled = applyNumlistToSection(
    el,
    { text, lineStart: 0, lineEnd: 3 },
    parseNumlist(text),
    createVLMarkdown()
  );
  assert.ok(handled > 0);
});

/* ───────────────────────────── fences ───────────────────────────── */

test("fences: renderFenceNode (page-break и текст)", () => {
  const d = doc("");
  const md = createVLMarkdown();
  const pb: FenceNode = {
    kind: "fence",
    info: { colons: 3, classes: ["page-break"], id: null, arg: "" },
    children: [{ kind: "text", lines: ["x"] }],
  };
  const nodes = renderFenceNode(d, pb, md);
  assert.ok(nodes.length > 0);
  const plain: FenceNode = {
    kind: "fence",
    info: { colons: 3, classes: ["note"], id: "n", arg: "" },
    children: [{ kind: "text", lines: ["**bold**"] }],
  };
  assert.ok(renderFenceNode(d, plain, md).length > 0);
  assert.deepEqual(fragmentNodes(d, md, "   "), []);
  assert.ok(fragmentNodes(d, md, "text").length > 0);
});

test("fences: незакрытый фенс и пустой page-break", () => {
  // незакрытый фенс → end = последняя строка
  const md = createVLMarkdown();
  const [open] = parseFenceBlocksTest(":::{.note}\nтекст");
  assert.equal(open.endLine, 1);

  const d = doc("");
  const pb: FenceNode = {
    kind: "fence",
    info: { colons: 3, classes: ["page-break"], id: null, arg: "" },
    children: [],
  };
  const nodes = renderFenceNode(d, pb, md);
  const el = nodes[0] as HTMLElement;
  assert.match(el.textContent ?? "", /разрыв страницы/);
});

test("fences: applyFencesToSection (все ветки позиции)", () => {
  const md = createVLMarkdown();
  const node = (): FenceNode => ({
    kind: "fence",
    info: { colons: 3, classes: ["note"], id: null, arg: "" },
    children: [{ kind: "text", lines: ["x"] }],
  });
  const run = (text: string, ls: number, le: number, block: FenceBlock) => {
    const d = doc("<div id=s></div>");
    const el = d.querySelector("#s")!;
    applyFencesToSection(el, { text, lineStart: ls, lineEnd: le }, md, () => [block]);
    return el;
  };
  // блок с начала секции + хвост
  assert.ok(run("a\nb\nc", 0, 2, { startLine: 0, endLine: 1, node: node() }).children.length > 0);
  // блок в середине: ведущий текст + хвост
  assert.ok(run("a\nb\nc\nd", 0, 3, { startLine: 1, endLine: 2, node: node() }).children.length > 0);
  // блок начался раньше секции + хвост
  assert.ok(run("a\nb\nc", 1, 2, { startLine: 0, endLine: 1, node: node() }).children.length > 0);
});

/* ───────────────────────────── images ───────────────────────────── */

test("images: parseImageAttributes ветки", () => {
  assert.equal(parseImageAttributes("#fig:x"), null);
  assert.equal(parseImageAttributes("foo=bar"), null);
  assert.equal(parseImageAttributes(""), null);
  const a = parseImageAttributes(".c #id width=10 height=20 align=LEFT foo=bar");
  assert.deepEqual(a?.classes, ["c"]);
  assert.equal(a?.id, "id");
  assert.equal(a?.width, "10");
  assert.equal(a?.align, "left");
});

test("images: атрибуты/подписи/data-uri", async () => {
  const d = doc(`<p><img alt="x" src="a.png">{.c #i width=10 align=left}</p>`);
  applyImageAttributes(d.body);
  const img = d.querySelector("img")!;
  assert.ok(img.classList.contains("c"));
  assert.equal(img.id, "i");

  // подпись: только-картинка в абзаце → figure
  const d2 = doc(`<p><img alt="Подпись" src="a.png"></p>`);
  applyImageCaptions(d2.body);
  assert.ok(d2.querySelector("figure.vl-figure figcaption"));

  // alt = имя файла — не подпись
  const d3 = doc(`<p><img alt="a.png" src="a.png"></p>`);
  applyImageCaptions(d3.body);
  assert.equal(d3.querySelector("figure"), null);

  // блок без родителя → replaceChildren
  const d4 = doc("");
  const p = d4.createElement("p");
  const im = d4.createElement("img");
  im.setAttribute("alt", "Cap");
  im.setAttribute("src", "b.png");
  p.appendChild(im);
  applyImageCaptions(p);
  assert.ok(p.querySelector("figure"));

  // data-uri
  assert.equal(await resolveDataUriInline("data:image/svg+xml;utf8,no-embed", async () => null), null);
  assert.equal(await resolveDataUriInline("%E0%A4%A", async () => null), null);
  assert.equal(
    await resolveDataUriInline("data:image/svg+xml;utf8,![[a.svg]]", async () => null),
    null
  );
  assert.ok(
    await resolveDataUriInline("data:image/svg+xml;utf8,![[a.svg]]", async () => "<svg/>")
  );

  const d5 = doc(`<p>![alt](data:image/svg+xml;utf8,![[a.svg]])</p>`);
  await applyDataUriImages(d5.body, async (n) => (n === "a.svg" ? "<svg/>" : null));
  assert.ok(d5.querySelector("img"));
});

/* ───────────────────────────── myst ───────────────────────────── */

test("myst: ветки директив/условий/утилит", () => {
  assert.equal(listTableToMarkdown("* - a\nbad", 0), null);
  assert.ok(listTableToMarkdown("* - a\n  - b", 1));
  assert.deepEqual(glossaryEntries("Термин\n  опр\n"), [{ term: "Термин", defs: ["опр"] }]);
  assert.equal(admonitionType("note", { class: "warning" }), "warning");
  assert.equal(admonitionType("unknown", {}), "note");
  assert.equal(admonitionTitle("versionadded", "1.0"), "Добавлено в 1.0");
  assert.equal(admonitionTitle("versionchanged", "2.0"), "Изменено в 2.0");
  assert.equal(quoteMarkdown("a\n\nb"), "> a\n>\n> b");
  assert.equal(truthy("no"), false);
  assert.equal(truthy("да"), true);
  assert.equal(lookupVar({ a: { b: 1 } }, "a.b"), 1);
  assert.equal(lookupVar({}, "a.b"), undefined);
  assert.equal(evalCondition("1 != 2", {}), true);
  assert.equal(evalCondition("1 <= 2", {}), true);
  assert.equal(evalCondition("x", {}), false); // неизвестная переменная
  assert.equal(evalCondition("a == b", { a: "1", b: 1 }), true); // числа
  assert.equal(evalCondition("a == b", { a: "x", b: true }), false); // strVal string/bool
  assert.equal(evalCondition("a == b", { a: 1n, b: "x" }), false); // bigint
  assert.equal(evalCondition("a < b", { a: "apple", b: "banana" }), true); // localeCompare
  assert.equal(evalCondition("true", {}), true);
  assert.equal(evalCondition("none", {}), false);
  assert.equal(evalCondition("(", {}), false); // ошибка парсера → false
  assert.deepEqual(glossaryEntries("\nТермин\n  опр\n"), [{ term: "Термин", defs: ["опр"] }]);
});
