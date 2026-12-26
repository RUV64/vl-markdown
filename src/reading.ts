import type {
  App,
  MarkdownPostProcessor,
  MarkdownPostProcessorContext,
} from "obsidian";
import { MarkdownRenderer, MarkdownRenderChild, Notice, renderMath, TFile } from "obsidian";
import type MarkdownIt from "markdown-it";

import type MarkdownVL from "./main";
import { applyInlineAttributes } from "./render/attributes";
import {
  applyMultiColumnCallouts,
  applyPageBreaks,
  restoreCodeBlocks,
} from "./render/blocks";
import { type CiteState, citationNode } from "./render/citations";
import { applyChips } from "./render/chips";
import {
  applyDefinitionLists,
  buildDefListFromSource,
  parseDefListRanges,
  plainInline,
} from "./render/deflist";
import { renderDirective, type DirectiveContext } from "./render/directives";
import { parseCodeFences } from "./render/code-regions";
import { applyFencesToSection, parseFenceBlocks, type FenceBlock } from "./render/fences";
import { applyDataUriImages, applyImageAttributes, applyImageCaptions } from "./render/images";
import { parseDirectiveOptions } from "./render/myst";
import { applyNumlistToSection } from "./render/numlist-dom";
import { parseNumlist, type NumlistParse } from "./render/numlist";
import { buildNoteIndex } from "./render/note-index";
import { resolveReviewColor, reviewInfo, reviewText, setReviewNoteInSource, unwrapReviewInSource, type ReviewInfo, type ReviewMatch } from "./render/review";
import { ReviewEditModal } from "./review-edit-modal";
import { docNode, termNode } from "./render/refs";
import { findGridBlocks } from "./render/grid-table";
import { indexTermNode } from "./render/index-term";
import {
  findTableBlockRanges,
  headerCells,
  isMmdTable,
  isTableRow,
  normalizeRowText,
  parseTableCaption,
  renderMmdTable,
  type TableBlockRange,
} from "./render/mmd-table";
import { createVLMarkdown, renderInline } from "./render/pipeline";
import { SIMPLE_ROLE_NAMES, simpleRoleHtml } from "./render/inline-roles";
import { applyRoles, CITE_ROLE_NAMES, REF_ROLE_NAMES, type RoleRenderer } from "./render/roles";
import { parseDefines, resolveSubstitutions } from "./render/subst";
import {
  applyXrefs,
  resolveLabelKind,
  unwrapBracketTags,
  xrefText,
  type LabelInfo,
  type LabelMap,
} from "./render/xref";
import { createDiv, eachTextNode, htmlFragment, makeEl, mergeTextNodes, ownerDoc, queryAll, replaceTextWithHtml } from "./util";
import { findBlockByRef, looksUnresolved, parseBlockEmbedTarget } from "./render/embeds";
import { logStep } from "./debug";
import { loadSnippets, readBib, readEmbed, readNote, readNoteIndex } from "./vault";

const norm = (s: string | null | undefined): string => (s ?? "").replace(/\s+/g, " ").trim();

/** Короткий фрагмент для журнала диагностики. */
const clip = (s: string, n = 80): string => norm(s).slice(0, n);

function xrefRoleNode(target: string, labels: LabelMap, doc: Document, kind?: string): Node {
  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  const value = m ? m[2].trim() : target;
  const info = resolveLabelKind(labels, value, kind);
  const text = info ? xrefText(info.kind, info.num) : value;
  const cls = info ? "vl-xref" : "vl-xref vl-xref-missing";
  return makeEl(doc, "a", { class: cls, href: `#${value}` }, text);
}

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
function sourceExpectsWork(sectionText: string): boolean {
  return (
    /^\s*\S[^\n]*\n\s*:(?!:)/m.test(sectionText) || // список определений
    /%%.*%%/.test(sectionText) || // комментарий (Obsidian его вырезает)
    /\[#[^\]\s]+\]/.test(sectionText) || // ссылка-подпись `[#fig:label]`
    /\$\$[\s\S]*?\{#[\w:.-]+\}/.test(sectionText) || // формула с меткой
    /:::\s*\{numlist\}/.test(sectionText) // иерархический список
  );
}

/** Появилась ли в секции наша разметка. */
function hasOwnMarkup(el: HTMLElement): boolean {
  return Boolean(
    el.querySelector(
      "dl.vl-deflist, .vl-numlist-item, .vl-xref, .vl-label, .vl-chip, .vl-term, .vl-doc, .vl-index-list, " +
        "table.vl-mmd-table, .vl-pagebreak, .vl-fenced, .vl-grid, .vl-source-directive, .vl-block-embed, .vl-figure"
    )
  );
}

/** MMD-таблицы: сопоставляем таблицы DOM с блоками источника по шапке. */
function applyMmdTables(el: HTMLElement, ctx: MarkdownPostProcessorContext, md: MarkdownIt): void {
  const info = ctx.getSectionInfo(el);
  if (!info) return;
  const doc = el.ownerDocument;

  const ranges = findTableBlockRanges(info.text).filter((r) => isMmdTable(r.lines));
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
function applyGridTables(el: HTMLElement, ctx: MarkdownPostProcessorContext, md: MarkdownIt): void {
  const info = ctx.getSectionInfo(el);
  if (!info) return;
  const doc = el.ownerDocument;
  const grid = findGridBlocks(info.text, (t) => renderInline(md, t));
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

/** Контекст подстановок/условий: frontmatter заметки + `defines` из настроек. */
function buildEnv(app: App, sourcePath: string, plugin: MarkdownVL): Record<string, unknown> {
  const file = app.vault.getAbstractFileByPath(sourcePath);
  const fm = file instanceof TFile ? app.metadataCache.getFileCache(file)?.frontmatter : undefined;
  const env: Record<string, unknown> = {};
  if (fm) {
    for (const [k, v] of Object.entries(fm)) env[k] = v;
    if (fm.defines && typeof fm.defines === "object") Object.assign(env, fm.defines);
  }
  Object.assign(env, parseDefines(plugin.settings.defines));
  return env;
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
    const re = /^\s*(?:`{3,}|~{3,})\{([A-Za-z0-9_-]+)\}(?:[ \t]+(.*))?[ \t]*$/;
    for (const line of info.text.split(/\r?\n/).slice(info.lineStart, info.lineEnd + 1)) {
      const m = re.exec(line);
      if (m) fenceArgs.push({ name: m[1].toLowerCase(), arg: (m[2] ?? "").trim() });
    }
  }

  let idx = 0;
  for (const pre of queryAll<HTMLElement>(el, "pre")) {
    if (pre.dataset.vlProcessed) continue;
    const code = pre.querySelector("code");
    if (!code) continue;
    const lang = Array.from(code.classList).find((c) => /^language-\{[\w-]+\}$/.test(c));
    if (!lang) continue;
    const name = lang.slice("language-{".length, -1);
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

export function readingProcessor(plugin: MarkdownVL): MarkdownPostProcessor {
  const md = createVLMarkdown();
  const app = plugin.app;

  const fenceCache = new Map<string, FenceBlock[]>();
  const getFenceBlocks = (text: string): FenceBlock[] => {
    let blocks = fenceCache.get(text);
    if (!blocks) {
      blocks = parseFenceBlocks(text);
      if (fenceCache.size > 20) fenceCache.clear();
      fenceCache.set(text, blocks);
    }
    return blocks;
  };

  // Директивы/пункты `:::{numlist}` — из текста секции (это весь текст заметки),
  // с кэшем по тексту: одна и та же заметка разбирается один раз.
  const numlistCache = new Map<string, NumlistParse>();
  const getNumlist = (text: string): NumlistParse => {
    let parsed = numlistCache.get(text);
    if (!parsed) {
      parsed = parseNumlist(text);
      if (numlistCache.size > 20) numlistCache.clear();
      numlistCache.set(text, parsed);
    }
    return parsed;
  };

  const processor = async (el: HTMLElement, ctx: MarkdownPostProcessorContext): Promise<void> => {
    const s = plugin.settings;
    // Каждый шаг изолирован: сбой одного не отменяет остальные.
    const step = async <T,>(name: string, fn: () => T | Promise<T>): Promise<T | undefined> => {
      try {
        return await fn();
      } catch (e) {
        console.error(`vl-markdown: шаг «${name}» упал`, e);
        return undefined;
      }
    };

    const info = ctx.getSectionInfo(el);

    const sectionTag = `${el.tagName.toLowerCase()}${
      el.classList.length ? "." + Array.from(el.classList).join(".") : ""
    }`;
    logStep("секция", `${sectionTag} ${info ? `${info.lineStart}-${info.lineEnd}` : "?"}: ${clip(el.textContent ?? "")}`);

    // `%%` внутри блоков кода Obsidian вырезает — возвращаем текст из исходника.
    await step("restore-code", () => {
      if (!info) return;
      const restored = restoreCodeBlocks(el, parseCodeFences(info.text), info.lineStart, info.lineEnd);
      if (restored) logStep("restore-code", `восстановлено блоков кода: ${restored}`);
    });

    const noteText = ctx.sourcePath ? await readNote(app, ctx.sourcePath).catch(() => "") : "";
    const numlistParse = info ? getNumlist(info.text) : parseNumlist(noteText);
    // Метки и ключи цитат — из кэша на путь (P2): не пересчитываем на каждую секцию.
    const index = ctx.sourcePath
      ? await readNoteIndex(app, ctx.sourcePath)
      : buildNoteIndex(noteText);
    const labels: LabelMap = s.enableXrefs ? index.labels : new Map<string, LabelInfo>();
    const env = buildEnv(app, ctx.sourcePath, plugin);
    const citedKeys = index.citedKeys;
    let citeState: CiteState | null = null;
    if (s.enableCitations) {
      const entries = await readBib(app, s.bibPath, ctx.sourcePath).catch(() => new Map());
      citeState = {
        style: s.cslStyle === "author-date" ? "author-date" : "numeric",
        entries,
        order: new Map(citedKeys.map((k, i) => [k, i + 1])),
      };
    }

    if (s.enablePageBreak) await step("page-break", () => applyPageBreaks(el));
    if (s.enableNumlist) {
      await step("numlist", () => {
        const n = applyNumlistToSection(el, info, numlistParse, md);
        if (n) logStep("numlist", `обработано строк: ${n}`);
      });
    }
    if (s.enableFencedDivs || s.enableColumns) {
      await step("fenced-divs", () => applyFencesToSection(el, info, md, getFenceBlocks));
    }
    if (s.enableColumns) await step("columns", () => applyMultiColumnCallouts(el));
    if (s.enableDefLists) {
      await step("def-lists", () => {
        applyDefinitionLists(el);
        // Не распознали по DOM? Строим по исходнику секции (в Obsidian мягкий
        // перенос — `<br>` + отдельные узлы, и в момент обработки текст бывает
        // неполным). Абзац ищем по тексту термина.
        if (!el.querySelector("dl.vl-deflist") && info) {
          const sectionText = info.text
            .split(/\r?\n/)
            .slice(info.lineStart, info.lineEnd + 1)
            .join("\n");
          for (const block of parseDefListRanges(sectionText)) {
            const term = norm(plainInline(block.term)); // термин может быть с разметкой
            const target = queryAll<HTMLElement>(el, "p").find(
              (p) => !p.closest("dl") && norm(p.textContent ?? "").includes(term)
            );
            if (!target) continue;
            const dl = buildDefListFromSource(target.ownerDocument, block, (t) => renderInline(md, t));
            if (target.parentNode) target.replaceWith(dl);
            else target.replaceChildren(...Array.from(dl.children));
            logStep("def-lists", `по исходнику: «${clip(block.term, 40)}» → <dl> (${block.defs.length} опр.)`);
          }
        }
        // Наш `<dl>` может перезаписать другой плагин или перерисовка Obsidian —
        // проверяем результат через кадр и пишем это в журнал диагностики.
        const made = el.querySelectorAll("dl.vl-deflist").length;
        if (!made) return;
        window.setTimeout(() => {
          const left = el.querySelectorAll("dl.vl-deflist").length;
          if (left !== made) {
            logStep("def-lists", `! результат перезаписан: было ${made}, осталось ${left}, текст: ${clip(el.textContent ?? "")}`);
          }
        }, 50);
      });
    }

    await step("data-uri-images", () => applyDataUriImages(el, (name) => readEmbed(app, name, ctx.sourcePath)));
    await step("image-attributes", () => applyImageAttributes(el));
    await step("image-captions", () => applyImageCaptions(el));
    if (s.enableMath) await step("math-fences", () => applyMathFences(el));

    // Трансклюзия блоков, которую Obsidian не смог разрешить (не-ASCII id).
    await step("block-embeds", async () => {
      const n = await applyBlockEmbeds(el, ctx, app);
      if (n) logStep("block-embeds", `раскрыто вложений: ${n}`);
    });

    await step("attributes", () => applyInlineAttributes(el));
    await step("review-notes", () => applyReviewNotes(el, plugin, ctx.sourcePath));

    const cs = citeState;
    // Без библиографии `{cite}` всё равно рендерим нейтральным маркером (как в
    // Live), иначе Preview показывает сырой `{cite}`…`` — расхождение режимов.
    const citeHandler: RoleRenderer = cs
      ? (t, d) => {
          const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(t);
          const key = (m ? m[2].trim() : t).split(",")[0].trim();
          return citationNode(key, cs, d);
        }
      : (t, d) => {
          const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(t);
          const display = (m ? m[1].trim() || m[2].trim() : t).trim();
          const value = (m ? m[2].trim() : t).trim();
          return makeEl(d, "cite", { class: "vl-cite", "data-cite-key": value }, display);
        };

    const roles: Record<string, RoleRenderer> = {};
    for (const name of REF_ROLE_NAMES) {
      const kind =
        name === "eq" ? "eq" : name.startsWith("prf") || name.startsWith("proof") ? "prf" : undefined;
      roles[name] = (t, d) => xrefRoleNode(t, labels, d, kind);
    }
    roles.term = (t, d) => termNode(t, d);
    roles.doc = (t, d) => docNode(t, d);
    if (s.enableIndex) roles.index = (t, d) => indexTermNode(t, d);
    for (const name of CITE_ROLE_NAMES) roles[name] = citeHandler;
    for (const name of SIMPLE_ROLE_NAMES) {
      roles[name] = (t, d) => htmlFragment(d, simpleRoleHtml(name, t) ?? "");
    }
    roles.math = (t, d) => {
      try {
        return renderMath(t.trim(), false);
      } catch {
        return makeEl(d, "code", { class: "vl-math-role" }, t.trim());
      }
    };

    await step("roles", () => applyRoles(el, roles));

    if (s.enableDirectives) {
      await step("directives", () =>
        applyFencedDirectives(
          el,
          ctx,
          app,
          plugin,
          env,
          noteText,
          citedKeys,
          (name) => readEmbed(app, name, ctx.sourcePath)
        )
      );
    }

    if (s.enableXrefs) {
      await step("xrefs", () => {
        const before = el.querySelectorAll("a.vl-xref").length;
        // Obsidian видит в `[#fig:logo]` тег `#fig` и рвёт текст узлами —
        // склеиваем обратно, иначе ссылка-подпись не заменяется.
        const unwrapped = unwrapBracketTags(el);
        applyXrefs(el, labels);
        const after = el.querySelectorAll("a.vl-xref").length;
        const raw = /\[#[^\]\s]+\]/.test(el.textContent ?? "");
        if (after !== before || unwrapped || raw) {
          logStep(
            "xrefs",
            `склеено тегов ${unwrapped}, ссылок ${before} → ${after}${raw ? ", остались сырые [#…]" : ""}`
          );
        }
      });
    }
    if (s.enableXrefs) await step("anchors", () => fixInternalAnchors(el));
    await step("substitutions", () => applySubstitutions(el, app, env, md));
    if (s.enableChips) {
      await step("chips", () => {
        applyChips(el);
        const n = el.querySelectorAll(".vl-chip").length;
        if (n) logStep("chips", `чипов в секции: ${n}`);
      });
    }
    if (s.enableTables) {
      await step("mmd-tables", () => {
        const before = el.querySelectorAll("table").length;
        applyMmdTables(el, ctx, md);
        const after = el.querySelectorAll("table.vl-mmd-table").length;
        if (after) logStep("mmd-tables", `таблиц в секции ${before}, перерисовано как MMD ${after}`);
      });
      await step("grid-tables", () => applyGridTables(el, ctx, md));
      // Таблицы собираются последними, поэтому VL-конструкции внутри их ячеек
      // (`{ref}`…``, `[#kind:label]`, `{{ … }}`) обрабатываем по DOM ещё раз.
      // Повторные проходы идемпотентны: уже заменённые узлы не имеют исходного
      // текста (`{{ }}`, `{#…}`, `{role}`).
      await step("table-inline", async () => {
        applyRoles(el, roles);
        if (s.enableXrefs) {
          unwrapBracketTags(el);
          applyXrefs(el, labels);
        }
        await applySubstitutions(el, app, env, md);
        if (s.enableChips) applyChips(el);
        if (s.enableXrefs) fixInternalAnchors(el);
      });
    }

    // DOM секции мог быть ещё не готов (Obsidian дозаполняет его после вызова
    // пост-процессора): по исходнику конструкции есть, а в DOM их нет. Тогда
    // повторяем проход один раз — шаги идемпотентны.
    if (info && el.dataset.vlRepass !== "1") {
      const sectionText = info.text.split(/\r?\n/).slice(info.lineStart, info.lineEnd + 1).join("\n");
      if (sourceExpectsWork(sectionText) && !hasOwnMarkup(el)) {
        el.dataset.vlRepass = "1";
        logStep("repass", `секция ${info.lineStart}-${info.lineEnd}: по исходнику разметка есть, в DOM нет — повтор через кадр`);
        window.setTimeout(() => {
          void processor(el, ctx).catch((e) => console.error("vl-markdown: повторный проход упал", e));
        }, 30);
      }
    }
  };

  return processor;
}
