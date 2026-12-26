/**
 * Иерархические нумерованные списки `:::{numlist}` (VL Markdown Pure, §3).
 *
 * Однострочная директива `:::{numlist} <стили>[,nodot]` задаёт схему нумерации
 * для последующих строк-пунктов до следующей директивы:
 *   • пункт — `; текст` (уровень по отступу: 2 пробела = 1 уровень);
 *   • пункт-заголовок — `## ; текст` (уровень по числу `#`).
 *
 * Разбор — по **исходнику**: Obsidian в DOM срезает ведущие пробелы (и может
 * превратить глубокий отступ в код-блок), поэтому уровень восстановим только из
 * текста заметки. Функции чистые (без Obsidian) и тестируются на `node:test`.
 *
 * Стили счётчиков (до 6 уровней, через `,`):
 *   `a`/`A` — латиница (строчные/прописные), `б`/`Б` — кириллица,
 *   `i`/`I` — римские, `1` — арабские, `x`/`X` — hex (нижний/верхний).
 * Флаг `nodot` — без завершающей точки. Разделитель уровней — всегда `.`.
 */

export type NumlistStyle = "a" | "A" | "б" | "Б" | "i" | "I" | "1" | "x" | "X";

export const NUMLIST_STYLES: readonly NumlistStyle[] = ["a", "A", "б", "Б", "i", "I", "1", "x", "X"];

const STYLE_SET = new Set<string>(NUMLIST_STYLES);

/** Максимум уровней (и стилей). */
export const MAX_NUMLIST_LEVELS = 6;

/** Строка-директива `:::{numlist} …` (в т.ч. `::: {numlist}`). */
export const NUMLIST_DIRECTIVE_RE = /^\s*:::\s*\{numlist\}(?:\s+(.*?))?\s*$/;

/** Похоже ли на директиву numlist (для исключения из разбора `:::`-фенсов). */
export function isNumlistDirectiveText(text: string): boolean {
  return /^\s*:::\s*\{numlist\}(?![\w-])/.test(text);
}

export interface NumlistScheme {
  styles: NumlistStyle[];
  /** Без завершающей точки. */
  nodot: boolean;
}

export interface NumlistDirective {
  /** 0-based номер строки директивы. */
  line: number;
  /** Схема; `null` — пустая директива (сброс счётчиков). */
  scheme: NumlistScheme | null;
}

export interface NumlistItem {
  /** 0-based номер строки пункта. */
  line: number;
  /** Уровень 1..6. */
  level: number;
  /** Готовый номер без текста, напр. `I.Б.1`; пустая строка — нумерация выключена. */
  number: string;
  /** Уровень заголовка 1..6 или `null` (обычный пункт). */
  heading: number | null;
  /** Текст пункта без маркера и номера. */
  text: string;
  /** Метка `{#kind:label}` из текста пункта (для кросс-ссылок). */
  label: NumlistLabel | null;
}

/** Метка пункта `{#kind:label}`. */
export interface NumlistLabel {
  kind: string;
  key: string;
}

export interface NumlistParse {
  directives: NumlistDirective[];
  items: NumlistItem[];
}

const PLAIN_RE = /^([ \t]*);[ \t]+(.*?)\s*$/;
const HEADING_RE = /^([ \t]*)(#{1,6})[ \t]+;[ \t]+(.*?)\s*$/;
const FENCE_RE = /^\s*(`{3,}|~{3,})/;
const LABEL_RE = /\{#([a-zA-Z]+):([^}\s]+)\}/;

/** Метка `{#kind:label}` из текста пункта. */
function extractLabel(text: string): NumlistLabel | null {
  const m = LABEL_RE.exec(text);
  return m ? { kind: m[1], key: m[2] } : null;
}

/** Ширина отступа (табуляция = 2 пробела). */
function indentWidth(ws: string): number {
  let n = 0;
  for (const ch of ws) n += ch === "\t" ? 2 : 1;
  return n;
}

/** Разбирает аргумент директивы: `I,Б,A,1,a,nodot` → схема (или `null` — сброс). */
export function parseNumlistScheme(arg: string): NumlistScheme | null {
  const tokens = (arg ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const nodot = tokens.includes("nodot");
  const styles = tokens.filter((t): t is NumlistStyle => STYLE_SET.has(t)).slice(0, MAX_NUMLIST_LEVELS);
  if (styles.length === 0) return null;
  return { styles, nodot };
}

const LATIN = "abcdefghijklmnopqrstuvwxyz";
const CYRILLIC = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя";

const ROMAN_TABLE: ReadonlyArray<readonly [number, string]> = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

/** Excel-style: 1→`a`, 26→`z`, 27→`aa` (биективная система счисления). */
function excelStyle(n: number, alphabet: string): string {
  if (n <= 0) return "";
  const base = alphabet.length;
  let x = n;
  let out = "";
  while (x > 0) {
    x -= 1;
    out = alphabet[x % base] + out;
    x = Math.floor(x / base);
  }
  return out;
}

/** Римская запись 1..3999 (до `MMM` и далее); вне диапазона — десятичная. */
function roman(n: number): string {
  if (n < 1 || n > 3999) return String(n);
  let x = n;
  let out = "";
  for (const [v, sym] of ROMAN_TABLE) {
    while (x >= v) {
      out += sym;
      x -= v;
    }
  }
  return out;
}

/** Номер счётчика в заданном стиле. */
export function renderCounter(style: NumlistStyle, n: number): string {
  switch (style) {
    case "1":
      return String(n);
    case "a":
      return excelStyle(n, LATIN);
    case "A":
      return excelStyle(n, LATIN.toUpperCase());
    case "б":
      return excelStyle(n, CYRILLIC);
    case "Б":
      return excelStyle(n, CYRILLIC.toUpperCase());
    case "i":
      return roman(n).toLowerCase();
    case "I":
      return roman(n);
    case "x":
      return n.toString(16);
    case "X":
      return n.toString(16).toUpperCase();
  }
}

/**
 * Строит номер уровня `level`, продвигая счётчики: инкремент своего уровня и
 * сброс более глубоких. Отсутствующие предки считаются за 1 (нет «нулевых»
 * сегментов). Стиль берётся по уровню; `nodot` убирает завершающую точку.
 */
function advance(scheme: NumlistScheme, counters: number[], level: number): string {
  counters[level - 1] += 1;
  for (let k = level; k < counters.length; k += 1) counters[k] = 0;
  const parts: string[] = [];
  for (let k = 0; k < level; k += 1) parts.push(renderCounter(scheme.styles[k], counters[k] || 1));
  return parts.join(".") + (scheme.nodot ? "" : ".");
}

/**
 * Разбирает заметку: директивы и пункты с готовыми номерами.
 * Внутри код-фенсов строки не разбираются.
 */
export function parseNumlist(text: string): NumlistParse {
  const directives: NumlistDirective[] = [];
  const items: NumlistItem[] = [];
  const counters = new Array<number>(MAX_NUMLIST_LEVELS).fill(0);
  let scheme: NumlistScheme | null = null;
  let fence: string | null = null;

  const lines = (text ?? "").replace(/\r\n?/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    const fm = FENCE_RE.exec(line);
    if (fm) {
      const key = fm[1][0] + fm[1].length;
      if (fence === null) fence = key;
      else if (key === fence) fence = null;
      continue;
    }
    if (fence !== null) continue;

    const dir = NUMLIST_DIRECTIVE_RE.exec(line);
    if (dir) {
      const parsed = parseNumlistScheme(dir[1] ?? "");
      directives.push({ line: i, scheme: parsed });
      if (parsed) scheme = parsed;
      counters.fill(0);
      continue;
    }
    if (!scheme) continue;

    const hm = HEADING_RE.exec(line);
    if (hm) {
      const level = Math.min(hm[2].length, scheme.styles.length);
      items.push({
        line: i,
        level,
        number: advance(scheme, counters, level),
        heading: hm[2].length,
        text: hm[3],
        label: extractLabel(hm[3]),
      });
      continue;
    }
    const pm = PLAIN_RE.exec(line);
    if (pm) {
      const level = Math.min(Math.floor(indentWidth(pm[1]) / 2) + 1, scheme.styles.length);
      items.push({
        line: i,
        level,
        number: advance(scheme, counters, level),
        heading: null,
        text: pm[2],
        label: extractLabel(pm[2]),
      });
    }
  }

  return { directives, items };
}
