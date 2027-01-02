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
import { BlockWidget } from "./live-block-widget";
import { DataUriImageWidget, ImageWidget, InlineWidget } from "./live-inline-widgets";

import type MarkdownVL from "../main";
import { createDiv, createEl, createSpan, escapeHtml, htmlFragment, makeEl } from "../util";
import { readEmbed } from "../vault";
import { parseIR } from "./ir";
import { applyChips } from "./chips";
import type { ColumnBlock } from "./columns";
import type { DefListRange } from "./deflist";
import { renderDirective, type DirectiveContext, type DirectiveRequest } from "./directives";
import { applyFencesToSection, parseFenceBlocks, renderFenceNode, type FenceBlock } from "./fences";
import { inlineCodeRanges } from "./code-regions";
import { constructLabel } from "./labels";
import { planLiveBlocks, type LiveBlockPlan } from "./liveplan";
import { setBlockRendererRegistrar } from "./constructs/define";
import { renderMmdTable, tableCaption } from "./mmd-table";
import { collectIndexTerms, resolveConditional } from "./myst";
import { isNumlistDirectiveText, type NumlistItem } from "./numlist";
import { createVLMarkdown, renderInline } from "./pipeline";
import { roleInlineHtml } from "./role-inline";
import { roleMatches, xrefMatches } from "./live-inline";
import { applyRoles } from "./roles";
import { buildRoleHandlers } from "./role-handlers";
import { resolveSubstitutions } from "./subst";
import { buildEnv } from "./env";
import {
  applyXrefs,
  resolveLabel,
  unwrapBracketTags,
  xrefText,
  type LabelInfo,
  type LabelMap,
} from "./xref";

const CHIP_RE = /\{\{[^{}]*\}\}/g;
/** Алиас `{page}`/`{title}`/… (VL §12.2) — тоже чип в Live Edit. */
const CHIP_ALIAS_RE = /\{(?:page|pages|title|chapter|section|date|time|name)\}/g;
const ATTR_RE = /\{[#.][^}]*\}|\{-\}|\{[\p{L}\p{N}_-]+="[^"]*"\}/gu;
/** Инлайн-сноска `^[текст]` — слабая разметка в Live. */
const INLINE_FN_RE = /\^\[[^\]\n]*\]/g;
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

/* Блочный виджет вынесен в `live-block-widget.ts`. */

/* ───────────────────────────── фабрики виджетов ───────────────────────────── */

export function pageBreakWidget(from: number): BlockWidget {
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
  const roles = buildRoleHandlers({
    labels,
    citeState: null,
    enableIndex: plugin.settings.enableIndex,
    renderMath: (tex, display) => renderMath(tex, display),
  });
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
/* Инлайн-виджеты вынесены в `live-inline-widgets.ts`. */

function isEditing(state: EditorState, from: number, to: number): boolean {
  return state.selection.ranges.some((r) => r.from <= to && r.to >= from);
}

/** HTML инлайн-роли (`{ref}`…``, `{term}`…`` …) и строка метки для перехода. */
function roleInline(role: string, target: string, labels: LabelMap): { html: string; line: number | null } {
  // Общая реализация с reading view: role-inline.ts.
  return roleInlineHtml(role, target, labels, (tex) => renderMath(tex, false).outerHTML);
}

function buildBase(state: EditorState, plugin: MarkdownVL, text: string, citedKeys: string[]): LiveBase {
  const file = state.field(editorInfoField, false)?.file ?? null;
  const sourcePath = file?.path ?? "";
  const env = buildEnv(plugin.app, sourcePath, plugin);
  return {
    sourcePath,
    env,
    envKey: JSON.stringify(env),
    noteText: text,
    termsKey: collectIndexTerms(text).map((t) => t.term).join("\u0000"),
    citedKeys,
    cslStyle: plugin.settings.cslStyle,
    bibPath: plugin.settings.bibPath,
  };
}

export interface BlockRenderContext {
  plugin: MarkdownVL;
  base: LiveBase;
  md: MarkdownIt;
  from: number;
  labels: LabelMap;
}
/** Типизированный рендерер блока: план сужается по `kind`. */
export type BlockRenderer<K extends LiveBlockPlan["kind"] = LiveBlockPlan["kind"]> = (
  plan: Extract<LiveBlockPlan, { kind: K }>,
  ctx: BlockRenderContext
) => WidgetType;

type AnyBlockRenderer = (plan: LiveBlockPlan, ctx: BlockRenderContext) => WidgetType;

const blockRenderers = new Map<string, AnyBlockRenderer>();

/** Регистрирует рендерер блочного плана (самозаявление конструкции). */
export function registerBlockRenderer<K extends LiveBlockPlan["kind"]>(
  kind: K,
  renderer: BlockRenderer<K>
): void {
  blockRenderers.set(kind, renderer);
}

export function getBlockRenderer(kind: string): AnyBlockRenderer | undefined {
  return blockRenderers.get(kind);
}

export function listBlockRenderers(): string[] {
  return [...blockRenderers.keys()].sort();
}

function registerBuiltinBlockRenderers(): void {
  registerBlockRenderer("columns", (plan, c) => columnsWidget(c.from, plan.block, c.plugin, c.base, c.labels, c.md));
  registerBlockRenderer("math", (plan, c) => mathWidget(c.from, plan.content));
  registerBlockRenderer("fenced-div", (plan, c) => fencedDivWidget(c.from, plan.block, c.md));
  registerBlockRenderer("directive", (plan, c) => {
    const req: DirectiveRequest = {
      name: plan.fence.name,
      arg: plan.fence.arg,
      options: plan.fence.options,
      body: plan.fence.body,
    };
    return directiveWidget(c.plugin, req, c.base, c.from);
  });
  registerBlockRenderer("table", (plan, c) => tableWidget(c.from, plan.lines, c.plugin, c.base, c.labels, c.md));
  registerBlockRenderer("grid-table", (plan, c) => gridTableWidget(c.from, plan.html, plan.raw));
  registerBlockRenderer("def-list", (plan, c) => defListWidget(c.from, plan.range, c.md));
  registerBlockRenderer("numlist", (plan, c) => numlistItemWidget(c.from, plan.item, c.labels, c.md));
  registerBlockRenderer("page-break", (_plan, c) => pageBreakWidget(c.from));
}

registerBuiltinBlockRenderers();
setBlockRendererRegistrar((kind, render) => registerBlockRenderer(kind, render));

/** Виджет для элемента плана (`liveplan.ts`). Диспетчер через реестр. */
function widgetFor(
  plan: LiveBlockPlan,
  plugin: MarkdownVL,
  base: LiveBase,
  md: MarkdownIt,
  from: number,
  labels: LabelMap
): WidgetType {
  const r = blockRenderers.get(plan.kind);
  if (r) return r(plan, { plugin, base, md, from, labels });
  // fallback (не должно случаться для встроенных)
  return pageBreakWidget(from);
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
let settingsKeyCache: { ref: unknown; key: string } | null = null;

/** Строка настроек для кэша: пересчитывается только при смене объекта. */
function settingsKey(settings: unknown): string {
  const cached = settingsKeyCache;
  if (cached && cached.ref === settings) return cached.key;
  const key = JSON.stringify(settings);
  settingsKeyCache = { ref: settings, key };
  return key;
}

function parseNote(state: EditorState, plugin: MarkdownVL, md: MarkdownIt, text: string): ParsedNote {
  const file = state.field(editorInfoField, false)?.file ?? null;
  const key = `${file?.path ?? ""}\u0000${settingsKey(plugin.settings)}\u0000${text}`;
  if (parsedNote?.key === key) return parsedNote;
  const ir = parseIR(text);
  const base = buildBase(state, plugin, text, ir.citedKeys);
  parsedNote = {
    key,
    base,
    // Метки — из общего IR (с номерами строк для перехода по ссылке).
    labels: plugin.settings.enableXrefs
      ? new Map(ir.labels.map((l) => [l.id, { kind: l.kind, num: l.num, line: l.line }]))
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

      // Инлайн-сноска `^[…]` — слабая разметка (как чип).
      INLINE_FN_RE.lastIndex = 0;
      let fn: RegExpExecArray | null;
      while ((fn = INLINE_FN_RE.exec(t))) {
        if (insideCode(fn.index, fn[0].length)) continue;
        ranges.push(
          Decoration.mark({ class: "vl-cm-chip" }).range(line.from + fn.index, line.from + fn.index + fn[0].length)
        );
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
