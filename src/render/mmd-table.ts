/**
 * MultiMarkdown-таблицы → HTML (порт семантики `_core/mmd_tables.py` VaultLine).
 *
 * Поддержано: caption `[ … ]`, colspan `||`, rowspan `^^`, multibody (несколько
 * `<tbody>` по пустой строке), выравнивание (`:---`).
 *
 * Модуль чистый (без DOM/Obsidian) — легко тестируется.
 */

export type Align = "left" | "center" | "right";

export interface MmdTableOptions {
  /** Инлайн-рендер содержимого ячейки (markdown → HTML). По умолчанию — escape. */
  inline?: (text: string) => string;
  /** CSS-класс таблицы. */
  className?: string;
}

interface Cell {
  html: string;
  colspan: number;
  rowspan: number;
  align: Align;
  /** Ячейка `^^` — «поднять» в столбец выше. */
  up: boolean;
}

/** Разделитель столбцов; `+` — суффикс «перенос в LaTeX» (VL §5). */
const DELIM_RE = /^\s*\|?\s*:?-+:?\s*\+?(?:\|\s*:?-+:?\s*\+?)*\|?\s*\+?\s*$/;
const CAPTION_RE = /^\s*\[(.+?)\]\s*$/;
/** Алиасы подписи (Приложение A): `Table: …` / `: …`. */
const CAPTION_NAMED_RE = /^(?:Table|Figure|Source|Listing|Listings)\s*[:.]\s*(.+)$/i;
const CAPTION_COLON_RE = /^:(?!:)\s*(.+)$/;
/** Метка в конце строки подписи: `[ … ] {#tbl:params}`. */
const CAPTION_LABEL_RE = /\{#([A-Za-z]+):([^}\s]+)\}\s*$/;

/**
 * Разбирает строку-подпись таблицы: канон `[ … ]`, алиасы `Table: …` / `: …`,
 * опциональная метка `{#tbl:id}` в конце. `null` — не подпись.
 */
export function parseTableCaption(line: string): { text: string; label: string | null } | null {
  const raw = line.trim();
  if (!raw || isTableRow(raw)) return null;

  let rest = raw;
  let label: string | null = null;
  const lm = CAPTION_LABEL_RE.exec(raw);
  if (lm) {
    label = `${lm[1]}:${lm[2]}`;
    rest = raw.slice(0, lm.index).trim();
  }
  if (!rest) return null;

  const bracketed = CAPTION_RE.exec(rest);
  const named = bracketed ? null : CAPTION_NAMED_RE.exec(rest);
  const colon = bracketed || named ? null : CAPTION_COLON_RE.exec(rest);
  const text = (bracketed?.[1] ?? named?.[1] ?? colon?.[1] ?? "").trim();
  return text ? { text, label } : null;
}
const ESC_PIPE = "\u0000PIPE\u0000";

/** Строка таблицы: начинается и кончается `|` (не текст с `|` внутри). */
const ROW_RE = /^[ \t]*\|.*\|[ \t]*$/;

export function isTableRow(line: string): boolean {
  return ROW_RE.test(line);
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
}

function defaultInline(text: string): string {
  return escapeHtml(text);
}

/** Разбивает строку на ячейки. Пустая строка-ячейка (`''`) = маркер colspan. */
function splitRow(line: string): string[] {
  const safe = line.replace(/\\\|/g, ESC_PIPE).trim();
  let s = safe;
  if (!s.startsWith("|")) s = "|" + s;
  if (!s.endsWith("|")) s = s + "|";
  return s
    .split("|")
    .slice(1, -1)
    .map((p) => p.split(ESC_PIPE).join("|"));
}

function parseAlignment(line: string): Align[] {
  return splitRow(line).map((c) => {
    // `+` — суффикс «перенос в LaTeX», на выравнивание не влияет.
    const t = c.trim().replace(/\+$/, "");
    const left = t.startsWith(":");
    const right = t.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    return "left";
  });
}

function buildCells(line: string, align: Align[], inline: (t: string) => string): Cell[] {
  const cells: Cell[] = [];
  for (const part of splitRow(line)) {
    if (part === "") {
      // `||` — слияние по столбцам с предыдущей ячейкой.
      if (cells.length) cells[cells.length - 1].colspan += 1;
      continue;
    }
    const text = part.trim();
    const up = text === "^^";
    cells.push({
      html: up ? "" : inline(text),
      colspan: 1,
      rowspan: 1,
      align: align[cells.length] ?? "left",
      up,
    });
  }
  return cells;
}

/** Применяет rowspan (ячейки `^^` поднимаются в столбец выше, в пределах тела). */
function applyRowspan(rows: Cell[][]): Cell[][] {
  let prevMap = new Map<number, Cell>();
  const out: Cell[][] = [];
  for (const row of rows) {
    const curMap = new Map<number, Cell>();
    const visible: Cell[] = [];
    let col = 0;
    for (const cell of row) {
      while (curMap.has(col)) col += 1;
      if (cell.up) {
        const anchor = prevMap.get(col);
        if (anchor) {
          anchor.rowspan += 1;
          const span = anchor.colspan;
          for (let c = col; c < col + span; c++) curMap.set(c, anchor);
          col += span;
          continue;
        }
        // нет ячейки сверху — оставляем как пустую.
      }
      visible.push(cell);
      for (let c = col; c < col + cell.colspan; c++) curMap.set(c, cell);
      col += cell.colspan;
    }
    out.push(visible);
    prevMap = curMap;
  }
  return out;
}

function renderRow(row: Cell[], tag: "th" | "td"): string {
  const cells = row.map((cell) => {
    const attrs: string[] = [];
    if (cell.colspan > 1) attrs.push(`colspan="${cell.colspan}"`);
    if (cell.rowspan > 1) attrs.push(`rowspan="${cell.rowspan}"`);
    if (cell.align !== "left") attrs.push(`style="text-align:${cell.align}"`);
    const a = attrs.length ? " " + attrs.join(" ") : "";
    return `<${tag}${a}>${cell.html}</${tag}>`;
  });
  return `<tr>${cells.join("")}</tr>`;
}

/** Есть ли у таблицы MMD-возможности (иначе не трогаем — GFM от Obsidian). */
export function isMmdTable(lines: string[]): boolean {
  if (lines.some((l) => l.includes("||"))) return true;
  if (lines.some((l) => l.trim() === "^^" || /(^|\|)\s*\^\^\s*(\||$)/.test(l))) return true;
  if (lines.some((l) => !isTableRow(l) && parseTableCaption(l))) return true;
  // `+` в разделителе — суффикс «перенос в LaTeX» (VL §5).
  if (lines.some((l) => l.includes("+") && DELIM_RE.test(l))) return true;
  // multibody: пустая строка между строками таблицы
  for (let i = 1; i < lines.length - 1; i++) {
    if (lines[i].trim() === "" && isTableRow(lines[i - 1]) && isTableRow(lines[i + 1])) return true;
  }
  return false;
}

/** Подпись таблицы из блока (любая форма строки-подписи) или null. */
export function tableCaption(lines: string[]): string | null {
  for (const line of lines) {
    const parsed = parseTableCaption(line);
    if (parsed) return parsed.text;
  }
  return null;
}

/** Рендерит блок-таблицу (с опциональной caption-строкой) в HTML или null. */
export function renderMmdTable(lines: string[], options: MmdTableOptions = {}): string | null {
  const inline = options.inline ?? defaultInline;
  const className = options.className ?? "vl-mmd-table";

  const work = lines.slice();
  let caption: string | null = null;
  let captionLabel: string | null = null;
  for (let i = 0; i < work.length; i++) {
    const parsed = parseTableCaption(work[i]);
    if (!parsed) continue;
    caption = parsed.text;
    captionLabel = parsed.label;
    work.splice(i, 1);
    break;
  }

  const delimIdx = work.findIndex((l) => DELIM_RE.test(l));
  if (delimIdx < 1) return null;

  // Остальные (кроме шапки/делимитера) — только строки таблицы или пустые.
  const bodyLines = work.slice(delimIdx + 1);
  for (const l of bodyLines) {
    if (l.trim() !== "" && !isTableRow(l)) return null;
  }

  const align = parseAlignment(work[delimIdx]);
  const header = buildCells(work[delimIdx - 1], align, inline);

  // Разбиваем тело на группы по пустым строкам (multibody).
  const groups: string[][] = [];
  let cur: string[] = [];
  for (const l of bodyLines) {
    if (l.trim() === "") {
      if (cur.length) groups.push(cur);
      cur = [];
      continue;
    }
    cur.push(l);
  }
  if (cur.length) groups.push(cur);

  const bodies = groups.map((g) => applyRowspan(g.map((l) => buildCells(l, align, inline))));
  const headHtml = renderRow(header, "th");
  const bodyHtml = bodies
    .map((rows) => `<tbody>${rows.map((r) => renderRow(r, "td")).join("")}</tbody>`)
    .join("");

  // Метка `{#tbl:id}` из строки подписи → якорь (сама метка из текста убрана).
  const labelAnchor = captionLabel ? `<span class="vl-label" id="${escapeHtml(captionLabel)}"></span>` : "";
  const cap = caption ? `<caption>${inline(caption)}${labelAnchor}</caption>` : "";
  return `<table class="${className}">${cap}<thead>${headHtml}</thead>${bodyHtml}</table>`;
}

export interface TableBlockRange {
  lines: string[];
  /** 0-based номера строк блока (включительно). */
  startLine: number;
  endLine: number;
}

/**
 * Находит табличные блоки в markdown-тексте (по порядку) с номерами строк;
 * блок включает multibody-продолжения и caption-строку `[ … ]`.
 */
export function findTableBlockRanges(text: string): TableBlockRange[] {
  const lines = text.split(/\r?\n/);
  const blocks: TableBlockRange[] = [];
  let i = 0;
  while (i < lines.length) {
    if (!isTableRow(lines[i])) {
      i++;
      continue;
    }
    const startLine = i;
    const block: string[] = [];
    while (i < lines.length) {
      if (isTableRow(lines[i])) {
        block.push(lines[i]);
        i++;
        continue;
      }
      if (lines[i].trim() === "") {
        let j = i;
        while (j < lines.length && lines[j].trim() === "") j++;
        if (
          j < lines.length &&
          isTableRow(lines[j]) &&
          !DELIM_RE.test(lines[j]) &&
          !DELIM_RE.test(lines[j + 1] ?? "")
        ) {
          block.push("");
          i = j;
          continue;
        }
      }
      break;
    }
    // Таблица без разделителя `|---|` — не таблица (напр. строки grid-таблицы
    // Pandoc `| … |` между `+---+`): пропускаем, не сдвигая соответствие DOM↔источник.
    if (!block.some((l) => DELIM_RE.test(l))) continue;
    if (i < lines.length && !isTableRow(lines[i]) && parseTableCaption(lines[i])) {
      block.push(lines[i]);
      i++;
    }
    blocks.push({ lines: block, startLine, endLine: i - 1 });
  }
  return blocks;
}

/** Число групп строк (multibody) в блоке — сколько `<table>` сделал бы GFM. */
export function countTableGroups(lines: string[]): number {
  const delimIdx = lines.findIndex((l) => DELIM_RE.test(l));
  if (delimIdx < 0) return 1;
  let groups = 0;
  let inGroup = false;
  for (const l of lines.slice(delimIdx + 1)) {
    if (isTableRow(l)) {
      inGroup = true;
    } else if (l.trim() === "") {
      if (inGroup) groups++;
      inGroup = false;
    }
  }
  if (inGroup) groups++;
  return Math.max(1, groups);
}

/** Версия без позиций (для reading view). */
export function findTableBlocks(text: string): string[][] {
  return findTableBlockRanges(text).map((r) => r.lines);
}

/** Нормализованные ячейки шапки таблицы (для сопоставления с DOM). */
export function headerCells(lines: string[]): string[] {
  const di = lines.findIndex((l) => DELIM_RE.test(l));
  const headerLine = di > 0 ? lines[di - 1] : lines.find((l) => isTableRow(l)) ?? "";
  return splitRow(headerLine).map((c) => c.trim().replace(/\s+/g, " ").toLowerCase());
}

/** Нормализованный текст строки-строки таблицы (для поиска «остатков» multibody). */
export function normalizeRowText(line: string): string {
  return line.replace(/\s+/g, " ").trim().toLowerCase();
}
