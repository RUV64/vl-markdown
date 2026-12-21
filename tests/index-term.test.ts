import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { buildIndexList, indexTermNode } from "../src/render/index-term";

function doc(): Document {
  return parseHTML("<html><body></body></html>").document as unknown as Document;
}

test("indexTermNode: отображает label, хранит term", () => {
  const d = doc();
  const node = indexTermNode("структура <данных>", d) as HTMLElement;
  assert.equal(node.getAttribute("data-term"), "данных");
  assert.equal(node.textContent, "структура");
});

test("buildIndexList: группировка, сортировка, якоря", () => {
  const d = doc();
  const root = d.createElement("div");
  for (const term of ["Бета", "Альфа", "бета"]) {
    root.appendChild(indexTermNode(term, d));
  }
  const list = buildIndexList(root, d)!;
  assert.ok(list);
  const terms = Array.from(list.querySelectorAll(".vl-index-term")).map((e) => e.textContent);
  assert.deepEqual(terms, ["Альфа", "Бета"]);
  const betaRefs = list.querySelectorAll("li")[1].querySelectorAll(".vl-index-ref");
  assert.equal(betaRefs.length, 2);
  assert.equal(betaRefs[0].getAttribute("href"), "#vlidx-0");
});

test("buildIndexList: пусто без терминов", () => {
  const d = doc();
  assert.equal(buildIndexList(d.body, d), null);
});
