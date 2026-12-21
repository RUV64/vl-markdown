import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { applyDataUriImages, applyImageCaptions } from "../src/render/images";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("applyImageCaptions: alt под картинкой", () => {
  const d = doc('<p><img src="assets/pixel.png" alt="Градиент"></p>');
  applyImageCaptions(d.body);
  const fig = d.querySelector("figure.vl-figure")!;
  assert.ok(fig);
  assert.equal(d.querySelector("figcaption")!.textContent, "Градиент");
  assert.ok(fig.querySelector("img"));
  assert.equal(d.querySelectorAll("p").length, 0);
});

test("applyImageCaptions: без alt — не трогаем", () => {
  const d = doc('<p><img src="assets/pixel.png" alt=""></p>');
  applyImageCaptions(d.body);
  assert.equal(d.querySelectorAll("figure").length, 0);
});

test("applyImageCaptions: alt = имя файла — не подпись", () => {
  const d = doc('<p><img src="assets/pixel.png" alt="pixel.png"></p>');
  applyImageCaptions(d.body);
  assert.equal(d.querySelectorAll("figure").length, 0);
});

test("applyImageCaptions: не дублирует (идемпотентно)", () => {
  const d = doc('<p><img src="assets/pixel.png" alt="Градиент"></p>');
  applyImageCaptions(d.body);
  applyImageCaptions(d.body);
  assert.equal(d.querySelectorAll("figure").length, 1);
  assert.equal(d.querySelectorAll("figcaption").length, 1);
});

test("applyDataUriImages: ![[file]] внутри data-URI", async () => {
  const d = doc('<p><img src="data:image/svg+xml;utf8,![[svg_1.svg]]" alt="Точка"></p>');
  await applyDataUriImages(d.body, async (name) =>
    name === "svg_1.svg" ? "<svg xmlns='http://www.w3.org/2000/svg'/>" : null
  );
  const src = d.querySelector("img")!.getAttribute("src")!;
  assert.match(src, /^data:image\/svg\+xml;utf8,<svg/);
  assert.doesNotMatch(src, /!\[\[/);
});

test("applyDataUriImages: ссылка, оставшаяся текстом", async () => {
  const d = doc("<p>![Точка](data:image/svg+xml;utf8,![[svg_1.svg]])</p>");
  await applyDataUriImages(d.body, async () => "<svg/>");
  const img = d.querySelector("img")!;
  assert.equal(img.getAttribute("alt"), "Точка");
  assert.match(img.getAttribute("src")!, /^data:image\/svg\+xml;utf8,<svg\/>/);
});

test("applyDataUriImages: вложение отдельным эмбедом", async () => {
  const d = doc(
    '<p>![Точка](data:image/svg+xml;utf8,' +
      '<span class="internal-embed media-embed image-embed is-loaded" src="svg_1.svg">' +
      '<img src="app://local/svg_1.svg" alt=""></span>)</p>'
  );
  await applyDataUriImages(d.body, async (name) => (name === "svg_1.svg" ? "<svg/>" : null));
  const img = d.querySelector("img")!;
  assert.equal(img.getAttribute("alt"), "Точка");
  assert.match(img.getAttribute("src")!, /^data:image\/svg\+xml;utf8,<svg\/>/);
});

test("applyDataUriImages: неразрешённый файл — без изменений", async () => {
  const d = doc('<p><img src="data:image/svg+xml;utf8,![[missing.svg]]" alt="x"></p>');
  await applyDataUriImages(d.body, async () => null);
  assert.match(d.querySelector("img")!.getAttribute("src")!, /!\[\[missing\.svg\]\]/);
});

test("applyDataUriImages: data:image + ![[file]] → содержимое подставлено", async () => {
  const d = doc('<p><img src="data:image/svg+xml;utf8,![[pixel.svg]]" alt="Точка"></p>');
  await applyDataUriImages(d.body, async (n) => (n === "pixel.svg" ? "<svg/>" : null));
  assert.equal(d.querySelector("img")!.getAttribute("src"), "data:image/svg+xml;utf8,<svg/>");
});

test("applyDataUriImages: сырой текст (Obsidian не разобрал) → <img>", async () => {
  const d = doc("<p>![Точка](data:image/svg+xml;utf8,![[pixel.svg]])</p>");
  await applyDataUriImages(d.body, async (n) => (n === "pixel.svg" ? "<svg/>" : null));
  const img = d.querySelector("img");
  assert.ok(img, "должен появиться <img>");
  assert.equal(img!.getAttribute("alt"), "Точка");
  assert.equal(img!.getAttribute("src"), "data:image/svg+xml;utf8,<svg/>");
});

test("applyDataUriImages: файла нет — ничего не делаем", async () => {
  const d = doc("<p>![Точка](data:image/svg+xml;utf8,![[нет.svg]])</p>");
  await applyDataUriImages(d.body, async () => null);
  assert.equal(d.querySelector("img"), null);
  assert.match(d.body.textContent!, /!\[\[нет\.svg\]\]/);
});

test("applyImageCaptions: секция — сам абзац (корень тоже обрабатывается)", () => {
  const d = doc('<p><img src="assets/pixel.png" alt="Градиент"></p>');
  applyImageCaptions(d.querySelector("p")!);
  const fig = d.querySelector("figure.vl-figure")!;
  assert.ok(fig.querySelector("img"), "картинка должна остаться внутри figure");
  assert.equal(fig.querySelector("figcaption")!.textContent, "Градиент");
});
