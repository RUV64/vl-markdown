/**
 * Адаптерные хелперы reading view (Obsidian DOM): таблицы, директивы,
 * подстановки, примечания, якоря, math-фенсы. Вынесены из `reading.ts`,
 * чтобы оркестратор оставался тонким.
 */

import type { App, MarkdownPostProcessorContext } from "obsidian";
import { MarkdownRenderChild, MarkdownRenderer, Notice, renderMath, TFile } from "obsidian";
import type MarkdownIt from "markdown-it";

import type MarkdownVL from "../../main";
import { resolveDirectiveName } from "../aliases";
import type { ReadingContext, ReadingHelpers } from "../reading-context";
import { parseCodeFences } from "../code-regions";
import { restoreCodeBlocks } from "../blocks";
import { renderDirective, type DirectiveContext } from "../directives";
import { findBlockByRef, looksUnresolved, parseBlockEmbedTarget } from "../embeds";
import {
  headerCells,
  isMmdTable,
  isTableRow,
  normalizeRowText,
  parseTableCaption,
  renderMmdTable,
  type TableBlockRange,
} from "../mmd-table";
import { parseDirectiveOptions } from "../myst";
import { renderInline } from "../pipeline";
import {
  resolveReviewColor,
  reviewInfo,
  reviewText,
  setReviewNoteInSource,
  unwrapReviewInSource,
  type ReviewInfo,
  type ReviewMatch,
} from "../review";
import { resolveSubstitutions } from "../subst";
import { createDiv, eachTextNode, htmlFragment, mergeTextNodes, ownerDoc, queryAll, replaceTextWithHtml } from "../../util";
import { loadSnippets, readEmbed, readNote } from "../../vault";
import { ReviewEditModal } from "../../review-edit-modal";

const norm = (s: string | null | undefined): string => (s ?? "").replace(/\s+/g, " ").trim();

/** Короткий фрагмент для журнала диагностики. */
export const clip = (s: string, n = 80): string => norm(s).slice(0, n);

function tableHeader(table: Element): string[] {
  const row = table.querySelector("tr");
  if (!row) return [];
  return Array.from(row.querySelectorAll("th, td")).map((c) =>
    norm(c.textContent).toLowerCase()
  );
}

/** ```` ```math ```` → отрендеренная формула (Obsidian видит блок кода). */
function applyMathFences(el: HTMLElement): void {
  for (const pre of queryAll<HTMLElement>(el, "pre")) {
    const code = pre.querySelector("code");
    if (!code) continue;
    const isMath = Array.from(code.classList).some(
      (c) => c === "language-math" || c === "language-{math}"
    );
    if (!isMath) continue;
    try {
      pre.replaceWith(renderMath(code.textContent ?? "", true));
    } catch (e) {
      console.error("vl-markdown: не удалось отрендерить ```math", e);
    }
  }
}

/**
 * Есть ли в исходнике секции то, что мы обязаны показать. Нужно, чтобы заметить
 * случай «DOM секции ещё не дозаполнен»: Obsidian может вызвать пост-процессор
 * раньше, чем в абзаце появятся строки определений, текст блока кода и т. п.
 */
export function sourceExpectsWork(sectionText: string): boolean {
  return (
    /^\s*\S[^\n]*\n\s*:(?!:)/m.test(sectionText) || // список определений
    /%%.*%%/.test(sectionText) || // комментарий (Obsidian его вырезает)
    /\[#[^\]\s]+\]/.test(sectionText) || // ссылка-подпись `[#fig:label]`
    /\$\$[\s\S]*?\{#[\w:.-]+\}/.test(sectionText) || // формула с меткой
    /:::\s*\{numlist\}/.test(sectionText) // иерархический список
  );
}

/** Появилась ли в секции наша разметка. */
export function hasOwnMarkup(el: HTMLElement): boolean {
  return Boolean(
    el.querySelector(
      "dl.vl-deflist, .vl-numlist-item, .vl-xref, .vl-label, .vl-chip, .vl-term, .vl-doc, .vl-index-list, " +
        "table.vl-mmd-table, .vl-pagebreak, .vl-fenced, .vl-grid, .vl-source-directive, .vl-block-embed, .vl-figure"
    )
  );
}

/** MMD-таблицы: сопоставляем таблицы DOM с блоками источника по шапке. */
function applyMmdTables(c: ReadingContext): void {
  const el = c.el;
  const md = c.md;
  if (!c.ctx.getSectionInfo(el)) return;
  const doc = el.ownerDocument;

  // Блоки таблиц — из единой модели заметки (`parseModel`), без повторного разбора.
  const ranges = c.model.tables.filter((r) => isMmdTable(r.lines));
  const tables = queryAll(el, "table");
  const used = new Set<Element>();

  for (const r of ranges) {
    const want = headerCells(r.lines).join("|");
    if (!want) continue;
    let primary: Element | null = null;
    for (const table of tables) {
      if (used.has(table)) continue;
      if (tableHeader(table).join("|") !== want) continue;
      used.add(table);
      if (!primary) primary = table;
      else table.remove(); // multibody: Obsidian сделал отдельную таблицу
    }
    if (!primary) {
      // Obsidian не собрал таблицу (например, `+` в разделителе) — рисуем сами.
      replaceUnrenderedTable(el, doc, r, md);
      continue;
    }

    const html = renderMmdTable(r.lines, { inline: (t) => renderInline(md, t) });
    if (!html) continue;
    const holder = createDiv(doc);
    holder.appendChild(htmlFragment(doc, html));
    const newTable = holder.firstElementChild;
    if (!newTable) continue;

    const next = primary.nextElementSibling;
    if (next && next.tagName === "P" && parseTableCaption(next.textContent ?? "")) {
      next.remove(); // подпись-абзац уже ушла в `<caption>`
    }
    primary.replaceWith(newTable);

    // Остатки multibody-групп Obsidian мог оставить абзацами (`| a | b |`)
    // или отдельной таблицей — убираем их.
    const delim = r.lines.findIndex((l) => /^\s*\|?\s*:?-+:?/.test(l));
    const cont = r.lines.slice(delim + 1).filter((l) => isTableRow(l));
    for (const line of cont) {
      const want2 = normalizeRowText(line);
      const cells = line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim().toLowerCase());
      let sib: Element | null = newTable.nextElementSibling;
      while (sib) {
        const nxt: Element | null = sib.nextElementSibling;
        if (sib.tagName === "P" && normalizeRowText(sib.textContent ?? "") === want2) sib.remove();
        else if (sib.tagName === "TABLE" && tableHeader(sib).join("|") === cells.join("|")) sib.remove();
        sib = nxt;
      }
    }
  }
}

/**
 * Таблица, которую Obsidian не смог собрать (напр. `+` в разделителе, §5):
 * рисуем её сами из исходника и заменяем абзац с «сырыми» строками.
 */
function replaceUnrenderedTable(
  el: HTMLElement,
  doc: Document,
  r: TableBlockRange,
  md: MarkdownIt
): void {
  const first = normalizeRowText(r.lines[0]);
  if (!first) return;
  const target = queryAll(el, "p").find((p) =>
    normalizeRowText(p.textContent ?? "").includes(first)
  );
  if (!target) return;
  const html = renderMmdTable(r.lines, { inline: (t) => renderInline(md, t) });
  if (!html) return;
  const holder = createDiv(doc);
  holder.appendChild(htmlFragment(doc, html));
  const table = holder.firstElementChild;
  if (!table) return;
  target.replaceWith(table);
  // Подпись, оставшуюся отдельным абзацем, убираем (она уже в `<caption>`).
  const next = table.nextElementSibling;
  if (next && next.tagName === "P" && parseTableCaption(next.textContent ?? "")) next.remove();
}

/** `[[#id]]` и наши ссылки `[#kind:label]`: клик прокручивает к элементу (лениво). */
function fixInternalAnchors(el: HTMLElement): void {
  const doc = el.ownerDocument;
  const selector = "a[data-href], a.internal-link, a.vl-xref, a.vl-index-ref";
  for (const a of Array.from(el.querySelectorAll<HTMLAnchorElement>(selector))) {
    // Ссылки внутри `{toc}` — вики-ссылки `[[#…]]`: их обрабатывает сам Obsidian.
    if (a.closest(".vl-toc")) continue;
    const target = (a.getAttribute("data-href") ?? a.getAttribute("href") ?? "").trim();
    if (!target.startsWith("#")) continue;
    // Родные ссылки Obsidian на заголовок (`[[#Заголовок]]`) не трогаем: их
    // обрабатывает сам Obsidian, иначе мы ломаем переход (data-href удаляется,
    // а наш поиск по `id` ищет slug, а не текст). Берём только блочные ссылки
    // (`[[#^id]]`) и наши (`vl-xref`/`vl-index-ref`).
    const isBlockRef = target.startsWith("#^");
    const isOurs = a.classList.contains("vl-xref") || a.classList.contains("vl-index-ref");
    if (!isBlockRef && !isOurs && a.hasAttribute("data-href")) continue;
    // `[[#^блок-id]]` — ссылка на блок: якорь без ведущего «^».
    const id = target.slice(1).replace(/^\^/, "");
    if (!id) continue;
    a.removeAttribute("data-href");
    a.setAttribute("href", target);
    a.classList.remove("is-unresolved");
    a.classList.remove("internal-link");
    if (a.dataset.vlAnchor) continue;
    a.dataset.vlAnchor = "1";
    a.addEventListener("click", (ev) => {
      const root =
        a.closest(".markdown-preview-view, .markdown-reading-view, .markdown-embed-content") ?? doc;
      let found: Element | null = null;
      try {
        found = root.querySelector(`[id="${id.replace(/"/g, '\\"')}"]`);
      } catch {
        found = null;
      }
      if (!found) return;
      ev.preventDefault();
      // Obsidian вешает свой обработчик кликов на контейнер превью: без
      // `stopPropagation` он перехватывает клик и прокрутка к якорю не срабатывает.
      ev.stopPropagation();
      found.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }
}

/** Grid-таблицы Pandoc: заменяем абзац с рамкой на отрендеренную таблицу. */
function applyGridTables(c: ReadingContext): void {
  const el = c.el;
  if (!c.ctx.getSectionInfo(el)) return;
  const doc = el.ownerDocument;
  // Grid-блоки — из единой модели (уже с inline-рендером ячеек).
  const grid = c.model.grids;
  if (!grid.length) return;
  const candidates = queryAll(el, "p, pre, div");
  for (const b of grid) {
    const marker = normalizeRowText(b.lines[0]);
    const target = candidates.find((n) => {
      const t = normalizeRowText(n.textContent ?? "");
      return t.includes(marker) && t.includes("|");
    });
    if (!target) continue;
    const holder = createDiv(doc);
    holder.appendChild(htmlFragment(doc, b.html));
    const tbl = holder.firstElementChild;
    if (tbl) target.replaceWith(tbl);
    const idx = candidates.indexOf(target);
    if (idx >= 0) candidates.splice(idx, 1);
  }
}


/**
 * `![[Заметка#^id]]`, который Obsidian не смог разрешить (его идентификаторы
 * блоков — ASCII-only): находим блок в исходнике заметки и рендерим сами.
 */
async function applyBlockEmbeds(
  el: HTMLElement,
  ctx: MarkdownPostProcessorContext,
  app: App
): Promise<number> {
  let resolved = 0;
  const nodes = Array.from(el.querySelectorAll(".internal-embed, .is-unresolved"));
  if (!nodes.length) return 0;
  for (const node of nodes as HTMLElement[]) {
    const target = parseBlockEmbedTarget(node.getAttribute("src") ?? "");
    if (!target || !looksUnresolved(node)) continue;
    const dest =
      app.metadataCache.getFirstLinkpathDest(target.note, ctx.sourcePath) ??
      app.vault.getAbstractFileByPath(target.note);
    if (!(dest instanceof TFile)) continue;
    const source = await readNote(app, dest.path).catch(() => "");
    const block = findBlockByRef(source, target.id);
    if (!block) continue;
    const child = new MarkdownRenderChild(node);
    ctx.addChild(child);
    node.classList.remove("is-unresolved");
    const holder = createDiv(node.ownerDocument);
    holder.className = "vl-block-embed";
    node.replaceChildren(holder);
    await MarkdownRenderer.render(app, block, holder, dest.path, child);
    resolved++;
  }
  return resolved;
}

async function applyFencedDirectives(
  el: HTMLElement,
  ctx: MarkdownPostProcessorContext,
  app: App,
  plugin: MarkdownVL,
  env: Record<string, unknown>,
  noteText: string,
  citedKeys: string[],
  readFile: (name: string) => Promise<string | null>
): Promise<void> {
  const doc = el.ownerDocument;
  const info = ctx.getSectionInfo(el);
  // Аргумент директивы (`{figure} assets/x.png`) есть только в исходнике.
  const fenceArgs: Array<{ name: string; arg: string }> = [];
  if (info) {
    const re = /^\s*(?:`{3,}|~{3,})\{([^\s{}]+)\}(?:[ \t]+(.*))?[ \t]*$/u;
    for (const line of info.text.split(/\r?\n/).slice(info.lineStart, info.lineEnd + 1)) {
      const m = re.exec(line);
      if (m) fenceArgs.push({ name: resolveDirectiveName(m[1]), arg: (m[2] ?? "").trim() });
    }
  }

  let idx = 0;
  for (const pre of queryAll<HTMLElement>(el, "pre")) {
    if (pre.dataset.vlProcessed) continue;
    const code = pre.querySelector("code");
    if (!code) continue;
    const lang = Array.from(code.classList).find((c) => /^language-\{[\p{L}\p{N}_-]+\}$/u.test(c));
    if (!lang) continue;
    const name = resolveDirectiveName(lang.slice("language-{".length, -1));
    const raw = code.textContent ?? "";
    pre.dataset.vlProcessed = "1";
    const meta = fenceArgs[idx]?.name === name ? fenceArgs[idx++] : { name, arg: "" };
    const { options, body } = parseDirectiveOptions(raw);

    const holder = createDiv(doc);
    pre.replaceWith(holder);
    // Компонент-владелец на каждый блок: не используем сам плагин (иначе утечки).
    const child = new MarkdownRenderChild(holder);
    ctx.addChild(child);
    const dctx: DirectiveContext = {
      app,
      component: child,
      sourcePath: ctx.sourcePath,
      readFile,
      mode: "reading",
      env,
      noteText,
      citedKeys,
      cslStyle: plugin.settings.cslStyle,
      bibPath: plugin.settings.bibPath,
    };
    await renderDirective(dctx, { name, arg: meta.arg, options, body }, holder);
  }
}

/** Подстановки `{{ … }}` (preview): frontmatter + defines, сниппеты из vault. */
async function applySubstitutions(
  el: HTMLElement,
  app: App,
  env: Record<string, unknown>,
  md: MarkdownIt
): Promise<void> {
  // Obsidian (и linkedom в стенде) дробят текст на узлы — в т.ч. по кавычкам
  // (`{{ snippet("x") }}` → `{{ snippet(` + `"x"` + `) }}`). Склеиваем, иначе
  // конструкция не распознаётся.
  mergeTextNodes(el);
  const text = el.textContent ?? "";
  const snippets = text.includes("snippet(") ? await loadSnippets(app) : null;
  const opts = snippets ? { snippet: (name: string) => snippets.get(name) ?? null } : {};
  eachTextNode(el, (node) => {
    const data = node.nodeValue ?? "";
    if (!data.includes("{{")) return;
    const out = resolveSubstitutions(data, env, opts);
    if (out === data) return;
    // Значение вставляется «сыро»: markdown в нём рендерится (канон §12.5).
    replaceTextWithHtml(ownerDoc(el), node, renderInline(md, out));
  });
}

/* ───────────────────────── редакционные примечания ───────────────────────── */

let reviewPopover: HTMLElement | null = null;
let reviewSeq = 0;

/** Закрывает поповер примечания. */
function closeReviewPopover(): void {
    reviewPopover?.remove();
    reviewPopover = null;
}

/**
 * Раскрашивает `span.vl-review` (цвет по автору/`data-color`), вешает подсказку
 * (наведение) и показ по клику (поповер «автор → кому: примечание»).
 */
function applyReviewNotes(el: HTMLElement, plugin: MarkdownVL, sourcePath: string): void {
    for (const span of queryAll<HTMLElement>(el, ".vl-review")) {
        if (span.dataset.vlRevId) continue;
        span.dataset.vlRevId = String(++reviewSeq);

        const info = reviewInfo(span);
        const existing = span.style.getPropertyValue("--vl-review-color");
        span.style.setProperty("--vl-review-color", resolveReviewColor(existing, info));
        if (info.margin) span.classList.add("vl-review-margin");

        const text = reviewText(info);
        if (text) span.setAttribute("title", text);

        span.addEventListener("click", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            showReviewPopover(span, text, info, plugin, sourcePath);
        });
    }
}

/** Показывает/прячет поповер примечания рядом с фрагментом. */
function showReviewPopover(
    anchor: HTMLElement,
    text: string,
    info: ReviewInfo,
    plugin: MarkdownVL,
    sourcePath: string,
): void {
    const doc = anchor.ownerDocument;
    const forThis = reviewPopover !== null && reviewPopover.dataset.vlFor === anchor.dataset.vlRevId;
    closeReviewPopover();
    if (forThis || !text) return;

    const pop = createDiv(doc);
    pop.className = "vl-review-popover";
    pop.dataset.vlFor = anchor.dataset.vlRevId ?? "";
    pop.createDiv({ cls: "vl-review-popover-text", text });

    const match = (): ReviewMatch => ({
        author: info.author,
        note: info.note,
        inner: anchor.textContent ?? "",
    });
    const rewrite = async (transform: (source: string) => string | null): Promise<void> => {
        if (!sourcePath) return;
        const source = await plugin.app.vault.adapter.read(sourcePath).catch(() => null);
        if (source === null) return;
        const updated = transform(source);
        if (updated === null) {
            new Notice("VL: примечание не найдено в исходнике.");
            return;
        }
        await plugin.app.vault.adapter.write(sourcePath, updated);
        closeReviewPopover();
    };

    const actions = pop.createDiv({ cls: "vl-review-popover-actions" });
    actions.createEl("button", { text: "Изменить" }).addEventListener("click", () =>
        new ReviewEditModal(plugin.app, info.note, (note) =>
            void rewrite((source) => setReviewNoteInSource(source, match(), note)),
        ).open(),
    );
    actions.createEl("button", { text: "Убрать" }).addEventListener("click", () =>
        void rewrite((source) => unwrapReviewInSource(source, match())),
    );

    doc.body.appendChild(pop);

    const rect = anchor.getBoundingClientRect?.();
    if (rect) {
        pop.style.left = `${Math.max(8, rect.left)}px`;
        pop.style.top = `${rect.bottom + 6}px`;
    }

    const detach = (): void => {
        doc.removeEventListener("mousedown", onDown);
        doc.removeEventListener("keydown", onKey);
    };
    const onDown = (ev: Event): void => {
        const target = ev.target as Node;
        if (pop.contains(target) || anchor.contains(target)) return;
        closeReviewPopover();
        detach();
    };
    const onKey = (ev: KeyboardEvent): void => {
        if (ev.key !== "Escape") return;
        closeReviewPopover();
        detach();
    };
    doc.addEventListener("mousedown", onDown);
    doc.addEventListener("keydown", onKey);
    reviewPopover = pop;
}

export const readingHelpers: ReadingHelpers = {
  norm,
  clip,
  restoreCode: (c) =>
    c.info
      ? restoreCodeBlocks(c.el, parseCodeFences(c.info.text), c.info.lineStart, c.info.lineEnd)
      : 0,
  applyMathFences: (c) => applyMathFences(c.el),
  applyMmdTables,
  applyGridTables,
  applyBlockEmbeds: (c) => applyBlockEmbeds(c.el, c.ctx, c.app),
  applyFencedDirectives: (c) =>
    applyFencedDirectives(c.el, c.ctx, c.app, c.plugin, c.env, c.noteText, c.citedKeys, (name) =>
      readEmbed(c.app, name, c.ctx.sourcePath)
    ),
  applySubstitutions: (c) => applySubstitutions(c.el, c.app, c.env, c.md),
  applyReviewNotes: (c) => applyReviewNotes(c.el, c.plugin, c.ctx.sourcePath),
  fixInternalAnchors: (c) => fixInternalAnchors(c.el),
};

