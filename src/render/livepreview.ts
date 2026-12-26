/**
 * M6 — Live Preview (CodeMirror 6).
 *
 * Все блочные конструкции рендерятся единым виджетом `.vl-block`: тонкая рамка
 * по наведению и подпись конструкции в правом верхнем углу
 * (`.vl-block-edit` — `{figure} assets/x.png`, `{grid} 3`, `///`,
 * `::: {.note}`, «список определений», …). Клик по подписи ставит курсор в
 * исходник — правка.
 *
 * Конструкции: `///`, fenced div `::: {.class}` (в т.ч. алиас `{.page-break}`),
 * списки определений, колонки `::::{grid}`, MMD-таблицы, grid-таблицы Pandoc,
 * fenced math ```` ```math ````, MyST-директивы.
 *
 * Вне курсора VL-синтаксис — слабая разметка (`{#id}`/`{.class}`/`{-}`/`^ref`,
 * фенс-линии `:::`, `{{ … }}`); инлайн-роли и `[#kind:label]` — рендерятся.
 *
 * Внутри строки с курсором показывается исходник (как у нативных конструкций
 * Obsidian). Паттерн (StateField + replace-block widget) — из `myst-reader`;
 * `Prec.highest` — чтобы перекрывать нативный table-виджет Obsidian.
 */

import { Prec, StateField, type EditorState, type Extension } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";
import { foldService } from "@codemirror/language";
import {
  Component,
  MarkdownRenderer,
  editorInfoField,
  editorLivePreviewField,
  renderMath,
} from "obsidian";
import type MarkdownIt from "markdown-it";

import type MarkdownVL from "../main";
import { createDiv, createEl, createSpan, escapeHtml, htmlFragment, makeEl } from "../util";
import { readEmbed } from "../vault";
import { collectCitedKeys } from "./citations";
import { applyChips } from "./chips";
import type { ColumnBlock } from "./columns";
import type { DefListRange } from "./deflist";
import { renderDirective, type DirectiveContext, type DirectiveRequest } from "./directives";
import { applyFencesToSection, parseFenceBlocks, renderFenceNode, type FenceBlock } from "./fences";
import { parseImageAttributes, resolveDataUriInline } from "./images";
import { indexSlug } from "./index-term";
import { inlineCodeRanges } from "./code-regions";
import { constructLabel } from "./labels";
import { planLiveBlocks, type LiveBlockPlan } from "./liveplan";
import { renderMmdTable, tableCaption } from "./mmd-table";
import { collectIndexTerms, resolveConditional } from "./myst";
import { collectLabelsWithNumlist } from "./note-index";
import { isNumlistDirectiveText, type NumlistItem } from "./numlist";
import { createVLMarkdown, renderInline } from "./pipeline";
import { simpleRoleHtml } from "./inline-roles";
import { roleMatches, xrefMatches } from "./live-inline";
import { applyRoles, CITE_ROLE_NAMES, REF_ROLE_NAMES } from "./roles";
import { parseDefines, resolveSubstitutions } from "./subst";
import {
  applyXrefs,
  resolveLabel,
  resolveLabelKind,
  unwrapBracketTags,
  xrefText,
  type LabelInfo,
  type LabelMap,
} from "./xref";

const CHIP_RE = /\{\{[^{}]*\}\}/g;
/** Алиас `{page}`/`{title}`/… (VL §12.2) — тоже чип в Live Edit. */
const CHIP_ALIAS_RE = /\{(?:page|pages|title|chapter|section|date|time|name)\}/g;
const ATTR_RE = /\{[#.][^}]*\}|\{-\}/g;
/** Опции директив `:key: value` (внутри ```{figure}```/`{code-cell}` и т. п.). */
const OPT_RE = /^\s*(:[\w-]+:)/;
const BLOCKREF_RE = /\s\^[\p{L}\p{N}][\p{L}\p{N}-]*\s*$/u;
const FENCE_RE = /^(:{3,})(\s.*)?$/;
const CODE_FENCE_RE = /^\s*(`{3,}|~{3,})/;
// Пробелы вокруг метки допускаются (`[#fig: label]`) — см. `live-inline.ts`.
/** `![alt](data:image/…![[file]]…)` — Obsidian рисует такую картинку «битой». */
const DATA_URI_RE = /!\[([^\]]*)\]\((data:image\/[^)\n]+)\)/g;
/** `![alt](url){attrs}` — картинка с alt-подписью и атрибутами (`attrs_inline`). */
const IMAGE_RE = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)(\{[^}]*\})?/g;

/** Общий контекст live-preview (не зависит от конкретного виджета). */
interface LiveBase {
  sourcePath: string;
  env: Record<string, unknown>;
  /** `JSON.stringify(env)` — для дешёвого сравнения виджетов. */
  envKey: string;
  noteText: string;
  /** Термины `{index}` — перерисовка указателя при их изменении. */
  termsKey: string;
  citedKeys: string[];
  cslStyle: string;
  bibPath: string;
}

/* ────────────────────────── блочный виджет (общий) ────────────────────────── */

interface BlockOptions {
  /** Позиция начала исходника — куда встаёт курсор по клику на подпись. */
  from: number;
  /** Подпись конструкции в правом верхнем углу. */
  label: string;
  /** Подпись + содержимое: при изменении виджет пересоздаётся. */
  signature: string;
  /** Блок «съедает» события: содержимое интерактивно, правка — по подписи. */
  interactive?: boolean;
  /** Подсветить блок предупреждением (напр. ложное условие `{if}`/`{only}`). */
  warn?: boolean;
  /** Наполняет контейнер; асинхронный вариант поддерживается. */
  fill: (content: HTMLElement, view: EditorView) => void | Promise<void>;
  /** Строка объявления метки по её имени — для перехода по ссылке в содержимом. */
  resolveLabelLine?: (label: string) => number | null;
  teardown?: () => void;
}

class BlockWidget extends WidgetType {
  constructor(private opts: BlockOptions) {
    super();
  }

  eq(other: BlockWidget): boolean {
    return (
      other.opts.from === this.opts.from &&
      other.opts.label === this.opts.label &&
      other.opts.signature === this.opts.signature &&
      other.opts.warn === this.opts.warn
    );
  }

  toDOM(view: EditorView): HTMLElement {
    const doc = view.dom.ownerDocument;
    const wrapper = createDiv(doc);
    wrapper.className = "vl-block";
    if (this.opts.warn) wrapper.classList.add("vl-block-warn");

    const edit = createEl(doc, "button");
    edit.type = "button";
    edit.className = "vl-block-edit";
    edit.textContent = this.opts.label;
    edit.setAttribute("aria-label", `Перейти к исходнику: ${this.opts.label}`);
    edit.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      view.dispatch({ selection: { anchor: this.opts.from }, scrollIntoView: true });
      view.focus();
    });

    const content = createDiv(doc);
    content.className = "markdown-rendered vl-block-content";
    wrapper.append(edit, content);

    // Интерактивный блок (директива): клик по телу — правка исходника,
    // но ссылки и чекбоксы внутри работают как обычно.
    if (this.opts.interactive) {
      content.addEventListener("click", (ev) => {
        const target = ev.target as Element | null;
        // Ссылка-подпись внутри содержимого — переход к объявлению метки.
        const link = target?.closest?.("a[href^='#'], a.vl-xref") as HTMLAnchorElement | null;
        const href = link?.getAttribute("href") ?? "";
        const label = href.startsWith("#") ? href.slice(1) : "";
        if (label) {
          ev.preventDefault();
          ev.stopPropagation();
          this.jump(view, this.opts.resolveLabelLine?.(label) ?? null);
          return;
        }
        if (target?.closest?.("a, button, input, textarea, select, [contenteditable]")) return;
        // Выделяли текст внутри блока — не мешаем.
        const selection = content.ownerDocument.getSelection?.();
        if (selection && !selection.isCollapsed) return;
        ev.preventDefault();
        ev.stopPropagation();
        view.dispatch({ selection: { anchor: this.opts.from }, scrollIntoView: true });
        view.focus();
      });
    }

    try {
      const result = this.opts.fill(content, view);
      if (result && typeof result.then === "function") {
        void result
          .then(() => view.requestMeasure())
          .catch((e) => console.error("vl-markdown: блок не отрендерился", e));
      }
    } catch (e) {
      console.error("vl-markdown: блок не отрендерился", e);
    }
    return wrapper;
  }

  /** Переход к строке объявления метки (или в исходник блока, если её нет). */
  private jump(view: EditorView, line: number | null): void {
    const lines = view.state.doc.lines;
    const pos =
      line == null ? this.opts.from : view.state.doc.line(Math.min(Math.max(line, 0) + 1, lines)).from;
    view.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
    view.focus();
  }

  ignoreEvent(): boolean {
    return this.opts.interactive ?? false;
  }

  destroy(): void {
    this.opts.teardown?.();
  }
}

/* ───────────────────────────── фабрики виджетов ───────────────────────────── */

function pageBreakWidget(from: number): BlockWidget {
  return new BlockWidget({
    from,
    label: constructLabel("page-break"),
    signature: "page-break",
    fill: (content) => {
      const div = createDiv(content.ownerDocument);
      div.className = "vl-pagebreak";
      div.textContent = "разрыв страницы";
      content.appendChild(div);
    },
  });
}

function mathWidget(from: number, source: string): BlockWidget {
  return new BlockWidget({
    from,
    label: constructLabel("math"),
    signature: `math:${source}`,
    fill: (content) => {
      content.classList.add("vl-lp-math");
      try {
        content.appendChild(renderMath(source, true));
      } catch {
        const pre = createEl(content.ownerDocument, "pre");
        pre.textContent = source;
        content.appendChild(pre);
      }
    },
  });
}

/** Обработчики ролей для содержимого ячеек (те же подписи, что в Live Edit). */
function roleHandlers(
  labels: LabelMap
): Record<string, (target: string, doc: Document) => Node | null> {
  const make =
    (role: string) =>
    (target: string, doc: Document): Node =>
      htmlFragment(doc, roleInline(role, target, labels).html);
  return {
    ref: make("ref"),
    numref: make("numref"),
    term: make("term"),
    doc: make("doc"),
    cite: make("cite"),
    index: make("index"),
  };
}

/**
 * Дорисовывает ячейки таблицы: markdown рендерит Obsidian (внутри ячейки нужны
 * wikilinks, `==`, `#тег`), после чего по DOM проходят VL-шаги — ссылки-подписи,
 * роли, чипы. Внутри перекрытого виджетом диапазона инлайн-декорации CodeMirror
 * не видны, поэтому ячейки обрабатываем здесь.
 */
async function fillCells(
  content: HTMLElement,
  cells: string[],
  plugin: MarkdownVL,
  base: LiveBase,
  labels: LabelMap,
  md: MarkdownIt,
  options: { unwrapParagraph?: boolean } = {}
): Promise<void> {
  const app = plugin.app;
  const component = new Component();
  plugin.addChild(component);
  const roles = roleHandlers(labels);
  for (const placeholder of Array.from(content.querySelectorAll("[data-vl-cell]"))) {
    const index = Number(placeholder.getAttribute("data-vl-cell"));
    const text = cells[index] ?? "";
    const holder = createSpan(placeholder.ownerDocument);
    placeholder.replaceWith(holder);
    if (!text.trim()) continue;
    if (/^\s*:{3,}/m.test(text)) {
      // Вложенные `:::` Obsidian не разбирает — рендерим фенсы сами (как в секции).
      const lines = text.split("\n");
      applyFencesToSection(holder, { text, lineStart: 0, lineEnd: lines.length - 1 }, md, parseFenceBlocks);
    } else {
      try {
        await MarkdownRenderer.render(app, text, holder, base.sourcePath, component);
      } catch {
        holder.textContent = text;
        continue;
      }
    }
    // Одиночный абзац внутри ячейки таблицы лишний — переносим его содержимое.
    const only = holder.children.length === 1 ? holder.firstElementChild : null;
    if (options.unwrapParagraph && only?.tagName === "P") {
      holder.replaceChildren(...Array.from(only.childNodes));
    }
    unwrapBracketTags(holder);
    applyXrefs(holder, labels);
    applyRoles(holder, roles);
    applyChips(holder);
  }
}

function tableWidget(
  from: number,
  lines: string[],
  plugin: MarkdownVL,
  base: LiveBase,
  labels: LabelMap,
  md: MarkdownIt
): BlockWidget {
  // Ячейки рисуем сами: Obsidian в своём виджете таблицы перекрывает наши
  // декорации, из-за чего VL-разметка внутри ячеек не отображалась.
  const cells: string[] = [];
  const html =
    renderMmdTable(lines, {
      inline: (t) => {
        cells.push(t);
        return `<span data-vl-cell="${cells.length - 1}"></span>`;
      },
    }) ?? lines.join("\n");
  return new BlockWidget({
    from,
    label: constructLabel("table", { caption: tableCaption(lines) }),
    signature: `table:${lines.join("\n")}`,
    // Ссылки внутри ячеек должны кликаться, поэтому блок интерактивный.
    interactive: true,
    resolveLabelLine: (label) => resolveLabel(labels, label)?.line ?? null,
    fill: (content) => {
      content.classList.add("vl-lp-table");
      content.appendChild(htmlFragment(content.ownerDocument, html));
      return fillCells(content, cells, plugin, base, labels, md, { unwrapParagraph: true });
    },
  });
}

function gridTableWidget(from: number, html: string, raw: string): BlockWidget {
  return new BlockWidget({
    from,
    label: constructLabel("grid-table"),
    signature: `grid-table:${raw}`,
    fill: (content) => {
      content.classList.add("vl-lp-table");
      content.appendChild(htmlFragment(content.ownerDocument, html));
    },
  });
}

function columnsWidget(
  from: number,
  block: ColumnBlock,
  plugin: MarkdownVL,
  base: LiveBase,
  labels: LabelMap,
  md: MarkdownIt
): BlockWidget {
  const cells = block.items.map((item) => item.markdown);
  return new BlockWidget({
    from,
    label: constructLabel("columns", { cols: block.cols }),
    signature: `columns:${JSON.stringify(block)}`,
    interactive: true,
    resolveLabelLine: (label) => resolveLabel(labels, label)?.line ?? null,
    fill: (content) => {
      content.classList.add("vl-lp-columns");
      const doc = content.ownerDocument;
      const grid = createDiv(doc);
      grid.className = "vl-grid";
      grid.style.setProperty("--vl-cols", String(block.cols));
      // Ячейки наполняются ниже: рендер Obsidian + VL-шаги (как в таблицах).
      cells.forEach((_, index) => {
        const cell = createDiv(doc);
        cell.className = "vl-grid-item";
        const holder = createDiv(doc);
        holder.setAttribute("data-vl-cell", String(index));
        cell.appendChild(holder);
        grid.appendChild(cell);
      });
      content.appendChild(grid);
      return fillCells(content, cells, plugin, base, labels, md);
    },
  });
}

function fencedDivWidget(from: number, block: FenceBlock, md: MarkdownIt): BlockWidget {
  const info = block.node.info;
  const isPageBreak = info.classes.includes("page-break");
  return new BlockWidget({
    from,
    label: isPageBreak
      ? constructLabel("page-break-alias")
      : constructLabel("fenced-div", { classes: info.classes, id: info.id }),
    signature: `fenced-div:${JSON.stringify(block.node)}`,
    fill: (content) => {
      const doc = content.ownerDocument;
      for (const node of renderFenceNode(doc, block.node, md)) content.appendChild(node);
    },
  });
}

function defListWidget(from: number, range: DefListRange, md: MarkdownIt): BlockWidget {
  return new BlockWidget({
    from,
    label: constructLabel("def-list"),
    signature: `def-list:${range.term}\u0000${range.defs.join("\u0000")}`,
    fill: (content) => {
      const doc = content.ownerDocument;
      const dl = createEl(doc, "dl");
      dl.className = "vl-deflist";
      const dt = createEl(doc, "dt");
      dt.appendChild(htmlFragment(doc, renderInline(md, range.term)));
      dl.appendChild(dt);
      for (const def of range.defs) {
        const dd = createEl(doc, "dd");
        dd.appendChild(htmlFragment(doc, renderInline(md, def)));
        dl.appendChild(dd);
      }
      content.appendChild(dl);
    },
  });
}

function numlistItemWidget(
  from: number,
  item: NumlistItem,
  labels: LabelMap,
  md: MarkdownIt
): BlockWidget {
  return new BlockWidget({
    from,
    label: constructLabel("numlist"),
    signature: `numlist:${item.number}\u0000${item.level}\u0000${item.heading ?? ""}\u0000${item.text}`,
    fill: (content) => {
      const doc = content.ownerDocument;
      const tag = item.heading ? `h${item.heading}` : "div";
      const el = makeEl(doc, tag, { class: "vl-numlist-item" });
      if (item.heading) el.classList.add("vl-numlist-heading");
      el.setAttribute("data-level", String(item.level));
      el.style.setProperty("--vl-numlist-level", String(item.level));
      el.appendChild(makeEl(doc, "span", { class: "vl-numlist-num" }, `${item.number} `));
      el.appendChild(htmlFragment(doc, renderInline(md, item.text)));
      applyXrefs(el, labels); // скрыть `{#sec:…}`, отрисовать `[#sec:…]`
      content.appendChild(el);
    },
  });
}

function directiveWidget(
  plugin: MarkdownVL,
  req: DirectiveRequest,
  base: LiveBase,
  from: number
): BlockWidget {
  let component: Component | null = null;
  const conditional = req.name === "if" || req.name === "only";
  const falseCond = conditional && !resolveConditional(req.name, req.arg, req.options, base.env);
  const baseLabel = constructLabel("directive", { name: req.name, arg: req.arg });
  return new BlockWidget({
    from,
    label: falseCond ? `${baseLabel} · условие ложно` : baseLabel,
    warn: falseCond,
    signature: `directive:${JSON.stringify(req)}|${base.sourcePath}|${base.envKey}|${
      req.name === "index" ? base.termsKey : ""
    }`,
    // Содержимое директивы интерактивно (ссылки, чекбоксы), правка — по подписи.
    interactive: true,
    fill: (content) => {
      const app = plugin.app;
      const child = new Component();
      plugin.addChild(child);
      component = child;
      const ctx: DirectiveContext = {
        app,
        component: child,
        sourcePath: base.sourcePath,
        readFile: (name) => readEmbed(app, name, base.sourcePath),
        mode: "live",
        env: base.env,
        noteText: base.noteText,
        citedKeys: base.citedKeys,
        cslStyle: base.cslStyle,
        bibPath: base.bibPath,
      };
      return renderDirective(ctx, req, content);
    },
    teardown: () => {
      if (component) plugin.removeChild(component);
      component = null;
    },
  });
}

/**
 * Картинка с `data:`-URI, внутри которого вложение (`![[file]]`): Obsidian сам
 * вложение в URL не раскрывает и показывает «битую» картинку — раскрываем мы.
 */
class DataUriImageWidget extends WidgetType {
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
class ImageWidget extends WidgetType {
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
class InlineWidget extends WidgetType {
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

function isEditing(state: EditorState, from: number, to: number): boolean {
  return state.selection.ranges.some((r) => r.from <= to && r.to >= from);
}

/** HTML инлайн-роли (`{ref}`…``, `{term}`…`` …) и строка метки для перехода. */
function roleInline(role: string, target: string, labels: LabelMap): { html: string; line: number | null } {
  const simple = simpleRoleHtml(role, target);
  if (simple !== null) return { html: simple, line: null };

  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  const display = (m ? m[1].trim() || m[2].trim() : target).trim();
  const value = (m ? m[2].trim() : target).trim();

  if (REF_ROLE_NAMES.includes(role)) {
    const kind =
      role === "eq" ? "eq" : role.startsWith("prf") || role.startsWith("proof") ? "prf" : undefined;
    const info = resolveLabelKind(labels, value, kind);
    const text = info ? xrefText(info.kind, info.num) : display;
    return {
      html: `<a class="vl-xref${info ? "" : " vl-xref-missing"}">${escapeHtml(text)}</a>`,
      line: info?.line ?? null,
    };
  }
  if (CITE_ROLE_NAMES.includes(role)) {
    return { html: `<cite class="vl-cite" data-cite-key="${escapeHtml(value)}">${escapeHtml(display)}</cite>`, line: null };
  }

  switch (role) {
    case "term":
      return { html: `<span class="vl-term" data-term="${escapeHtml(value)}">${escapeHtml(display)}</span>`, line: null };
    case "doc":
      return { html: `<span class="vl-doc" data-doc="${escapeHtml(value)}">${escapeHtml(display)}</span>`, line: null };
    case "index":
      return {
        html: `<span class="vl-index-mark" id="vlidx-${escapeHtml(indexSlug(value))}" data-term="${escapeHtml(value)}">${escapeHtml(display)}</span>`,
        line: null,
      };
    case "math":
      try {
        return { html: renderMath(value, false).outerHTML, line: null };
      } catch {
        return { html: `<code class="vl-math-role">${escapeHtml(value)}</code>`, line: null };
      }
    default:
      return { html: escapeHtml(display), line: null };
  }
}

function buildBase(state: EditorState, plugin: MarkdownVL, text: string): LiveBase {
  const file = state.field(editorInfoField, false)?.file ?? null;
  const sourcePath = file?.path ?? "";
  const env: Record<string, unknown> = {};
  if (file) {
    const fm = plugin.app.metadataCache.getFileCache(file)?.frontmatter;
    if (fm) {
      for (const [k, v] of Object.entries(fm)) env[k] = v;
      if (fm.defines && typeof fm.defines === "object") Object.assign(env, fm.defines);
    }
  }
  Object.assign(env, parseDefines(plugin.settings.defines));
  return {
    sourcePath,
    env,
    envKey: JSON.stringify(env),
    noteText: text,
    termsKey: collectIndexTerms(text)
      .map((t) => t.term)
      .join("\u0000"),
    citedKeys: collectCitedKeys(text),
    cslStyle: plugin.settings.cslStyle,
    bibPath: plugin.settings.bibPath,
  };
}

/** Виджет для элемента плана (`liveplan.ts`). */
function widgetFor(
  plan: LiveBlockPlan,
  plugin: MarkdownVL,
  base: LiveBase,
  md: MarkdownIt,
  from: number,
  labels: LabelMap
): WidgetType {
  switch (plan.kind) {
    case "columns":
      return columnsWidget(from, plan.block, plugin, base, labels, md);
    case "math":
      return mathWidget(from, plan.content);
    case "fenced-div":
      return fencedDivWidget(from, plan.block, md);
    case "directive": {
      const req: DirectiveRequest = {
        name: plan.fence.name,
        arg: plan.fence.arg,
        options: plan.fence.options,
        body: plan.fence.body,
      };
      return directiveWidget(plugin, req, base, from);
    }
    case "table":
      return tableWidget(from, plan.lines, plugin, base, labels, md);
    case "grid-table":
      return gridTableWidget(from, plan.html, plan.raw);
    case "def-list":
      return defListWidget(from, plan.range, md);
    case "numlist":
      return numlistItemWidget(from, plan.item, labels, md);
    case "page-break":
      return pageBreakWidget(from);
  }
}

/** Результат разбора заметки: от курсора не зависит — кэшируется по тексту. */
interface ParsedNote {
  key: string;
  base: LiveBase;
  labels: LabelMap;
  plans: LiveBlockPlan[];
}

let parsedNote: ParsedNote | null = null;

/**
 * Разбор заметки (окружение, метки, план блоков) — самая дорогая часть `build()`.
 * Зависит только от текста, настроек и файла, поэтому кэшируется: при движении
 * курсора берём готовый результат и лишь пересобираем декорации.
 */
function parseNote(state: EditorState, plugin: MarkdownVL, md: MarkdownIt, text: string): ParsedNote {
  const file = state.field(editorInfoField, false)?.file ?? null;
  const key = `${file?.path ?? ""}\u0000${JSON.stringify(plugin.settings)}\u0000${text}`;
  if (parsedNote?.key === key) return parsedNote;
  const base = buildBase(state, plugin, text);
  parsedNote = {
    key,
    base,
    // `true` — метки с номерами строк: нужны для перехода по ссылке.
    labels: plugin.settings.enableXrefs
      ? collectLabelsWithNumlist(text, true)
      : new Map<string, LabelInfo>(),
    plans: planLiveBlocks(text, plugin.settings, { inline: (t) => renderInline(md, t) }),
  };
  return parsedNote;
}

function build(state: EditorState, plugin: MarkdownVL, md: MarkdownIt): DecorationSet {
  const ranges: ReturnType<Decoration["range"]>[] = [];
  if (!state.field(editorLivePreviewField, false)) return Decoration.set(ranges, true);

  const s = plugin.settings;
  const doc = state.doc;
  const text = doc.toString();
  const { base, labels, plans } = parseNote(state, plugin, md, text);

  const covered = new Set<number>();
  for (const plan of plans) {
    const from = doc.line(plan.startLine + 1).from;
    const to = doc.line(plan.endLine + 1).to;
    // Курсор внутри блока — показываем исходник (виджет не строим).
    if (isEditing(state, from, to)) continue;
    ranges.push(
      Decoration.replace({ block: true, widget: widgetFor(plan, plugin, base, md, from, labels) }).range(
        from,
        to
      )
    );
    for (let ln = plan.startLine + 1; ln <= plan.endLine + 1; ln++) covered.add(ln);
  }

  let inCode = false;
  for (let i = 1; i <= doc.lines; i++) {
    if (covered.has(i)) continue;
    const line = doc.line(i);
    const t = line.text;

    if (CODE_FENCE_RE.test(t)) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;

    const editing = isEditing(state, line.from, line.to);
    // Примеры внутри инлайн-кода не подсвечиваем (`{{ key }}`, `{#id}`, `:::`).
    const codeSpans = inlineCodeRanges(t);
    const insideCode = (pos: number, len: number): boolean =>
      codeSpans.some(([a, b]) => pos < b && pos + len > a);

    // Директива `:::{numlist}` — служебная строка: скрываем целиком.
    if (!editing && isNumlistDirectiveText(t)) {
      const end = i < doc.lines ? doc.line(i + 1).from : line.to;
      ranges.push(Decoration.replace({}).range(line.from, end));
      continue;
    }

    // Фенс-линии `:::` — слабая разметка (вне курсора).
    if (!editing && FENCE_RE.test(t)) {
      ranges.push(Decoration.mark({ class: "vl-cm-fence" }).range(line.from, line.to));
    }

    // Атрибуты `{#id}`/`{.class}`/`{-}` и `^blockref` — слабая разметка вне курсора.
    if (s.enableXrefs && !editing) {
      ATTR_RE.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = ATTR_RE.exec(t))) {
        if (insideCode(m.index, m[0].length)) continue;
        ranges.push(
          Decoration.mark({ class: "vl-cm-attr" }).range(line.from + m.index, line.from + m.index + m[0].length)
        );
      }
      const ref = BLOCKREF_RE.exec(t);
      if (ref && !insideCode(ref.index, t.length - ref.index)) {
        ranges.push(Decoration.mark({ class: "vl-cm-attr" }).range(line.from + ref.index, line.from + t.length));
      }
    }

    if (!editing) {
      CHIP_RE.lastIndex = 0;
      let c: RegExpExecArray | null;
      while ((c = CHIP_RE.exec(t))) {
        if (insideCode(c.index, c[0].length)) continue;
        // Известный ключ — раскрываем значение (как в Preview, §12.5).
        const sub = resolveSubstitutions(c[0], base.env);
        if (sub !== c[0]) {
          ranges.push(
            Decoration.replace({
              widget: new InlineWidget(renderInline(md, sub), line.from + c.index, null, c[0]),
            }).range(line.from + c.index, line.from + c.index + c[0].length)
          );
          continue;
        }
        ranges.push(
          Decoration.mark({ class: "vl-cm-chip" }).range(line.from + c.index, line.from + c.index + c[0].length)
        );
      }
      // Алиасы `{page}`… — та же подсветка, что `{{ … }}`.
      CHIP_ALIAS_RE.lastIndex = 0;
      while ((c = CHIP_ALIAS_RE.exec(t))) {
        if (insideCode(c.index, c[0].length)) continue;
        ranges.push(
          Decoration.mark({ class: "vl-cm-chip" }).range(line.from + c.index, line.from + c.index + c[0].length)
        );
      }

      // Опции директив `:key: value` — слабая разметка.
      const opt = OPT_RE.exec(t);
      if (opt) {
        const start = line.from + opt.index + opt[0].indexOf(opt[1]);
        ranges.push(Decoration.mark({ class: "vl-cm-opt" }).range(start, start + opt[1].length));
      }

      // Картинки с data-URI и вложением внутри (иначе Obsidian рисует «битую»).
      DATA_URI_RE.lastIndex = 0;
      let du: RegExpExecArray | null;
      while ((du = DATA_URI_RE.exec(t))) {
        if (insideCode(du.index, du[0].length)) continue;
        ranges.push(
          Decoration.replace({
            widget: new DataUriImageWidget(du[1], du[2], (name) =>
              readEmbed(plugin.app, name, base.sourcePath)
            ),
          }).range(line.from + du.index, line.from + du.index + du[0].length)
        );
      }

      // Картинки `![alt](url){attrs}` — подпись из alt и атрибуты (как в Preview).
      IMAGE_RE.lastIndex = 0;
      let im: RegExpExecArray | null;
      while ((im = IMAGE_RE.exec(t))) {
        if (insideCode(im.index, im[0].length)) continue;
        if (im[2].startsWith("data:")) continue; // data-URI — отдельный виджет
        ranges.push(
          Decoration.replace({
            widget: new ImageWidget(plugin, base.sourcePath, im[1], im[2], im[3] ?? ""),
          }).range(line.from + im.index, line.from + im.index + im[0].length)
        );
      }

      // Инлайн-роли `{ref}`…`` и ссылки `[#kind:label]` — рендерятся.
      if (s.enableXrefs) {
        for (const x of xrefMatches(t)) {
          const key = x[1].replace(/\s+/g, ""); // пробелы внутри метки не значимы
          const info = resolveLabel(labels, key);
          const text = info ? xrefText(info.kind, info.num) : key;
          const html = `<a class="vl-xref${info ? "" : " vl-xref-missing"}">${escapeHtml(text)}</a>`;
          ranges.push(
            Decoration.replace({
              widget: new InlineWidget(html, line.from + x.index, info?.line ?? null, x[0]),
            }).range(line.from + x.index, line.from + x.index + x[0].length)
          );
        }
        for (const r of roleMatches(t)) {
          const rendered = roleInline(r[1], r[2], labels);
          ranges.push(
            Decoration.replace({
              widget: new InlineWidget(rendered.html, line.from + r.index, rendered.line, r[0]),
            }).range(line.from + r.index, line.from + r.index + r[0].length)
          );
        }
      }
    }
  }

  return Decoration.set(ranges, true);
}

/**
 * Сворачивание `:::`-блоков: диапазон от строки открытия до строки закрытия
 * (вложенность — по числу двоеточий). Логику даёт `parseFenceBlocks`.
 */
function foldingExtension(): Extension {
  return foldService.of((state, lineStart) => {
    const line = state.doc.lineAt(lineStart);
    const block = parseFenceBlocks(state.doc.toString()).find(
      (b) => state.doc.line(b.startLine + 1).from === line.from
    );
    if (!block || block.endLine <= block.startLine) return null;
    return { from: line.to, to: state.doc.line(block.endLine + 1).to };
  });
}

export function livePreviewExtension(plugin: MarkdownVL): Extension {
  const extensions: Extension[] = [livePreviewField(plugin), scrollPreserveExtension()];
  try {
    extensions.push(foldingExtension());
  } catch (e) {
    console.error("vl-markdown: сворачивание `:::` недоступно", e);
  }
  return extensions;
}

/**
 * Поле разметки Live Preview (StateField). Вынесено отдельно от
 * `livePreviewExtension`, чтобы его можно было проверять стендом
 * (`scripts/stand-live.mjs`) без DOM и ViewPlugin.
 */
export function livePreviewField(plugin: MarkdownVL): StateField<DecorationSet> {
  const md = createVLMarkdown();
  return StateField.define<DecorationSet>({
    create: (state) => build(state, plugin, md),
    update: (value, tr) =>
      tr.docChanged || tr.selection || tr.reconfigured ? build(tr.state, plugin, md) : value,
    // highest — чтобы виджеты таблиц перекрывали нативный рендер Obsidian.
    provide: (f) => Prec.highest(EditorView.decorations.from(f)),
  });
}

/**
 * При переключении Live Preview ↔ Source держим текст на месте: снимок
 * прокрутки (по позиции курсора) восстанавливается после смены режима.
 */
function scrollPreserveExtension(): Extension {
  return ViewPlugin.fromClass(
    class {
      private live: boolean;
      private snapshot: ReturnType<EditorView["scrollSnapshot"]> | null = null;

      constructor(view: EditorView) {
        this.live = view.state.field(editorLivePreviewField, false) ?? false;
      }

      update(u: ViewUpdate) {
        try {
          this.snapshot = u.view.scrollSnapshot();
        } catch {
          this.snapshot = null;
        }
        const live = u.state.field(editorLivePreviewField, false) ?? false;
        if (live === this.live) return;
        this.live = live;
        const snap = this.snapshot;
        if (!snap) return;
        const view = u.view;
        // Вне цикла обновления: восстанавливаем прокрутку после перерисовки.
        window.requestAnimationFrame(() => {
          try {
            view.dispatch({ effects: snap });
          } catch {
            /* ignore */
          }
        });
      }
    }
  );
}
