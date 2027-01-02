/**
 * VL Document IR — единый структурный разбор документа.
 *
 * `parseModel(text)` — каноническая точка: один проход разбирает все
 * конструкции и отдаёт и «богатую» модель (для Live Preview/reading), и
 * сериализуемый IR (для API/конформанса).
 *
 * Модуль чистый (без Obsidian/DOM): строится из существующих структурных
 * парсеров. HTML/рендер в IR не входит — только структура и позиции строк.
 */

import { collectCitedKeys } from "./citations";
import { codeLineMask } from "./code-regions";
import { parseColumnBlocks, type ColumnBlock } from "./columns";
import { parseDefListRanges, type DefListRange } from "./deflist";
import { parseFenceBlocks, type FenceBlock } from "./fences";
import { parseFootnotes, type IrFootnote } from "./footnotes";
import { findGridBlocks, type GridBlock } from "./grid-table";
import { parseHeadings, type IrHeading } from "./headings";
import { parseMathFences, type MathFence } from "./math";
import { findTableBlockRanges, parseTableCaption, type TableBlockRange } from "./mmd-table";
import { parseDirectiveFences, type DirectiveFence } from "./myst";
import { collectLabelsWithNumlist } from "./note-index";
import { parseNumlist, type NumlistParse } from "./numlist";
import type { Diagnostic } from "./issue";

export const IR_VERSION = 1;

export interface IrRange {
  startLine: number;
  endLine: number;
}

export interface IrFence extends IrRange {
  colons: number;
  classes: string[];
  id: string | null;
  arg: string;
}

export interface IrDirective extends IrRange {
  name: string;
  arg: string;
  options: Record<string, string>;
}

export interface IrMath extends IrRange {
  content: string;
}

export interface IrNumlistDirective {
  line: number;
  scheme: { styles: string[]; nodot: boolean } | null;
}

export interface IrNumlistItem {
  line: number;
  level: number;
  number: string;
  heading: number | null;
  text: string;
  label: { kind: string; key: string } | null;
}

export interface IrTable extends IrRange {
  caption: string | null;
  label: string | null;
}

export interface IrDefList extends IrRange {
  term: string;
  defs: number;
}

export interface IrColumns extends IrRange {
  cols: number;
  items: number;
}

export interface IrPageBreak {
  line: number;
}

export interface IrLabel {
  id: string;
  kind: string;
  num: number | string;
  line?: number;
}

export interface VlDocumentIR {
  irVersion: number;
  fences: IrFence[];
  directives: IrDirective[];
  math: IrMath[];
  numlist: { directives: IrNumlistDirective[]; items: IrNumlistItem[] };
  tables: IrTable[];
  grids: IrRange[];
  pageBreaks: IrPageBreak[];
  defLists: IrDefList[];
  columns: IrColumns[];
  labels: IrLabel[];
  citedKeys: string[];
  /** Заголовки с атрибутами/меткой (только если есть; см. `headings.ts`). */
  headings?: IrHeading[];
  /** Сноски (только если есть; см. `footnotes.ts`). */
  footnotes?: IrFootnote[];
  /** Необязательные диагностики разбора (общие коды — spec/shared/issues.json). */
  issues?: Diagnostic[];
}

/** «Богатая» модель (то, что нужно рендерам) + сериализуемый IR. */
export interface VlDocumentModel {
  ir: VlDocumentIR;
  fences: FenceBlock[];
  directives: DirectiveFence[];
  math: MathFence[];
  numlist: NumlistParse;
  tables: TableBlockRange[];
  grids: GridBlock[];
  defLists: DefListRange[];
  columns: ColumnBlock[];
}

export interface ParseModelOptions {
  /** Инлайн-рендер ячеек grid-таблиц (обычно `renderInline(md, t)`). */
  inline?: (text: string) => string;
}

/** Фенс `` ```math `` и директивы — это VL-разметка, а не пример кода. */
function isVLFence(info: string): boolean {
  return info.startsWith("{") || info === "math";
}

/** Текст с «выключенными» по маске строками (номера строк сохраняются). */
function blankBy(text: string, mask: boolean[]): string {
  if (!mask.some(Boolean)) return text;
  const lines = text.split(/\r?\n/);
  return lines.map((line, i) => (mask[i] ? "" : line)).join("\n");
}

/** Подпись и метка таблицы из блока строк (caption-строка входит в блок). */
function tableCaption(lines: string[]): { caption: string | null; label: string | null } {
  for (const line of lines) {
    if (!line.trim()) continue;
    const parsed = parseTableCaption(line);
    if (parsed) return { caption: parsed.text, label: parsed.label };
  }
  return { caption: null, label: null };
}

/** Маски текста: all-code, и «код погашен, VL-фенсы оставлены». */
export interface MaskedTexts {
  mask: boolean[];
  /** Код-фенсы погашены, но VL-фенсы (`{…}`/math) оставлены. */
  vlText: string;
  /** Погашены все строки внутри код-фенсов. */
  plainText: string;
}

export function maskTexts(text: string): MaskedTexts {
  const mask = codeLineMask(text);
  return {
    mask,
    vlText: blankBy(text, codeLineMask(text, isVLFence)),
    plainText: blankBy(text, mask),
  };
}

/**
 * Канонический разбор документа: все конструкции за один проход.
 * Код-фенсы маскируются там, где это нужно (как в Live Preview).
 */
export function parseModel(text: string, opts: ParseModelOptions = {}): VlDocumentModel {
  const { vlText, plainText } = maskTexts(text);

  const fences = parseFenceBlocks(plainText);
  const directives = parseDirectiveFences(vlText);
  const math = parseMathFences(vlText);
  const numlist = parseNumlist(text);
  const tables = findTableBlockRanges(vlText);
  const grids = findGridBlocks(vlText, opts.inline);
  const defLists = parseDefListRanges(plainText);
  const columns = parseColumnBlocks(vlText);

  const pageBreaks = plainText
    .split(/\r?\n/)
    .map((line, i) => ({ line, i }))
    .filter(({ line }) => /^\/\/\/$/.test(line.trim()))
    .map(({ i }) => ({ line: i }));

  const labels: IrLabel[] = [...collectLabelsWithNumlist(text, true).entries()]
    .map(([id, info]) => ({ id, kind: info.kind, num: info.num, line: info.line }))
    .sort((a, b) => (a.line ?? 0) - (b.line ?? 0) || a.id.localeCompare(b.id));

  const ir: VlDocumentIR = {
    irVersion: IR_VERSION,
    fences: fences.map((b) => ({
      startLine: b.startLine,
      endLine: b.endLine,
      colons: b.node.info.colons,
      classes: [...b.node.info.classes],
      id: b.node.info.id,
      arg: b.node.info.arg,
    })),
    directives: directives.map((d) => ({
      startLine: d.startLine,
      endLine: d.endLine,
      name: d.name,
      arg: d.arg,
      options: { ...d.options },
    })),
    math: math.map((m) => ({ startLine: m.startLine, endLine: m.endLine, content: m.content })),
    numlist: {
      directives: numlist.directives.map((d) => ({
        line: d.line,
        scheme: d.scheme ? { styles: [...d.scheme.styles], nodot: d.scheme.nodot } : null,
      })),
      items: numlist.items.map((it) => ({
        line: it.line,
        level: it.level,
        number: it.number,
        heading: it.heading,
        text: it.text,
        label: it.label ? { kind: it.label.kind, key: it.label.key } : null,
      })),
    },
    tables: tables.map((r) => {
      const cap = tableCaption(r.lines);
      return { startLine: r.startLine, endLine: r.endLine, caption: cap.caption, label: cap.label };
    }),
    grids: grids.map((g) => ({ startLine: g.startLine, endLine: g.endLine })),
    pageBreaks,
    defLists: defLists.map((d) => ({
      startLine: d.startLine,
      endLine: d.endLine,
      term: d.term,
      defs: d.defs.length,
    })),
    columns: columns.map((c) => ({
      startLine: c.startLine,
      endLine: c.endLine,
      cols: c.cols,
      items: c.items.length,
    })),
    labels,
    citedKeys: collectCitedKeys(text),
    issues: [],
  };

  // Заголовки/сноски добавляем только когда они есть (иначе IR не меняется).
  const headings = parseHeadings(text);
  if (headings.length) ir.headings = headings;
  const footnotes = parseFootnotes(text);
  if (footnotes.length) ir.footnotes = footnotes;

  return { ir, fences, directives, math, numlist, tables, grids, defLists, columns };
}

/** Каноническая точка структурного разбора (IR). */
export function parseIR(text: string): VlDocumentIR {
  return parseModel(text).ir;
}

/** Строит сериализуемую IR-модель документа (алиас `parseIR`). */
export function toIR(text: string): VlDocumentIR {
  return parseIR(text);
}

/* ── Кэш разбора по ключу (обычно `sourcePath`) ───────────────────────────── */

const modelCache = new Map<string, VlDocumentModel>();

/** `parseModel` с кэшем по ключу (для reading view: ключ — путь заметки). */
export function parseModelCached(
  key: string,
  text: string,
  inline?: (t: string) => string
): VlDocumentModel {
  let model = modelCache.get(key);
  if (!model) {
    model = parseModel(text, inline ? { inline } : {});
    if (modelCache.size > 20) modelCache.clear();
    modelCache.set(key, model);
  }
  return model;
}

/** Сброс кэша моделей (при изменении/удалении заметки). */
export function clearModelCache(): void {
  modelCache.clear();
}
