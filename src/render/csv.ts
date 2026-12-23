/**
 * `{csv-table}` — таблица из CSV. Свой разбор (без зависимостей), чистая функция.
 */

import { escapeHtml } from "../util";

export interface CsvParseOptions {
  delim: string;
  quote: string;
  escape: string;
  keepspace: boolean;
}

/** Разрешает `:delim:` (`,`, `tab`, `space` или один символ). */
export function resolveDelim(value: string): string {
  const v = (value || ",").trim();
  if (v === "tab" || v === "\\t") return "\t";
  if (v === "space" || v === " ") return " ";
  return v[0] || ",";
}

/** RFC4180-подобный разбор CSV (кавычки, удвоение кавычки как escape). */
export function parseCsv(text: string, opts: CsvParseOptions): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/\r\n?/g, "\n");
  const pushField = (): void => {
    row.push(opts.keepspace ? field : field.trim());
    field = "";
  };
  const pushRow = (): void => {
    pushField();
    rows.push(row);
    row = [];
  };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === opts.escape && src[i + 1] === opts.quote) {
        field += opts.quote;
        i++;
      } else if (c === opts.quote) {
        inQuotes = false;
      } else {
        field += c;
      }
      continue;
    }
    if (c === opts.quote) inQuotes = true;
    else if (c === opts.delim) pushField();
    else if (c === "\n") pushRow();
    else field += c;
  }
  if (field !== "" || row.length) pushRow();
  return rows.filter((r) => r.some((c) => c !== ""));
}

export interface CsvTableOptions {
  headerRows: number;
  align: string;
  caption: string;
  label: string;
  cls: string;
}

/** Строки CSV → `<table>` (HTML). `null`, если данных нет. */
export function csvTableHtml(rows: string[][], opts: CsvTableOptions): string | null {
  if (!rows.length) return null;
  const width = Math.max(...rows.map((r) => r.length));
  const norm = (r: string[]): string[] => {
    const c = r.slice(0, width);
    while (c.length < width) c.push("");
    return c;
  };
  const headRows = opts.headerRows > 0 ? rows.slice(0, opts.headerRows).map(norm) : [];
  const bodyRows = rows.slice(opts.headerRows).map(norm);
  const classes = ["vl-csv-table", opts.align ? `vl-align-${opts.align}` : "", opts.cls]
    .filter(Boolean)
    .join(" ");
  const id = opts.label ? ` id="${escapeHtml(opts.label)}"` : "";
  const caption = opts.caption ? `<caption>${escapeHtml(opts.caption)}</caption>` : "";
  const thead = headRows.length
    ? `<thead>${headRows.map((r) => `<tr>${r.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>`).join("")}</thead>`
    : "";
  const tbody = `<tbody>${bodyRows
    .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
    .join("")}</tbody>`;
  return `<table class="${classes}"${id}>${caption}${thead}${tbody}</table>`;
}
