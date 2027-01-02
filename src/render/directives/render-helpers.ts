/**
 * Рендер-хелперы директив (Obsidian). Вынесены из `directives.ts`,
 * чтобы диспетчер оставался тонким.
 */

import { chipBlock } from "../chips";
import { buildBibliography, parseBib } from "../citations";
import { buildIndexListFromTerms } from "../index-term";
import { findBlockByRef, findSectionByLabel, parseBlockEmbedTarget } from "../embeds";
import {
  collectIndexTerms,
  truthy,
  type DirectiveOptions,
} from "../myst";
import { parseBlockquote } from "../blockquote";
import { numberedCodeHtml, parseLineSpec } from "../code-block";
import { csvTableHtml, parseCsv, resolveDelim, type CsvParseOptions } from "../csv";
import { collectHeadings, tocMarkdown } from "../toc";
import { createDiv, createEl, createSpan, htmlFragment, makeEl } from "../../util";

import { render } from "./render";
import type { DirectiveContext, DirectiveRequest } from "./types";

/** Плейсхолдер директивы-источника (данных в Obsidian нет). */
export function sourceBlock(doc: Document, name: string, arg: string): HTMLElement {
  const box = createDiv(doc);
  box.className = "vl-source-directive";
  const label = createSpan(doc);
  label.className = "vl-source-directive-name";
  label.textContent = `{${name}}`;
  box.appendChild(label);
  if (arg) {
    const value = createSpan(doc);
    value.className = "vl-source-directive-arg";
    value.textContent = arg;
    box.appendChild(value);
  }
  const note = createSpan(doc);
  note.className = "vl-source-directive-note";
  note.textContent = "раскрывается при сборке VaultLine";
  box.appendChild(note);
  return box;
}

export async function renderFigure(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement
): Promise<void> {
  const doc = target.ownerDocument;
  const url = (req.arg || req.options.file || "").trim();
  const alt = req.options.alt || "";
  const caption = req.body.trim();
  const name = req.options.name || req.options.label || "";
  // `:align: left|right` — обтекание текстом (`float`); `center` и прочее — выравнивание.
  const align = (req.options.align || "").toLowerCase();
  const width = req.options.width || "";
  const figclass = (req.options.figclass || "").trim();

  const figure = createEl(doc, "figure");
  figure.className = "myst-figure";
  if (align) figure.classList.add(`align-${align}`);
  for (const cls of figclass.split(/\s+/)) if (cls) figure.classList.add(cls);
  if (name) figure.id = name;

  const holder = createDiv(doc);
  await render(ctx, holder, `![${alt}](${url})`);
  const img = holder.querySelector("img");
  if (img) {
    if (width) (img as HTMLElement).style.width = width;
    figure.appendChild(img);
  }
  if (caption) {
    const cap = createEl(doc, "figcaption");
    cap.textContent = caption;
    figure.appendChild(cap);
  }
  target.appendChild(figure);
}

export async function renderBibliography(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement
): Promise<void> {
  const doc = target.ownerDocument;
  const path = (req.arg || req.options.path || req.options.file || ctx.bibPath || "").trim();
  const text = path ? await ctx.readFile(path) : null;
  if (text == null) {
    target.appendChild(chipBlock(doc, "bibliography", path));
    return;
  }
  const style = (req.options.style || ctx.cslStyle || "numeric").toLowerCase();
  const state = {
    style: style.startsWith("author") ? ("author-date" as const) : ("numeric" as const),
    entries: parseBib(text),
    order: new Map(ctx.citedKeys.map((k, i) => [k, i + 1])),
  };
  const keys = ctx.citedKeys.length ? ctx.citedKeys : [...state.entries.keys()];
  const list = buildBibliography(state, keys, doc);
  if (list) target.appendChild(list);
  else target.appendChild(chipBlock(doc, "bibliography", path));
}

export function renderIndex(ctx: DirectiveContext, target: HTMLElement): void {
  const list = buildIndexListFromTerms(target.ownerDocument, collectIndexTerms(ctx.noteText));
  if (list) target.appendChild(list);
}

export const TOC_NAMES = new Set([
  "toc",
  "tableofcontents",
  "table-of-contents",
  "toctree",
  "contents",
]);

/** `{blockquote}`/`{epigraph}`/`{pull-quote}`: цитата + атрибуция. */
export async function renderBlockquote(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement,
  name: string
): Promise<void> {
  const doc = target.ownerDocument;
  const { body, attribution } = parseBlockquote(req.body);
  const o = req.options;
  const extra = [attribution, o.source, o.page, o.url]
    .map((s) => (s ?? "").trim())
    .filter(Boolean)
    .join(" · ");
  const cls = ["vl-blockquote", name !== "blockquote" ? `vl-${name}` : "", (o.class ?? "").trim()]
    .filter(Boolean)
    .join(" ");
  const bq = makeEl(doc, "blockquote", { class: cls });
  const label = (o.name || o.label || "").trim();
  if (label) bq.id = label;
  target.appendChild(bq);
  if (body) await render(ctx, bq, body);
  if (extra) bq.appendChild(makeEl(doc, "footer", { class: "vl-attribution" }, extra));
}

/** `{aside}`/`{sidebar}`/`{topic}`: боковой блок с необязательным заголовком. */
export async function renderAside(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement,
  name: string
): Promise<void> {
  const doc = target.ownerDocument;
  const o = req.options;
  const cls = ["vl-aside", name !== "aside" ? `vl-aside-${name}` : "", (o.class ?? "").trim()]
    .filter(Boolean)
    .join(" ");
  const el = makeEl(doc, "aside", { class: cls });
  const label = (o.name || o.label || "").trim();
  if (label) el.id = label;
  const title = req.arg.trim() || (o.title ?? "").trim();
  if (title) el.appendChild(makeEl(doc, "div", { class: "vl-aside-title" }, title));
  target.appendChild(el);
  if (req.body.trim()) await render(ctx, el, req.body);
}

/** `{code}`/`{code-block}`/`{sourcecode}`/`{code-cell}`: листинг с опциями. */
export async function renderCodeBlock(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement
): Promise<void> {
  const doc = target.ownerDocument;
  const o = req.options;
  const lang = (req.arg || o.language || "text").trim();
  const caption = (o.caption || "").trim();
  const filename = o.filename && o.filename.trim() !== "false" ? o.filename.trim() : "";
  const label = (o.name || o.label || "").trim();
  const cls = (o.class || "").trim();
  const startRaw = (o["lineno-start"] || o["number-lines"] || "").trim();
  const linenos = truthy(o.linenos) || /^\d+$/.test(startRaw);
  const startN = Number.parseInt(startRaw, 10);
  const start = Number.isFinite(startN) && startN > 0 ? startN : 1;
  const emphasize = o["emphasize-lines"] ? parseLineSpec(o["emphasize-lines"]) : new Set<number>();

  if (linenos) {
    const wrap = makeEl(doc, "figure", { class: "vl-code" });
    if (label) wrap.id = label;
    const capText = caption || filename;
    if (capText) wrap.appendChild(makeEl(doc, "figcaption", { class: "vl-code-caption" }, capText));
    wrap.appendChild(htmlFragment(doc, numberedCodeHtml(req.body, start, emphasize, cls)));
    target.appendChild(wrap);
    return;
  }

  const decl = label ? `{#lst:${label}}` : "";
  const capLine = [caption, filename ? `\`${filename}\`` : "", decl].filter(Boolean).join(" ");
  const md =
    (capLine ? capLine + "\n\n" : "") + "```" + lang + "\n" + req.body.replace(/\n$/, "") + "\n```";
  await render(ctx, target, md);
}

/** `{csv-table}`: таблица из CSV. */
export function renderCsvTable(req: DirectiveRequest, target: HTMLElement): void {
  const doc = target.ownerDocument;
  const o = req.options;
  const parseOpts: CsvParseOptions = {
    delim: resolveDelim(o.delim || ","),
    quote: (o.quote || '"')[0],
    escape: (o.escape || '"')[0],
    keepspace: truthy(o.keepspace),
  };
  let rows = parseCsv(req.body, parseOpts);
  if (o.header) rows = [...parseCsv(o.header, parseOpts), ...rows];
  const headerRows = Number.parseInt(o["header-rows"] || "0", 10) || 0;
  const html = csvTableHtml(rows, {
    headerRows,
    align: (o.align || "").trim().toLowerCase(),
    caption: req.arg.trim(),
    label: (o.name || o.label || "").trim(),
    cls: (o.class || "").trim(),
  });
  if (!html) {
    target.appendChild(chipBlock(doc, "csv-table", req.arg));
    return;
  }
  target.appendChild(htmlFragment(doc, html));
}

/** `{toc}`/`{toctree}`/…: оглавление по заголовкам заметки (page/section). */
export async function renderToc(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement
): Promise<void> {
  const doc = target.ownerDocument;
  const o = req.options;
  const kind = (o.context || o.kind || "page").trim().toLowerCase();
  const nav = makeEl(doc, "div", { class: "vl-toc" });
  const title = req.arg.trim() || (o.title ?? "").trim();
  if (title) nav.appendChild(makeEl(doc, "div", { class: "vl-toc-title" }, title));
  target.appendChild(nav);
  if (kind === "project" || kind === "children") {
    nav.appendChild(sourceBlock(doc, "toc", kind));
    return;
  }
  const depth = Number.parseInt(o.depth || o.maxdepth || "3", 10) || 3;
  const md = tocMarkdown(collectHeadings(ctx.noteText), depth);
  if (md) await render(ctx, nav, md);
  else nav.appendChild(sourceBlock(doc, "toc", kind));
}

/** `{dropdown}` и admonition с `:class: dropdown`: `<details>`/`<summary>`. */
export async function renderDropdown(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement,
  title: string
): Promise<void> {
  const doc = target.ownerDocument;
  const o = req.options;
  const cls = ["vl-dropdown", (o.class ?? "").trim()].filter(Boolean).join(" ");
  const details = makeEl(doc, "details", { class: cls });
  if (truthy(o.open)) details.setAttribute("open", "");
  const label = (o.name || o.label || "").trim();
  if (label) details.id = label;
  details.appendChild(makeEl(doc, "summary", { class: "vl-dropdown-summary" }, title || "Подробнее"));
  target.appendChild(details);
  if (req.body.trim()) await render(ctx, details, req.body);
}

/**
 * `{embed}` — трансклюзия узла. В просмотрщике разрешаем то, что можно разрешить
 * локально: блок `^id` (`Note#^id` / `#^id`) и секцию по метке (`sec:label`,
 * `(label)=`). Прочее (узлы проекта) — плейсхолдер сборки.
 */
export async function renderEmbed(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement
): Promise<void> {
  const doc = target.ownerDocument;
  const o = req.options;
  const arg = req.arg.trim();
  const wrap = makeEl(doc, "div", { class: "vl-embed" });
  const label = (o.name || o.label || "").trim();
  if (label) wrap.id = label;

  const block = parseBlockEmbedTarget(arg);
  if (block) {
    let text = ctx.noteText;
    if (block.note) {
      const read = await ctx.readFile(block.note);
      if (read != null) text = read;
    }
    const found = findBlockByRef(text, block.id);
    if (found != null) {
      target.appendChild(wrap);
      await render(ctx, wrap, found);
      return;
    }
  }

  const section = findSectionByLabel(ctx.noteText, arg);
  if (section) {
    target.appendChild(wrap);
    await render(ctx, wrap, section);
    return;
  }

  target.appendChild(sourceBlock(doc, "embed", arg));
}

export type { DirectiveOptions };
