/**
 * Изображения: подпись из alt-текста и разрешение `data:image/…` вложений.
 *
 * - `![Градиент](assets/pixel.png)` → `<figure class="vl-figure">` с
 *   `<figcaption>Градиент</figcaption>` под картинкой.
 * - `![Точка](data:image/svg+xml;utf8,![[svg.svg]])` — VaultLine подставляет
 *   содержимое `![[svg.svg]]` внутрь data-URI; здесь делаем то же (Obsidian
 *   сам вложение внутри URL не раскрывает).
 */

import { ownerDoc, queryAll } from "../util";

export type FileReader = (name: string) => Promise<string | null>;

const DATA_IMAGE_RE = /^data:image\//i;

function basename(src: string): string {
  const clean = src.split(/[?#]/)[0];
  const parts = clean.split(/[\\/]/);
  return parts[parts.length - 1] ?? "";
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

    const figure = doc.createElement("figure");
    figure.className = "vl-figure";
    const caption = doc.createElement("figcaption");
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
    const img = doc.createElement("img");
    img.setAttribute("src", src);
    img.setAttribute("alt", m[1]);
    el.replaceChildren(img);
  }
}
