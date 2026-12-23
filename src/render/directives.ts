/**
 * Рендеринг MyST-директив в reading view / live preview (нужен Obsidian API).
 *
 * Директива ```` ```{name} ARG ```` превращается в канонический вид:
 * выноска → callout (`> [!type]`), `{figure}` → `<figure>`, `{glossary}` →
 * `<dl>`, `{table}`/`{list-table}`/`{code-block}` → markdown, `{only}`/`{if}` →
 * условный блок (в reading — скрывается при ложном условии), `{index}` →
 * список терминов, `{bibliography}` → список литературы, `{review-comment}` —
 * врезка (в reading скрыта). Директивы-источники (`{openapi}`, …) → плейсхолдер.
 */

import type { App, Component } from "obsidian";
import { MarkdownRenderer } from "obsidian";

import { chipBlock } from "./chips";
import { buildBibliography, parseBib } from "./citations";
import { buildIndexListFromTerms } from "./index-term";
import { findBlockByRef, findSectionByLabel, parseBlockEmbedTarget } from "./embeds";
import {
  admonitionTitle,
  admonitionType,
  ADMONITION_NAMES,
  collectIndexTerms,
  glossaryEntries,
  listTableToMarkdown,
  parseDirectiveOptions,
  quoteMarkdown,
  resolveConditional,
  truthy,
  type DirectiveOptions,
} from "./myst";

import { parseBlockquote } from "./blockquote";
import { numberedCodeHtml, parseLineSpec } from "./code-block";
import { csvTableHtml, parseCsv, resolveDelim, type CsvParseOptions } from "./csv";
import { collectHeadings, tocMarkdown } from "./toc";
import { createDiv, createEl, createSpan, htmlFragment, makeEl } from "../util";

export type FileReader = (name: string) => Promise<string | null>;

export interface DirectiveRequest {
  name: string;
  arg: string;
  options: DirectiveOptions;
  body: string;
}

export interface DirectiveContext {
  app: App;
  component: Component;
  sourcePath: string;
  /** Читает текстовый файл vault (include/literalinclude/bibliography). */
  readFile: FileReader;
  /** `reading` — скрывать ложные условия/рецензии; `live` — показывать всё. */
  mode: "reading" | "live";
  /** Контекст условий и подстановок (frontmatter + defines). */
  env: Record<string, unknown>;
  /** Исходник заметки — для `{index}`. */
  noteText: string;
  /** Ключи `{cite}` в порядке появления (для `{bibliography}`). */
  citedKeys: string[];
  cslStyle: string;
  bibPath: string;
}

function render(ctx: DirectiveContext, target: HTMLElement, markdown: string): Promise<void> {
  return MarkdownRenderer.render(ctx.app, markdown, target, ctx.sourcePath, ctx.component);
}

/** Плейсхолдер директивы-источника (данных в Obsidian нет). */
function sourceBlock(doc: Document, name: string, arg: string): HTMLElement {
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

async function renderFigure(ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement): Promise<void> {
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

async function renderBibliography(ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement): Promise<void> {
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

function renderIndex(ctx: DirectiveContext, target: HTMLElement): void {
  const list = buildIndexListFromTerms(target.ownerDocument, collectIndexTerms(ctx.noteText));
  if (list) target.appendChild(list);
}

const TOC_NAMES = new Set(["toc", "tableofcontents", "table-of-contents", "toctree", "contents"]);

/** `{blockquote}`/`{epigraph}`/`{pull-quote}`: цитата + атрибуция. */
async function renderBlockquote(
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
async function renderAside(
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
async function renderCodeBlock(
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
function renderCsvTable(req: DirectiveRequest, target: HTMLElement): void {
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
async function renderToc(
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
async function renderDropdown(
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
async function renderEmbed(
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

/** Рендерит директиву в `target`. Неизвестные/без данных → чип. */
export async function renderDirective(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement
): Promise<void> {
  const doc = target.ownerDocument;
  const { name, arg, options, body } = req;

  if (name === "math") {
    await render(ctx, target, `$$\n${body.trim()}\n$$`);
    return;
  }

  if (ADMONITION_NAMES.has(name)) {
    const title = admonitionTitle(name, arg);
    if ((options.class ?? "").split(/\s+/).includes("dropdown")) {
      await renderDropdown(ctx, req, target, title);
      return;
    }
    const type = admonitionType(name, options);
    const head = title ? `> [!${type}] ${title}\n` : `> [!${type}]\n`;
    await render(ctx, target, head + quoteMarkdown(body));
    return;
  }

  if (name === "only" || name === "if") {
    if (!resolveConditional(name, arg, options, ctx.env) && ctx.mode === "reading") return;
    if (body.trim()) await render(ctx, target, body);
    return;
  }

  if (name === "table" || name === "list-table") {
    const caption = (arg || options.caption || "").trim();
    const decl = options.name ? `{#tbl:${options.name}}` : "";
    const capLine = `${caption} ${decl}`.trim();
    let md = body;
    if (name === "list-table") {
      const table = listTableToMarkdown(body, Number(options["header-rows"] || 0));
      if (!table) {
        target.appendChild(chipBlock(doc, name, arg));
        return;
      }
      md = table;
    }
    await render(ctx, target, (capLine ? capLine + "\n\n" : "") + md);
    return;
  }

  if (name === "code-block" || name === "code" || name === "code-cell" || name === "sourcecode") {
    await renderCodeBlock(ctx, req, target);
    return;
  }

  if (name === "figure" || name === "image") {
    await renderFigure(ctx, req, target);
    return;
  }

  if (name === "margin") {
    // Вынос блока на боковое поле (узкая колонка сбоку).
    const box = createDiv(doc);
    box.className = "vl-margin";
    target.appendChild(box);
    if (body.trim()) await render(ctx, box, body);
    return;
  }

  if (name === "glossary") {
    const dl = createEl(doc, "dl");
    dl.className = "myst-glossary";
    for (const { term, defs } of glossaryEntries(body)) {
      const dt = createEl(doc, "dt");
      dt.textContent = term;
      dl.appendChild(dt);
      const dd = createEl(doc, "dd");
      dd.textContent = defs.join(" ");
      dl.appendChild(dd);
    }
    target.appendChild(dl);
    return;
  }

  if (name === "appendix") {
    const section = createEl(doc, "section");
    section.className = "myst-appendix";
    const heading = createEl(doc, "h1");
    heading.textContent = arg ? `Приложение ${arg}` : "Приложение";
    section.appendChild(heading);
    target.appendChild(section);
    if (body.trim()) await render(ctx, section, body);
    return;
  }

  if (name === "review-comment") {
    // VaultLine без `--review` блок удаляет; в live edit показываем врезку (её видно и можно править).
    if (ctx.mode === "reading") return;
    const box = createDiv(doc);
    box.className = "myst-review-comment";
    if (arg.trim()) {
      const title = createDiv(doc);
      title.className = "myst-review-comment-author";
      title.textContent = `Рецензия: ${arg.trim()}`;
      box.appendChild(title);
    }
    target.appendChild(box);
    if (body.trim()) await render(ctx, box, body);
    return;
  }

  if (name === "include" || name === "literalinclude") {
    const file = (arg || options.file || "").trim();
    const raw = file ? await ctx.readFile(file) : null;
    if (raw == null) {
      target.appendChild(chipBlock(doc, name, file));
      return;
    }
    const content = raw.replace(/\r\n?/g, "\n").replace(/^\n+/, "").replace(/\n+$/, "");
    if (name === "literalinclude") {
      const lang = (options.language || "text").trim();
      await render(ctx, target, "```" + lang + "\n" + content + "\n```");
    } else {
      await render(ctx, target, content);
    }
    return;
  }

  if (name === "index") {
    renderIndex(ctx, target);
    return;
  }

  if (name === "bibliography") {
    await renderBibliography(ctx, req, target);
    return;
  }

  if (name === "blockquote" || name === "epigraph" || name === "pull-quote") {
    await renderBlockquote(ctx, req, target, name);
    return;
  }

  if (name === "aside" || name === "sidebar" || name === "topic") {
    await renderAside(ctx, req, target, name);
    return;
  }

  if (name === "mermaid") {
    const label = (options.name || options.label || "").trim();
    const wrap = makeEl(doc, "div", { class: "vl-mermaid" });
    if (label) wrap.id = label;
    target.appendChild(wrap);
    await render(ctx, wrap, "```mermaid\n" + body.replace(/\n$/, "") + "\n```");
    return;
  }

  if (name === "csv-table") {
    renderCsvTable(req, target);
    return;
  }

  if (TOC_NAMES.has(name)) {
    await renderToc(ctx, req, target);
    return;
  }

  if (name === "dropdown") {
    await renderDropdown(ctx, req, target, req.arg.trim() || (options.title ?? "").trim());
    return;
  }

  if (name === "embed") {
    await renderEmbed(ctx, req, target);
    return;
  }

  // `{openapi}`/`{jsonschema}`/… — данных нет, но показываем саму конструкцию.
  target.appendChild(sourceBlock(doc, name, arg));
}

export { parseDirectiveOptions };
