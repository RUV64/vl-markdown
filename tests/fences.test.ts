import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import {
  applyFencesToSection,
  parseFenceBlocks,
  renderFenceNode,
  type FenceBlock,
} from "../src/render/fences";
import { createVLMarkdown } from "../src/render/pipeline";

const md = createVLMarkdown();

function doc(): Document {
  return parseHTML("<html><body></body></html>").document as unknown as Document;
}

function render(src: string): Element {
  const [block] = parseFenceBlocks(src);
  return renderFenceNode(doc(), block.node, md)[0] as Element;
}

test("parseFenceBlocks: grid целиком в одном абзаце", () => {
  const src = [
    "::::{grid} 2",
    ":::{grid-item}",
    "**A**",
    ":::",
    ":::{grid-item}",
    "**B**",
    ":::",
    "::::",
  ].join("\n");
  const blocks = parseFenceBlocks(src);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].startLine, 0);
  assert.equal(blocks[0].endLine, 7);
  const el = renderFenceNode(doc(), blocks[0].node, md)[0] as Element;
  assert.ok(el.classList.contains("vl-grid"));
  assert.match(el.getAttribute("style") ?? "", /--vl-cols:\s*2/);
  assert.equal(el.querySelectorAll(".vl-grid-item").length, 2);
  assert.doesNotMatch(el.textContent ?? "", /:::/);
});

test("parseFenceBlocks: fenced div с пустой строкой", () => {
  const src = ["::: {.warning}", "**Важно.**", "", "- пункт", ":::"].join("\n");
  const blocks = parseFenceBlocks(src);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].startLine, 0);
  assert.equal(blocks[0].endLine, 4);
  const el = render(src);
  assert.ok(el.classList.contains("warning"));
  assert.ok(el.classList.contains("vl-fenced"));
  assert.match(el.textContent ?? "", /Важно/);
  assert.doesNotMatch(el.textContent ?? "", /:::/);
});

test("parseFenceBlocks: :::{div} text-center → класс выравнивания", () => {
  const el = render([":::{div} text-center", "Абзац", ":::"].join("\n"));
  assert.ok(el.classList.contains("text-center"));
  assert.ok(!el.classList.contains("div"));
  assert.ok(!el.classList.contains("vl-fenced")); // выравнивание — не admonition
  assert.doesNotMatch(el.textContent ?? "", /:::/);
});

test("parseFenceBlocks: вложенный grid внутри fenced div", () => {
  const src = [
    ":::{.note}",
    "текст",
    "::::{grid} 2",
    ":::{grid-item}",
    "A",
    ":::",
    "::::",
    ":::",
  ].join("\n");
  const el = render(src);
  assert.ok(el.classList.contains("note"));
  assert.ok(el.querySelector(".vl-grid"));
  assert.equal(el.querySelectorAll(".vl-grid-item").length, 1);
  assert.doesNotMatch(el.textContent ?? "", /:::/);
});

test("parseFenceBlocks: :::{margin} → вынос на поля (без бокса admonition)", () => {
  const el = render([":::{margin}", "Сноска на поля.", ":::"].join("\n"));
  assert.ok(el.classList.contains("vl-margin"));
  assert.ok(!el.classList.contains("vl-fenced"));
  assert.match(el.textContent ?? "", /Сноска на поля/);
});

test("applyFencesToSection: блок, разорванный между секциями", () => {
  // Секция 1: открытие + текст; секция 2: список + закрытие.
  const text = ["::: {.warning}", "**Важно.**", "", "- пункт", ":::"].join("\n");
  const blocks = parseFenceBlocks(text);
  const getBlocks = () => blocks;

  const d = doc();
  d.body.innerHTML = "<p>::: {.warning}\n<strong>Важно.</strong></p>";
  applyFencesToSection(d.body.firstElementChild!, { text, lineStart: 0, lineEnd: 1 }, md, getBlocks);
  const div = d.querySelector("div.warning");
  assert.ok(div);
  assert.match(div!.textContent ?? "", /Важно/);

  const d2 = doc();
  d2.body.innerHTML = "<ul><li>пункт</li></ul><p>:::</p>";
  applyFencesToSection(d2.body, { text, lineStart: 3, lineEnd: 4 }, md, getBlocks);
  // Текст второй секции уже вошёл в блок — очищается.
  assert.equal((d2.body.textContent ?? "").trim(), "");
});

test("applyFencesToSection: без info — DOM-фолбэк", () => {
  const d = doc();
  d.body.innerHTML = "<p>::: {.warning}</p><p>Внутри</p><p>:::</p>";
  applyFencesToSection(d.body, null, md, () => [] as FenceBlock[]);
  assert.ok(d.querySelector("div.warning"));
  assert.doesNotMatch(d.body.textContent ?? "", /:::/);
});
