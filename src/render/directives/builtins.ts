/** Саморегистрация встроенных директив (обработчики — из render-helpers). */

import { chipBlock } from "../chips";
import { registerDirective } from "../directive-registry";
import { markFillPage } from "../page-format";
import { PLACEHOLDER_DIRECTIVES } from "../spec-data";
import {
  admonitionTitle,
  admonitionType,
  ADMONITION_NAMES,
  glossaryEntries,
  listTableToMarkdown,
  quoteMarkdown,
  type DirectiveOptions,
} from "../myst";
import { createDiv, createEl, makeEl } from "../../util";

import { render } from "./render";
import {
  renderAside,
  renderBibliography,
  renderBlockquote,
  renderCodeBlock,
  renderCsvTable,
  renderDropdown,
  renderEmbed,
  renderFigure,
  renderIndex,
  renderToc,
  sourceBlock,
  TOC_NAMES,
} from "./render-helpers";
import type { DirectiveContext, DirectiveRequest } from "./types";

function registerBuiltinDirectives(): void {
  for (const n of ADMONITION_NAMES) {
    registerDirective(n, async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
      const name = req.name.toLowerCase();
      const options = req.options;
      const title = admonitionTitle(name, req.arg);
      if ((options.class ?? "").split(/\s+/).includes("dropdown")) {
        await renderDropdown(ctx, req, target, title);
        return;
      }
      const type = admonitionType(name, options);
      const head = title ? `> [!${type}] ${title}\n` : `> [!${type}]\n`;
      await render(ctx, target, head + quoteMarkdown(req.body));
    });
  }
  registerDirective(["table", "list-table"], async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    const { name, arg, options, body } = req;
    const caption = (arg || options.caption || "").trim();
    const decl = options.name ? `{#tbl:${options.name}}` : "";
    const capLine = `${caption} ${decl}`.trim();
    let md = body;
    if (name === "list-table") {
      const table = listTableToMarkdown(body, Number(options["header-rows"] || 0));
      if (!table) {
        target.appendChild(chipBlock(target.ownerDocument, name, arg));
        return;
      }
      md = table;
    }
    await render(ctx, target, (capLine ? capLine + "\n\n" : "") + md);
    const fillRows = options["fill-rows"] ?? "";
    if (options["fill-page"] || fillRows) {
      markFillPage(target, fillRows ? `fill_page · ${fillRows}` : "fill_page");
    }
  });
  registerDirective(["code-block", "code", "code-cell", "sourcecode"], renderCodeBlock);
  registerDirective(["figure", "image"], renderFigure);
  registerDirective("margin", async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    const box = createDiv(target.ownerDocument);
    box.className = "vl-margin";
    target.appendChild(box);
    if (req.body.trim()) await render(ctx, box, req.body);
  });
  registerDirective("glossary", async (_ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    const doc = target.ownerDocument;
    const dl = createEl(doc, "dl");
    dl.className = "myst-glossary";
    for (const { term, defs } of glossaryEntries(req.body)) {
      const dt = createEl(doc, "dt");
      dt.textContent = term;
      dl.appendChild(dt);
      const dd = createEl(doc, "dd");
      dd.textContent = defs.join(" ");
      dl.appendChild(dd);
    }
    target.appendChild(dl);
  });
  registerDirective("appendix", async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    const doc = target.ownerDocument;
    const section = createEl(doc, "section");
    section.className = "myst-appendix";
    const heading = createEl(doc, "h1");
    heading.textContent = req.arg ? `Приложение ${req.arg}` : "Приложение";
    section.appendChild(heading);
    target.appendChild(section);
    if (req.body.trim()) await render(ctx, section, req.body);
  });
  registerDirective("review-comment", async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    if (ctx.mode === "reading") return;
    const doc = target.ownerDocument;
    const box = createDiv(doc);
    box.className = "myst-review-comment";
    if (req.arg.trim()) {
      const t = createDiv(doc);
      t.className = "myst-review-comment-author";
      t.textContent = `Рецензия: ${req.arg.trim()}`;
      box.appendChild(t);
    }
    target.appendChild(box);
    if (req.body.trim()) await render(ctx, box, req.body);
  });
  registerDirective(["include", "literalinclude"], async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    const doc = target.ownerDocument;
    const name = req.name.toLowerCase();
    const file = (req.arg || req.options.file || "").trim();
    const raw = file ? await ctx.readFile(file) : null;
    if (raw == null) {
      target.appendChild(chipBlock(doc, name, file));
      return;
    }
    const content = raw.replace(/\r\n?/g, "\n").replace(/^\n+/, "").replace(/\n+$/, "");
    if (name === "literalinclude") {
      const lang = (req.options.language || "text").trim();
      await render(ctx, target, "```" + lang + "\n" + content + "\n```");
    } else {
      await render(ctx, target, content);
    }
  });
  registerDirective("index", (ctx: DirectiveContext, _req: DirectiveRequest, target: HTMLElement) => {
    renderIndex(ctx, target);
  });
  registerDirective("bibliography", renderBibliography);
  registerDirective(["blockquote", "epigraph", "pull-quote"], async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    await renderBlockquote(ctx, req, target, req.name.toLowerCase());
  });
  registerDirective(["aside", "sidebar", "topic"], async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    await renderAside(ctx, req, target, req.name.toLowerCase());
  });
  registerDirective("mermaid", async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    const doc = target.ownerDocument;
    const label = (req.options.name || req.options.label || "").trim();
    const wrap = makeEl(doc, "div", { class: "vl-mermaid" });
    if (label) wrap.id = label;
    target.appendChild(wrap);
    await render(ctx, wrap, "```mermaid\n" + req.body.replace(/\n$/, "") + "\n```");
  });
  registerDirective("csv-table", (_ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    renderCsvTable(req, target);
  });
  registerDirective([...TOC_NAMES], renderToc);
  registerDirective("dropdown", async (ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
    await renderDropdown(ctx, req, target, req.arg.trim() || (req.options.title ?? "").trim());
  });
  registerDirective("embed", renderEmbed);
  for (const n of PLACEHOLDER_DIRECTIVES) {
    registerDirective(n, (_ctx: DirectiveContext, req: DirectiveRequest, target: HTMLElement) => {
      const arg = (req.arg || req.options.file || "").trim();
      target.appendChild(sourceBlock(target.ownerDocument, req.name.toLowerCase(), arg));
    });
  }
}

registerBuiltinDirectives();

export type { DirectiveOptions };
