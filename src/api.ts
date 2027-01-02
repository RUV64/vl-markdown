import type MarkdownIt from "markdown-it";

import type { ColumnBlock } from "./render/columns";
import type { DefListRange } from "./render/deflist";
import type { FenceBlock } from "./render/fences";
import type { GridBlock } from "./render/grid-table";
import { parseIR, parseModel, type VlDocumentIR } from "./render/ir";
import type { MathFence } from "./render/math";
import type { TableBlockRange } from "./render/mmd-table";
import type { DirectiveFence } from "./render/myst";
import type { LabelMap } from "./render/xref";
import { createVLMarkdown, renderFragment, renderInline } from "./render/pipeline";

/**
 * Публичный API `vl-markdown` для других плагинов (например, `vl-tools`).
 *
 * Доступ: `app.plugins.plugins["vl-markdown"]?.api`. Если плагин выключен,
 * потребитель работает без него (деградация).
 *
 * Уровни переиспользования:
 * - **headless** (этот модуль ниже): чистый разбор/рендер без Obsidian и DOM;
 * - **DOM**: рендеры, которым нужен `Document` — вызываются потребителем;
 * - **Obsidian** (директивы, reading/Live Preview) живёт внутри плагина.
 */
export interface VlParsedDocument {
  /** Блоки `:::`/`::::{grid}`. */
  fences: FenceBlock[];
  /** Фенсы-директивы ```{name} ARG```. */
  directives: DirectiveFence[];
  /** Блоки ```math```. */
  math: MathFence[];
  /** Иерархический `:::{numlist}`. */
  numlist: ReturnType<typeof parseModel>["numlist"];
  /** MMD-таблицы (диапазоны строк исходника). */
  tables: TableBlockRange[];
  /** Pandoc grid-таблицы. */
  grid: GridBlock[];
  /** Списки определений. */
  defLists: DefListRange[];
  /** Многоколоночные блоки. */
  columns: ColumnBlock[];
  /** Метки кросс-ссылок (с номерами строк). */
  labels: LabelMap;
  /** Ключи `{cite}` в порядке первого упоминания. */
  citedKeys: string[];
}

export interface VlMarkdownApi {
  /** Версия плагина (для совместимости потребителей). */
  version: string;
  /** Версия контракта API (растёт при несовместимых изменениях форм). */
  apiVersion: number;

  // ── структура (headless) ────────────────────────────────────────────────
  /** Все VL-конструкции документа одним проходом. */
  parseDocument(text: string): VlParsedDocument;
  /** Блоки `:::` и сеток `::::{grid}` в исходнике. */
  parseFences(text: string): FenceBlock[];
  /** Блок-фенс под смещением (0-based) или `null`. */
  fenceAt(text: string, offset: number): FenceBlock | null;
  /** Метки кросс-ссылок документа. */
  collectLabels(text: string): LabelMap;
  /** Ключи цитат в порядке первого упоминания. */
  collectCitedKeys(text: string): string[];
  /** Сериализуемая языко-независимая модель документа (VL IR). */
  toIR(text: string): VlDocumentIR;

  // ── markdown-рендер (headless) ──────────────────────────────────────────
  /** Markdown с VL-конструкциями → HTML (общий markdown-it конвейер). */
  renderMarkdown(text: string): string;
  /** Инлайн-markdown → HTML (без обёртки `<p>`). */
  renderInline(text: string): string;
}

/** Текущая версия контракта API. */
export const API_VERSION = 2;

/** Создаёт API по версии плагина. */
export function createApi(version: string): VlMarkdownApi {
  // Один конвейер на API: плагины markdown-it идемпотентно зарегистрированы.
  const md: MarkdownIt = createVLMarkdown();

  return {
    version,
    apiVersion: API_VERSION,

    parseDocument(text) {
      // Единый разбор: и «богатая» модель, и IR — из `parseModel`.
      const m = parseModel(text);
      return {
        fences: m.fences,
        directives: m.directives,
        math: m.math,
        numlist: m.numlist,
        tables: m.tables,
        grid: m.grids,
        defLists: m.defLists,
        columns: m.columns,
        labels: new Map(m.ir.labels.map((l) => [l.id, { kind: l.kind, num: l.num, line: l.line }])),
        citedKeys: m.ir.citedKeys,
      };
    },

    parseFences: (text) => parseModel(text).fences,

    fenceAt(text, offset) {
      const line = text.slice(0, Math.max(0, offset)).split("\n").length - 1;
      return (
        parseModel(text).fences.find((block) => line >= block.startLine && line <= block.endLine) ??
        null
      );
    },

    collectLabels(text) {
      return new Map(
        parseModel(text).ir.labels.map((l) => [l.id, { kind: l.kind, num: l.num, line: l.line }])
      );
    },

    collectCitedKeys: (text) => parseModel(text).ir.citedKeys,

    toIR: parseIR,

    renderMarkdown(text) {
      return renderFragment(md, text);
    },

    renderInline(text) {
      return renderInline(md, text);
    },
  };
}
