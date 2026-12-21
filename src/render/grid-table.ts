/**
 * Pandoc-style grid-таблицы `+---+`/`| … |` → HTML (порт `_core/grid_tables.py`).
 * В Obsidian чтении они не разбираются (видны текстом) — рендерим сами.
 */

import { escapeHtml } from "../util";

export type InlineRenderer = (text: string) => string;

const BORDER_RE = /^\s*\+(?:[-=:]+\+)+\s*$/;

function isBorder(line: string): boolean {
  return BORDER_RE.test(line);
}

function columnsOf(border: string): Array<[number, number]> {
  const plus: number[] = [];
  for (let i = 0; i < border.length; i++) if (border[i] === "+") plus.push(i);
  const cols: Array<[number, number]> = [];
  for (let c = 0; c < plus.length - 1; c++) cols.push([plus[c] + 1, plus[c + 1]]);
  return cols;
}

function renderGrid(block: string[], inline: InlineRenderer): string {
  const columns = columnsOf(block[0]);
  const rows: string[][] = [];
  let cells: string[][] | null = null;
  let headerRows = 0;
  for (const line of block.slice(1)) {
    if (isBorder(line)) {
      if (cells) {
        rows.push(cells.map((parts) => parts.join(" ").trim()));
        cells = null;
      }
      if (line.includes("=") && !headerRows) headerRows = rows.length;
      continue;
    }
    if (!cells) cells = columns.map(() => []);
    columns.forEach(([start, end], idx) => {
      const part = end <= line.length ? line.slice(start, end) : line.slice(start);
      cells![idx].push(part.trim());
    });
  }
  if (cells) rows.push(cells.map((parts) => parts.join(" ").trim()));

  const width = columns.length;
  const norm = rows.map((row) => [...row, ...Array.from({ length: width }, () => "")].slice(0, width));
  const cell = (tag: string, value: string) => `<${tag}>${value ? inline(value) : ""}</${tag}>`;

  const head = norm.slice(0, headerRows);
  const body = norm.slice(headerRows);
  const parts = ['<table class="vl-grid-table">'];
  if (head.length) {
    parts.push("<thead>");
    for (const row of head) parts.push("<tr>" + row.map((c) => cell("th", c)).join("") + "</tr>");
    parts.push("</thead>");
  }
  parts.push("<tbody>");
  for (const row of body) parts.push("<tr>" + row.map((c) => cell("td", c)).join("") + "</tr>");
  parts.push("</tbody></table>");
  return parts.join("");
}

export interface GridBlock {
  startLine: number;
  endLine: number;
  lines: string[];
  html: string;
}

/** Находит grid-таблицы в тексте (вне код-фенсов) и рендерит их в HTML. */
export function findGridBlocks(text: string, inline: InlineRenderer = escapeHtml): GridBlock[] {
  const lines = text.split(/\r?\n/);
  const blocks: GridBlock[] = [];
  let inCode = false;
  let i = 0;
  while (i < lines.length) {
    const fence = /^\s*(`{3,}|~{3,})/.exec(lines[i]);
    if (fence) {
      inCode = !inCode;
      i++;
      continue;
    }
    if (inCode || !isBorder(lines[i])) {
      i++;
      continue;
    }
    let j = i;
    const block: string[] = [];
    while (j < lines.length) {
      const l = lines[j];
      if (isBorder(l) || l.trimStart().startsWith("|")) {
        block.push(l);
        j++;
      } else break;
    }
    if (block.length >= 3 && isBorder(block[0]) && isBorder(block[block.length - 1])) {
      blocks.push({ startLine: i, endLine: j - 1, lines: block, html: renderGrid(block, inline) });
      i = j;
    } else {
      i++;
    }
  }
  return blocks;
}
