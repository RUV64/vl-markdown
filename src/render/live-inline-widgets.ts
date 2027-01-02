/**
 * Инлайн-виджеты Live Preview: картинки (data-URI/атрибуты) и инлайн-ссылки.
 * Вынесены из `livepreview.ts` (разбиение монолита).
 */

import type { EditorView } from "@codemirror/view";
import { WidgetType } from "@codemirror/view";

import type MarkdownVL from "../main";
import { createEl, createSpan, htmlFragment } from "../util";
import { parseImageAttributes, resolveDataUriInline } from "./images";

export class DataUriImageWidget extends WidgetType {
  constructor(
    private alt: string,
    private src: string,
    private readFile: (name: string) => Promise<string | null>
  ) {
    super();
  }
  eq(other: DataUriImageWidget): boolean {
    return other.src === this.src && other.alt === this.alt;
  }
  toDOM(view: EditorView): HTMLElement {
    const img = createEl(view.dom.ownerDocument, "img");
    img.className = "vl-lp-image";
    img.setAttribute("alt", this.alt);
    void resolveDataUriInline(this.src, this.readFile)
      .then((url) => {
        if (url) img.setAttribute("src", url);
        view.requestMeasure();
      })
      .catch(() => {});
    return img;
  }
  ignoreEvent(): boolean {
    return false;
  }
}

/**
 * Картинка `![alt](url){attrs}` в Live: Obsidian рисует её нативно — без подписи
 * из alt и без атрибутов. Собираем `<figure>` сами (как в Preview).
 */
export class ImageWidget extends WidgetType {
  constructor(
    private plugin: MarkdownVL,
    private sourcePath: string,
    private alt: string,
    private url: string,
    private attrText: string
  ) {
    super();
  }
  eq(other: ImageWidget): boolean {
    return other.alt === this.alt && other.url === this.url && other.attrText === this.attrText;
  }
  private basename(): string {
    return (this.url.split(/[?#]/)[0].split(/[\\/]/).pop() ?? "").trim();
  }
  toDOM(view: EditorView): HTMLElement {
    const doc = view.dom.ownerDocument;
    const app = this.plugin.app;
    const figure = createEl(doc, "figure");
    figure.className = "vl-figure";
    const img = createEl(doc, "img");
    img.alt = this.alt;
    const dest = app.metadataCache.getFirstLinkpathDest(this.url, this.sourcePath);
    img.src = dest ? app.vault.adapter.getResourcePath(dest.path) : this.url;
    if (this.attrText) {
      const attrs = parseImageAttributes(this.attrText.replace(/^\{/, "").replace(/\}$/, ""));
      if (attrs) {
        for (const cls of attrs.classes) img.classList.add(cls);
        if (attrs.id) img.id = attrs.id;
        if (attrs.width) img.style.width = attrs.width;
        if (attrs.height) img.style.height = attrs.height;
        if (attrs.align === "left" || attrs.align === "right") {
          img.classList.add(`vl-float-${attrs.align}`);
          figure.classList.add(`vl-float-${attrs.align}`);
        }
      }
    }
    figure.appendChild(img);
    const caption = this.alt.trim();
    if (caption && caption !== this.basename()) {
      const cap = createEl(doc, "figcaption");
      cap.className = "vl-figcaption";
      cap.textContent = caption;
      figure.appendChild(cap);
    }
    return figure;
  }
  ignoreEvent(): boolean {
    return false;
  }
}

/**
 * Инлайн-виджет: роль `{ref}`…``/`{term}`…`` или ссылка `[#kind:label]`.
 *
 * Клик по ссылке — **переход к объявлению** (`targetLine`), если метка не
 * найдена — курсор в исходник ссылки (правка). Клик по соседнему тексту
 * виджет не трогает — это обычное редактирование.
 */
export class InlineWidget extends WidgetType {
  constructor(
    private html: string,
    private from: number,
    private targetLine: number | null,
    /** Исходник конструкции (`{ref}`fig:logo`` / `[#fig:logo]`) — в `title`. */
    private source = ""
  ) {
    super();
  }
  eq(other: InlineWidget): boolean {
    return (
      other.html === this.html &&
      other.from === this.from &&
      other.targetLine === this.targetLine &&
      other.source === this.source
    );
  }
  toDOM(view: EditorView): HTMLElement {
    const doc = view.dom.ownerDocument;
    const holder = createSpan(doc);
    holder.className = "vl-lp-inline vl-lp-link";
    if (this.source) holder.title = this.source;
    holder.appendChild(htmlFragment(doc, this.html));
    holder.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const docLines = view.state.doc.lines;
      const pos =
        this.targetLine == null
          ? this.from
          : view.state.doc.line(Math.min(Math.max(this.targetLine, 0) + 1, docLines)).from;
      view.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
      view.focus();
    });
    return holder;
  }
  // События виджета обрабатываем сами: переход по ссылке.
  ignoreEvent(): boolean {
    return true;
  }
}

