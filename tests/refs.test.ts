import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { docNode, termNode } from "../src/render/refs";
import { applyRoles } from "../src/render/roles";

function doc(body = ""): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("termNode: маркер термина", () => {
  const n = termNode("Термин", doc()) as Element;
  assert.equal(n.tagName, "SPAN");
  assert.equal(n.getAttribute("class"), "vl-term");
  assert.equal(n.getAttribute("data-term"), "Термин");
  assert.equal(n.textContent, "Термин");
});

test("docNode: маркер документа (label <target>)", () => {
  const n = docNode("Раздел <docs/a.md>", doc()) as Element;
  assert.equal(n.getAttribute("class"), "vl-doc");
  assert.equal(n.getAttribute("data-doc"), "docs/a.md");
  assert.equal(n.textContent, "Раздел");
});

test("applyRoles: {term}`…` → span.vl-term", () => {
  const d = doc("<p>см. {term}<code>Термин</code>.</p>");
  applyRoles(d.body, { term: (t, dd) => termNode(t, dd) });
  assert.ok(d.querySelector("span.vl-term"));
  assert.equal(d.querySelector("code"), null);
  assert.doesNotMatch(d.body.textContent ?? "", /\{term\}/);
});

test("applyRoles: {doc}`…` → span.vl-doc", () => {
  const d = doc("<p>{doc}<code>docs/a.md</code></p>");
  applyRoles(d.body, { doc: (t, dd) => docNode(t, dd) });
  const n = d.querySelector("span.vl-doc");
  assert.ok(n);
  assert.equal(n!.getAttribute("data-doc"), "docs/a.md");
});
