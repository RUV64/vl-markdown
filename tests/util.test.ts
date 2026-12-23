import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { mergeTextNodes } from "../src/util";

function doc() {
  const { document } = parseHTML("<html><body></body></html>");
  return document as unknown as Document;
}

test("mergeTextNodes: склеивает текст, дроблённый по кавычкам", () => {
  const d = doc();
  const div = d.createElement("div");
  div.innerHTML = '<strong>{{ snippet("greeting") }}</strong>';
  mergeTextNodes(div);
  const strong = div.querySelector("strong")!;
  assert.equal(strong.childNodes.length, 1);
  assert.equal(strong.textContent, '{{ snippet("greeting") }}');
});

test("mergeTextNodes: соседние текстовые узлы в корне", () => {
  const d = doc();
  const div = d.createElement("div");
  div.append(d.createTextNode("a"), d.createTextNode("b"), d.createElement("span"));
  mergeTextNodes(div);
  assert.equal(div.firstChild!.nodeValue, "ab");
});
