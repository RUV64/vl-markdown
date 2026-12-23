/**
 * Изображения: подпись из alt-текста, атрибуты строчных картинок и разрешение
 * `data:image/…` вложений.
 *
 * - `![Градиент](assets/pixel.png)` → `<figure class="vl-figure">` с
 *   `<figcaption>Градиент</figcaption>` под картинкой.
 * - `![Схема](pic.png){align=right width=200px .sidebar #pic}` — атрибуты
 *   строчной картинки (`attrs_inline`, VL Markdown Pure §6) применяются к `<img>`.
 * - `![Точка](data:image/svg+xml;utf8,![[svg.svg]])` — VaultLine подставляет
 *   содержимое `![[svg.svg]]` внутрь data-URI; здесь делаем то же (Obsidian
 *   сам вложение внутри URL не раскрывает).
 */

import { createEl, ownerDoc, queryAll } from "../util";

export type FileReader = (name: string) => Promise<string | null>;

const DATA_IMAGE_RE = /^data:image\//i;

/** Атрибуты строчной картинки: `{align=… width=… height=… .class #id}`. */
export interface ImageAttributes {
  classes: string[];
  id: string;
  width: string;
  height: string;
  /** `left` / `right` — обтекание текстом (`float`); иначе пусто. */
  align: string;
}

const EMPTY_ATTRS: ImageAttributes = { classes: [], id: "", width: "", height: "", align: "" };

function basename(src: string): string {
  const clean = src.split(/[?#]/)[0];
  const parts = clean.split(/[\\/]/);
  return parts[parts.length - 1] ?? "";
}

/**
 * Разбирает содержимое блока `{…}` в атрибуты картинки.
 *
 * Возвращает `null`, если блок не похож на атрибуты картинки: пустой, без
 * распознанных ключей или содержит метку кросс-ссылки `{#kind:label}` (её
 * обрабатывает `xref.ts`, трогать нельзя).
 */
export function parseImageAttributes(block: string): ImageAttributes | null {
  const attrs: ImageAttributes = { ...EMPTY_ATTRS, classes: [] };
  let recognized = false;
  for (const token of block.trim().split(/\s+/)) {
    if (!token) continue;
    if (token.startsWith(".")) {
      attrs.classes.push(token.slice(1));
      recognized = true;
    } else if (token.startsWith("#")) {
      const id = token.slice(1);
      if (id.includes(":")) return null; // `{#fig:label}` — метка, не атрибут
      attrs.id = id;
      recognized = true;
    } else {
      const eq = token.indexOf("=");
      if (eq === -1) continue;
      const key = token.slice(0, eq);
      const value = token.slice(eq + 1);
      if (key === "width") attrs.width = value;
      else if (key === "height") attrs.height = value;
      else if (key === "align") attrs.align = value.toLowerCase();
      else continue;
      recognized = true;
    }
  }
  return recognized ? attrs : null;
}

/** Применяет разобранные атрибуты к `<img>`. */
function applyImageAttrs(img: Element, attrs: ImageAttributes): void {
  for (const cls of attrs.classes) img.classList.add(cls);
  if (attrs.id) img.id = attrs.id;
  const style = (img as HTMLElement).style;
  if (attrs.width) style.width = attrs.width;
  if (attrs.height) style.height = attrs.height;
  if (attrs.align === "left" || attrs.align === "right") img.classList.add(`vl-float-${attrs.align}`);
}

/** Текстовый узел сразу после картинки (или после её инлайн-обёртки). */
function attrTextNodeAfter(img: Element): Node | null {
  // Obsidian может обернуть картинку в `<a>`/`<span>` (ссылка/эмбед) — тогда
  // `{…}` стоит после обёртки, а не после самого `<img>`.
  let host: Node = img;
  const parent = img.parentElement;
  if (
    parent &&
    (parent.tagName === "A" || parent.tagName === "SPAN") &&
    parent.childNodes.length === 1
  ) {
    host = parent;
  }
  const next = host.nextSibling;
  if (next && next.nodeType === 3) return next;
  return null;
}

/**
 * Применяет блок `{…}` сразу после строчной картинки к самой картинке
 * (`attrs_inline`): классы, `#id`, `width`/`height`, `align=left|right` (обтекание).
 */
export function applyImageAttributes(root: ParentNode): void {
  for (const img of queryAll<HTMLElement>(root, "img")) {
    if (img.dataset.vlImgAttrs === "1") continue;
    const node = attrTextNodeAfter(img);
    if (!node) continue;
    const data = node.nodeValue ?? "";
    const m = /^\s*\{([^{}]*)\}/.exec(data);
    if (!m) continue;
    const attrs = parseImageAttributes(m[1]);
    if (!attrs) continue;
    applyImageAttrs(img, attrs);
    node.nodeValue = data.slice(m[0].length);
    img.dataset.vlImgAttrs = "1";
  }
}

/** Подпись под изображением (alt-текст), кроме картинок без alt/с alt-именем. */
export function applyImageCaptions(root: ParentNode): void {
  const doc = ownerDoc(root);
  for (const el of queryAll(root, "img")) {
    if (el.closest("figure, .vl-figure")) continue;
    const alt = (el.getAttribute("alt") ?? "").trim();
    if (!alt) continue;
    const src = el.getAttribute("src") ?? "";
    if (src && alt === basename(src)) continue; // alt = имя файла — не подпись
    const host: Element =
      el.closest(
        "span.internal-embed, span.media-embed, span.image-embed, div.image-embed, a.internal-link"
      ) ?? el;
    const block = host.parentElement;
    if (!block) continue;

    const figure = createEl(doc, "figure");
    figure.className = "vl-figure";
    // Обтекание `{align=left|right}` — свойство блока: переносим класс на figure.
    const floatClass = Array.from(el.classList).find((c) => c.startsWith("vl-float-"));
    if (floatClass) figure.classList.add(floatClass);
    const caption = createEl(doc, "figcaption");
    caption.className = "vl-figcaption";
    caption.textContent = alt;
    const onlyImage = block.tagName === "P" && (block.textContent ?? "").trim() === "";

    host.remove();
    figure.appendChild(host);
    figure.appendChild(caption);

    if (onlyImage && block.parentNode) {
      block.replaceWith(figure);
    } else if (onlyImage) {
      // Корень без родителя (секция = сам абзац в изоляции): меняем содержимое.
      block.replaceChildren(figure);
    } else {
      block.after(figure);
    }
  }
}

/** `decodeURIComponent` без исключения (Obsidian может отдать src в кодировании). */
function decodeSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/**
 * Раскрывает `![[file]]` внутри `data:`-URI: отдаёт готовый data-URI или null.
 * Используется и в режиме чтения, и в Live Edit (виджет картинки).
 */
export async function resolveDataUriInline(src: string, readFile: FileReader): Promise<string | null> {
  const payload = decodeSafe(src).replace(/^data:[^,]*,/, "");
  const m = /!\[\[([^\]]+)\]\]/.exec(payload);
  if (!m) return null;
  return inlineEmbed(src, m[1].split("|")[0].trim(), readFile);
}

/** Собирает data-URI из содержимого вложенного файла. */
async function inlineEmbed(src: string, name: string, readFile: FileReader): Promise<string | null> {
  if (!name) return null;
  const content = await readFile(name);
  if (!content) return null;
  const media = /^data:(image\/[^;,]+)/i.exec(src)?.[1] ?? "image/svg+xml";
  return `data:${media};utf8,${content.replace(/#/g, "%23").replace(/\s+/g, " ").trim()}`;
}

/** Имя вложения из потомка-эмбеда Obsidian (атрибуты `src`/`data-src`/`alt`). */
function embedName(el: Element): string {
  for (const node of Array.from(el.querySelectorAll(".internal-embed, [data-src], [src]"))) {
    for (const attr of ["data-src", "src", "alt"]) {
      const value = (node.getAttribute(attr) ?? "").split("|")[0].trim();
      if (value && !value.includes(":")) return value;
    }
  }
  return "";
}

/** Рендерит `![alt](data:image/…![[file]]…)`: чинит уже созданный `<img>` и текст. */
export async function applyDataUriImages(root: ParentNode, readFile: FileReader): Promise<void> {
  for (const img of queryAll(root, "img")) {
    const src = img.getAttribute("src") ?? "";
    if (!DATA_IMAGE_RE.test(src)) continue;
    const fixed = await resolveDataUriInline(src, readFile);
    if (fixed) img.setAttribute("src", fixed);
  }

  // Obsidian мог не разобрать такую ссылку и оставить её текстом (возможно,
  // вложив `![[file]]` отдельным эмбедом — имя берём из его атрибутов).
  const doc = ownerDoc(root);
  for (const el of queryAll(root, "p")) {
    const text = (el.textContent ?? "").trim();
    const m = /^!\[([^\]]*)\]\((data:image\/[^)]*)/.exec(text);
    if (!m) continue;
    const name = /!\[\[([^\]]+)\]\]/.exec(m[2])?.[1].split("|")[0].trim() || embedName(el);
    if (!name) continue;
    const src = await inlineEmbed(m[2], name, readFile);
    if (!src) continue;
    const img = createEl(doc, "img");
    img.setAttribute("src", src);
    img.setAttribute("alt", m[1]);
    el.replaceChildren(img);
  }
}
