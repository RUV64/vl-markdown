/**
 * Планирование блочных конструкций Live Preview — чистая функция.
 *
 * `build()` в `livepreview.ts` только превращает план в виджеты, а вся логика
 * «что за блок, с какой по какую строку, какая подпись» живёт здесь и
 * проверяется тестами без CodeMirror и Obsidian.
 *
 * Порядок проходов важен: блоки, найденные раньше, помечают свои строки
 * занятыми (`covered`), поэтому вложенные конструкции не дают второго виджета;
 * fenced div идёт до таблиц, чтобы контейнер забирал содержимое целиком.
 */

import type { ColumnBlock } from "./columns";
import { parseColumnBlocks } from "./columns";
import { codeLineMask } from "./code-regions";
import type { DefListRange } from "./deflist";
import { parseDefListRanges } from "./deflist";
import type { DirectiveFence } from "./myst";
import { parseDirectiveFences } from "./myst";
import type { FenceBlock } from "./fences";
import { parseFenceBlocks } from "./fences";
import { findGridBlocks } from "./grid-table";
import { constructLabel } from "./labels";
import { parseMathFences } from "./math";
import { findTableBlockRanges, isMmdTable } from "./mmd-table";
import { parseNumlist, type NumlistItem } from "./numlist";

/** Флаги настроек, влияющие на план блоков. */
export interface LivePlanSettings {
  enableColumns: boolean;
  enableMath: boolean;
  enableFencedDivs: boolean;
  enablePageBreak: boolean;
  enableDirectives: boolean;
  enableTables: boolean;
  enableDefLists: boolean;
  enableNumlist: boolean;
}

export type LiveBlockPlan =
  | { kind: "columns"; startLine: number; endLine: number; block: ColumnBlock }
  | { kind: "math"; startLine: number; endLine: number; content: string }
  | { kind: "fenced-div"; startLine: number; endLine: number; block: FenceBlock }
  | { kind: "directive"; startLine: number; endLine: number; fence: DirectiveFence; label: string }
  | { kind: "table"; startLine: number; endLine: number; lines: string[] }
  | { kind: "grid-table"; startLine: number; endLine: number; html: string; raw: string }
  | { kind: "def-list"; startLine: number; endLine: number; range: DefListRange }
  | { kind: "numlist"; startLine: number; endLine: number; item: NumlistItem }
  | { kind: "page-break"; startLine: number; endLine: number };

export interface PlanOptions {
  /** Инлайн-рендер ячеек grid-таблиц (обычно `renderInline(md, t)`). */
  inline?: (text: string) => string;
  /**
   * Истина, если блок пересекается с курсором (тогда виджет не строится —
   * показывается исходник). Аргументы — 0-based номера строк.
   */
  isEditing?: (fromLine: number, toLine: number) => boolean;
}

/**
 * Есть ли в таблице VL-разметка. Такие таблицы Obsidian рисует своим виджетом,
 * и наши инлайн-декорации внутри перекрытого диапазона не видны — поэтому
 * рисуем таблицу сами (как MMD-таблицы).
 */
export function tableHasVlMarkup(lines: string[]): boolean {
  const text = lines.join("\n");
  return (
    /\[#\s*[^\]]+?\s*\]/.test(text) || // ссылка-подпись `[#fig:label]`
    /\{(?:ref|numref|term|doc|cite|index)\}`/.test(text) || // роли
    /\{\{/.test(text) || // подстановка `{{ … }}`
    /\{[#.][^}]*\}/.test(text) // атрибут `{#id}`/`{.class}`
  );
}

/** Фенс ` ```math ` и директивы — это VL-разметка, а не пример кода. */
function isVLFence(info: string): boolean {
  return info.startsWith("{") || info === "math";
}

/** Текст с «выключенными» по маске строками (номера строк сохраняются). */
function blankBy(text: string, mask: boolean[]): string {
  if (!mask.some(Boolean)) return text;
  const lines = text.split(/\r?\n/);
  return lines.map((line, i) => (mask[i] ? "" : line)).join("\n");
}

/** План блочных конструкций документа. */
export function planLiveBlocks(
  text: string,
  settings: LivePlanSettings,
  options: PlanOptions = {}
): LiveBlockPlan[] {
  const plans: LiveBlockPlan[] = [];
  const inline = options.inline ?? ((t: string) => t);
  const isEditing = options.isEditing ?? (() => false);

  const allMask = codeLineMask(text);
  const vlText = blankBy(text, codeLineMask(text, isVLFence));
  const plainText = blankBy(text, allMask);

  const covered = new Set<number>();
  const cover = (startLine: number, endLine: number) => {
    for (let ln = startLine + 1; ln <= endLine + 1; ln++) covered.add(ln);
  };
  /** Блок начинается внутри фенса (```` ```math ````, директива, пример кода). */
  const insideFence = (startLine: number): boolean => allMask[startLine] === true;

  const add = (plan: LiveBlockPlan): void => {
    if (isEditing(plan.startLine, plan.endLine)) return;
    plans.push(plan);
    cover(plan.startLine, plan.endLine);
  };

  if (settings.enableColumns) {
    for (const block of parseColumnBlocks(vlText)) {
      if (covered.has(block.startLine + 1) || insideFence(block.startLine)) continue;
      add({ kind: "columns", startLine: block.startLine, endLine: block.endLine, block });
    }
  }

  if (settings.enableMath) {
    for (const fence of parseMathFences(vlText)) {
      if (covered.has(fence.startLine + 1)) continue;
      add({ kind: "math", startLine: fence.startLine, endLine: fence.endLine, content: fence.content });
    }
  }

  // Fenced div `::: {.class}` и алиас разрыва `::: {.page-break}` — до таблиц,
  // чтобы контейнер забирал содержимое целиком.
  if (settings.enableFencedDivs || settings.enableColumns || settings.enablePageBreak) {
    for (const block of parseFenceBlocks(vlText)) {
      if (covered.has(block.startLine + 1) || insideFence(block.startLine)) continue;
      if (block.node.info.classes.includes("grid")) continue; // сетки — виджет колонок
      add({ kind: "fenced-div", startLine: block.startLine, endLine: block.endLine, block });
    }
  }

  if (settings.enableDirectives) {
    for (const fence of parseDirectiveFences(vlText)) {
      if (covered.has(fence.startLine + 1)) continue;
      add({
        kind: "directive",
        startLine: fence.startLine,
        endLine: fence.endLine,
        fence,
        label: constructLabel("directive", { name: fence.name, arg: fence.arg }),
      });
    }
  }

  if (settings.enableTables) {
    for (const r of findTableBlockRanges(vlText)) {
      if (insideFence(r.startLine)) continue;
      // Обычные GFM-таблицы не трогаем, но если внутри VL-разметка — рисуем сами.
      if (!isMmdTable(r.lines) && !tableHasVlMarkup(r.lines)) continue;
      let overlaps = false;
      for (let ln = r.startLine + 1; ln <= r.endLine + 1; ln++) if (covered.has(ln)) overlaps = true;
      if (overlaps) continue;
      add({ kind: "table", startLine: r.startLine, endLine: r.endLine, lines: r.lines });
    }
    for (const g of findGridBlocks(vlText, inline)) {
      if (covered.has(g.startLine + 1) || insideFence(g.startLine)) continue;
      add({
        kind: "grid-table",
        startLine: g.startLine,
        endLine: g.endLine,
        html: g.html,
        raw: g.lines.join("\n"),
      });
    }
  }

  if (settings.enableDefLists) {
    for (const range of parseDefListRanges(plainText)) {
      if (covered.has(range.startLine + 1)) continue;
      add({ kind: "def-list", startLine: range.startLine, endLine: range.endLine, range });
    }
  }

  // Пункты `:::{numlist}` — каждый пункт отдельным виджетом (директива скрыта
  // в `livepreview.ts`). Идут после блоков, чтобы не отбирать их строки.
  if (settings.enableNumlist) {
    for (const item of parseNumlist(text).items) {
      if (covered.has(item.line + 1)) continue;
      add({ kind: "numlist", startLine: item.line, endLine: item.line, item });
    }
  }

  // Разрыв страницы `///` (колонка 0, вне блоков кода и не внутри виджетов).
  if (settings.enablePageBreak) {
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (covered.has(i + 1) || allMask[i]) continue;
      if (!/^\/\/\/$/.test(lines[i].trimEnd())) continue;
      add({ kind: "page-break", startLine: i, endLine: i });
    }
  }

  return mergeAdjacentDefLists(plans, text);
}

/** Между строками только пустые строки (или ничего). */
function onlyBlankBetween(lines: string[], afterLine: number, beforeLine: number): boolean {
  for (let i = afterLine + 1; i < beforeLine; i++) {
    if ((lines[i] ?? "").trim() !== "") return false;
  }
  return true;
}

/**
 * Сливает соседние блоки-определения, разделённые только пустыми строками, в
 * один виджет (как в Preview). В Live Edit иначе каждый блок — отдельный виджет.
 */
export function mergeAdjacentDefLists(plans: LiveBlockPlan[], text: string): LiveBlockPlan[] {
  const lines = text.split(/\r?\n/);
  const out: LiveBlockPlan[] = [];
  for (const plan of plans) {
    const prev = out[out.length - 1];
    if (
      prev?.kind === "def-list" &&
      plan.kind === "def-list" &&
      onlyBlankBetween(lines, prev.endLine, plan.startLine)
    ) {
      out[out.length - 1] = {
        kind: "def-list",
        startLine: prev.startLine,
        endLine: plan.endLine,
        range: {
          startLine: prev.startLine,
          endLine: plan.endLine,
          term: prev.range.term,
          defs: [...prev.range.defs, ...plan.range.defs],
        },
      };
      continue;
    }
    out.push(plan);
  }
  return out;
}
