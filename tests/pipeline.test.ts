import assert from "node:assert/strict";
import test from "node:test";

import { createVLMarkdown, renderFragment, renderInline } from "../src/render/pipeline";

const md = createVLMarkdown();

test("myst-extras: (label)= → myst-target", () => {
  const html = renderFragment(md, "(my-label)=");
  assert.match(html, /myst-target/);
  assert.match(html, /href="#my-label"/);
});

test("myst-extras: +++ → hr.myst-block", () => {
  assert.match(renderFragment(md, "+++"), /<hr[^>]*class="myst-block"/);
});

test("myst-extras: colon fence парсится как fence", () => {
  const html = renderFragment(md, ":::{note}\nТело\n:::");
  assert.match(html, /<pre>/);
  assert.match(html, /Тело/);
});

test("renderInline: инлайн-markdown", () => {
  assert.equal(renderInline(md, "**ж** и `к`"), "<strong>ж</strong> и <code>к</code>");
});
