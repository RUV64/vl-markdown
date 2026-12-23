import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { applyDataUriImages, applyImageAttributes, applyImageCaptions, parseImageAttributes } from "../src/render/images";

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

test("applyImageAttributes: картинка в обёртке <span>, {…} после неё", () => {
  const d = doc(
    '<p><span class="image-embed"><img src="a.png" alt="Схема"></span>{align=right width=120px .sidebar}</p>'
  );
  applyImageAttributes(d.body);
  const img = d.querySelector("img")!;
  assert.ok(img.classList.contains("sidebar"));
  assert.ok(img.classList.contains("vl-float-right"));
  assert.equal((img as HTMLElement).style.width, "120px");
  assert.doesNotMatch(d.body.textContent ?? "", /\{align/);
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

test("parseImageAttributes: классы, id, размеры, обтекание", () => {
  const attrs = parseImageAttributes("align=right width=200px height=40% .sidebar #pic")!;
  assert.deepEqual(attrs.classes, ["sidebar"]);
  assert.equal(attrs.id, "pic");
  assert.equal(attrs.width, "200px");
  assert.equal(attrs.height, "40%");
  assert.equal(attrs.align, "right");
});

test("parseImageAttributes: пустой и неизвестный блок — null", () => {
  assert.equal(parseImageAttributes(""), null);
  assert.equal(parseImageAttributes("nope"), null);
});

test("parseImageAttributes: метка {#fig:label} — не атрибут картинки", () => {
  assert.equal(parseImageAttributes("#fig:gradient"), null);
});

test("applyImageAttributes: атрибуты применяются к <img>, текст убран", () => {
  const d = doc('<p><img src="pic.png" alt="">{align=right width=200px .sidebar #pic}</p>');
  applyImageAttributes(d.body);
  const img = d.querySelector("img")!;
  assert.equal(img.id, "pic");
  assert.ok(img.classList.contains("sidebar"));
  assert.ok(img.classList.contains("vl-float-right"));
  assert.equal((img as HTMLElement).style.width, "200px");
  assert.doesNotMatch(d.querySelector("p")!.textContent ?? "", /\{/);
});

test("applyImageAttributes: {#fig:label} остаётся (метка кросс-ссылки)", () => {
  const d = doc('<p><img src="pic.png" alt="Схема">{#fig:gradient}</p>');
  applyImageAttributes(d.body);
  assert.equal(d.querySelector("img")!.id, "");
  assert.match(d.querySelector("p")!.textContent ?? "", /\{#fig:gradient\}/);
});

test("applyImageAttributes: обтекание переносится на figure при подписи", () => {
  const d = doc('<p><img src="pic.png" alt="Схема">{align=left}</p>');
  applyImageAttributes(d.body);
  applyImageCaptions(d.body);
  const fig = d.querySelector("figure.vl-figure")!;
  assert.ok(fig.classList.contains("vl-float-left"));
  assert.equal(d.querySelectorAll("p").length, 0);
});

test("applyImageAttributes: идемпотентно", () => {
  const d = doc('<p><img src="pic.png" alt="">{width=100px}</p>');
  applyImageAttributes(d.body);
  applyImageAttributes(d.body);
  assert.equal((d.querySelector("img") as HTMLElement).style.width, "100px");
  assert.equal(d.querySelectorAll(".vl-float-right").length, 0);
});
