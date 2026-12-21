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
  type DirectiveOptions,
} from "./myst";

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
  const box = doc.createElement("div");
  box.className = "vl-source-directive";
  const label = doc.createElement("span");
  label.className = "vl-source-directive-name";
  label.textContent = `{${name}}`;
  box.appendChild(label);
  if (arg) {
    const value = doc.createElement("span");
    value.className = "vl-source-directive-arg";
    value.textContent = arg;
    box.appendChild(value);
  }
  const note = doc.createElement("span");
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

  const figure = doc.createElement("figure");
  figure.className = "myst-figure";
  if (align) figure.classList.add(`align-${align}`);
  for (const cls of figclass.split(/\s+/)) if (cls) figure.classList.add(cls);
  if (name) figure.id = name;

  const holder = doc.createElement("div");
  await render(ctx, holder, `![${alt}](${url})`);
  const img = holder.querySelector("img");
  if (img) {
    if (width) (img as HTMLElement).style.width = width;
    figure.appendChild(img);
  }
  if (caption) {
    const cap = doc.createElement("figcaption");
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
    const type = admonitionType(name, options);
    const title = admonitionTitle(name, arg);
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

  if (name === "code-block" || name === "code" || name === "code-cell") {
    const lang = (arg || options.language || "text").trim();
    const caption = (options.caption || "").trim();
    const decl = options.name ? `{#lst:${options.name}}` : "";
    const capLine = `${caption} ${decl}`.trim();
    const md = (capLine ? capLine + "\n\n" : "") + "```" + lang + "\n" + body.replace(/\n$/, "") + "\n```";
    await render(ctx, target, md);
    return;
  }

  if (name === "figure" || name === "image") {
    await renderFigure(ctx, req, target);
    return;
  }

  if (name === "margin") {
    // Вынос блока на боковое поле (узкая колонка сбоку).
    const box = doc.createElement("div");
    box.className = "vl-margin";
    target.appendChild(box);
    if (body.trim()) await render(ctx, box, body);
    return;
  }

  if (name === "glossary") {
    const dl = doc.createElement("dl");
    dl.className = "myst-glossary";
    for (const { term, defs } of glossaryEntries(body)) {
      const dt = doc.createElement("dt");
      dt.textContent = term;
      dl.appendChild(dt);
      const dd = doc.createElement("dd");
      dd.textContent = defs.join(" ");
      dl.appendChild(dd);
    }
    target.appendChild(dl);
    return;
  }

  if (name === "appendix") {
    const section = doc.createElement("section");
    section.className = "myst-appendix";
    const heading = doc.createElement("h1");
    heading.textContent = arg ? `Приложение ${arg}` : "Приложение";
    section.appendChild(heading);
    target.appendChild(section);
    if (body.trim()) await render(ctx, section, body);
    return;
  }

  if (name === "review-comment") {
    // VaultLine без `--review` блок удаляет; в live edit показываем врезку (её видно и можно править).
    if (ctx.mode === "reading") return;
    const box = doc.createElement("div");
    box.className = "myst-review-comment";
    if (arg.trim()) {
      const title = doc.createElement("div");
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

  // `{openapi}`/`{jsonschema}`/… — данных нет, но показываем саму конструкцию.
  target.appendChild(sourceBlock(doc, name, arg));
}

export { parseDirectiveOptions };
