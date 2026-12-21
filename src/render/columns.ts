/**
 * Колонки (текстовый разбор, с номерами строк) — для live-preview виджетов.
 *
 * Разбирает `::::{grid} N` … `::::` с вложенными `:::{grid-item}` … `:::` и
 * рендерит `.vl-grid` / `.vl-grid-item`. (Reading view делает это DOM-трансформом
 * в blocks.ts; здесь нужен разбор исходника с позициями.)
 */

import type MarkdownIt from "markdown-it";

import { htmlFragment, makeEl } from "../util";
import { parseFenceInfo } from "./blocks";
import { renderFragment } from "./pipeline";

export interface ColumnItem {
  markdown: string;
}
export interface ColumnBlock {
  /** 0-based номера строк (включительно). */
  startLine: number;
  endLine: number;
  cols: number;
  items: ColumnItem[];
}

const OPEN_RE = /^\s*(:{3,})\s*(\S.*)?$/;
const CLOSE_RE = /^\s*(:{3,})\s*$/;

function openInfo(line: string): { colons: number; classes: string[]; arg: string } | null {
  const m = OPEN_RE.exec(line);
  if (!m || !m[2]) return null;
  const { classes, arg } = parseFenceInfo(m[2]);
  return { colons: m[1].length, classes, arg };
}

function closeColons(line: string): number {
  const m = CLOSE_RE.exec(line);
  return m ? m[1].length : 0;
}

function parseItems(lines: string[]): ColumnItem[] {
  const items: ColumnItem[] = [];
  let i = 0;
  while (i < lines.length) {
    const info = openInfo(lines[i]);
    if (info && info.classes.includes("grid-item")) {
      const colons = info.colons;
      let j = i + 1;
      while (j < lines.length && closeColons(lines[j]) < colons) j++;
      items.push({ markdown: lines.slice(i + 1, j).join("\n").trim() });
      i = j + 1;
      continue;
    }
    i++;
  }
  return items;
}

/** Находит блоки-сетки `::::{grid}` с позициями строк. */
export function parseColumnBlocks(text: string): ColumnBlock[] {
  const lines = text.split("\n");
  const blocks: ColumnBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const info = openInfo(lines[i]);
    if (info && info.classes.includes("grid")) {
      const colons = info.colons;
      let j = i + 1;
      while (j < lines.length && closeColons(lines[j]) < colons) j++;
      const endLine = Math.min(j, lines.length - 1);
      const cols = parseInt(info.arg, 10);
      blocks.push({
        startLine: i,
        endLine,
        cols: Number.isFinite(cols) && cols > 0 ? cols : 2,
        items: parseItems(lines.slice(i + 1, j)),
      });
      i = j + 1;
      continue;
    }
    i++;
  }
  return blocks;
}

/** Строит DOM `.vl-grid` из блока (содержимое ячеек — markdown). */
export function renderColumns(doc: Document, block: ColumnBlock, md: MarkdownIt): HTMLElement {
  const grid = makeEl(doc, "div", { class: "vl-grid" });
  grid.style.setProperty("--vl-cols", String(block.cols));
  for (const item of block.items) {
    const cell = makeEl(doc, "div", { class: "vl-grid-item" });
    if (item.markdown) cell.appendChild(htmlFragment(doc, renderFragment(md, item.markdown)));
    grid.appendChild(cell);
  }
  return grid;
}
