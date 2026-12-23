/**
 * MyST-директивы: классификация, разбор опций и тела (чистые функции).
 *
 * Рендеринг (callout/`figure`/`dl`/…) — в `directives.ts` (нужен Obsidian API).
 * Здесь — то, что можно протестировать без Obsidian.
 */

import { constructLabel } from "./labels";
import { codeLineMask } from "./code-regions";

/** Имена-«выноски» → тип Obsidian-callout (`> [!type]`). */
export const ADMONITIONS: Record<string, string> = {
  note: "note",
  tip: "tip",
  hint: "tip",
  important: "important",
  warning: "warning",
  caution: "warning",
  attention: "warning",
  danger: "danger",
  error: "danger",
  seealso: "info",
  info: "info",
  todo: "todo",
  abstract: "abstract",
  summary: "abstract",
  tldr: "abstract",
  example: "example",
  quote: "quote",
  cite: "quote",
  success: "success",
  check: "success",
  done: "success",
  question: "question",
  help: "question",
  faq: "question",
  failure: "danger",
  fail: "danger",
  missing: "danger",
  bug: "danger",
  dropdown: "note",
};

/** Директивы, которые рендерятся как выноска (в т.ч. с версией). */
export const ADMONITION_NAMES = new Set<string>([
  ...Object.keys(ADMONITIONS),
  "admonition",
  "versionadded",
  "versionchanged",
]);

export type DirectiveOptions = Record<string, string>;

export interface ParsedDirective {
  options: DirectiveOptions;
  body: string;
}

/** Разбирает `:key: value`-опции в начале тела директивы. */
export function parseDirectiveOptions(text: string): ParsedDirective {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const options: DirectiveOptions = {};
  let i = 0;
  while (i < lines.length) {
    const m = /^\s*:([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i]);
    if (!m) break;
    options[m[1].toLowerCase()] = m[2];
    i++;
  }
  if (lines[i]?.trim() === "") i++;
  return { options, body: lines.slice(i).join("\n") };
}

/** Тип callout для выноски (учитывает `:class: warning` и т. п.). */
export function admonitionType(name: string, options: DirectiveOptions): string {
  for (const cls of (options.class ?? "").split(/\s+/)) {
    if (ADMONITIONS[cls]) return ADMONITIONS[cls];
  }
  return ADMONITIONS[name] ?? "note";
}

/** Заголовок выноски (аргумент; для `{versionadded}` — «Добавлено в …»). */
export function admonitionTitle(name: string, arg: string): string {
  if (name === "versionadded") return `Добавлено в ${arg}`.trim();
  if (name === "versionchanged") return `Изменено в ${arg}`.trim();
  return arg.trim();
}

/** `body` → markdown-цитата (`> …`), как требует callout Obsidian. */
export function quoteMarkdown(body: string): string {
  return body
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => (l ? `> ${l}` : ">"))
    .join("\n");
}

/** `{list-table}`-тело (`* - cell` / `  - cell`) → GFM-таблица. */
export function listTableToMarkdown(body: string, headerRows = 0): string | null {
  const rows: string[][] = [];
  for (const line of body.replace(/\r\n?/g, "\n").split("\n")) {
    const row = /^\s*\*\s+-\s+(.*)$/.exec(line);
    const cell = /^\s+-\s+(.*)$/.exec(line);
    if (row) rows.push([row[1]]);
    else if (cell && rows.length) rows[rows.length - 1].push(cell[1]);
    else if (line.trim()) return null;
  }
  const width = rows[0]?.length ?? 0;
  if (!width || rows.some((r) => r.length !== width) || headerRows > 1) return null;
  const out = rows.map((r) => "| " + r.map((c) => c.replace(/\|/g, "\\|")).join(" | ") + " |");
  const divider = "| " + Array(width).fill("---").join(" | ") + " |";
  if (headerRows === 1) out.splice(1, 0, divider);
  else out.unshift("| " + Array(width).fill(" ").join(" | ") + " |", divider);
  return out.join("\n");
}

/** `{glossary}`-тело → пары «термин + определения» (отступ 2 пробела/таб). */
export function glossaryEntries(body: string): Array<{ term: string; defs: string[] }> {
  const lines = body.replace(/\r\n?/g, "\n").split("\n");
  const out: Array<{ term: string; defs: string[] }> = [];
  let i = 0;
  while (i < lines.length) {
    const term = lines[i].trim();
    if (!term) {
      i++;
      continue;
    }
    i++;
    const defs: string[] = [];
    while (i < lines.length && (lines[i].startsWith("  ") || lines[i].startsWith("\t") || !lines[i].trim())) {
      if (lines[i].trim()) defs.push(lines[i].trim());
      i++;
    }
    out.push({ term, defs });
  }
  return out;
}

/* ─────────────────────────── подстановки-переменные ─────────────────────────── */

/** Плоское/точечное значение из контекста (регистронезависимый фолбэк). */
export function lookupVar(ctx: Record<string, unknown>, path: string): unknown {
  let cur: unknown = ctx;
  for (const part of path.split(".")) {
    if (!cur || typeof cur !== "object") return undefined;
    const obj = cur as Record<string, unknown>;
    if (part in obj) {
      cur = obj[part];
      continue;
    }
    const key = Object.keys(obj).find((k) => k.toLowerCase() === part.toLowerCase());
    if (key === undefined) return undefined;
    cur = obj[key];
  }
  return cur;
}

/** Истинность значения в стиле VaultLine (`as_bool`). */
export function truthy(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value !== "string") return true;
  const s = value.trim().toLowerCase();
  return s !== "" && s !== "false" && s !== "0" && s !== "no" && s !== "off";
}

/* ─────────────────────────── условия {only}/{if} ─────────────────────────── */

interface Tok {
  t: "num" | "str" | "id" | "op";
  v: string;
  n?: number;
}

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === "==" || two === "!=" || two === "<=" || two === ">=") {
      out.push({ t: "op", v: two });
      i += 2;
      continue;
    }
    if (c === "<" || c === ">" || c === "(" || c === ")") {
      out.push({ t: "op", v: c });
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let str = "";
      while (j < src.length && src[j] !== c) {
        if (src[j] === "\\" && j + 1 < src.length) {
          str += src[j + 1];
          j += 2;
        } else {
          str += src[j];
          j++;
        }
      }
      out.push({ t: "str", v: str });
      i = j + 1;
      continue;
    }
    const num = /^-?\d+(?:\.\d+)?/.exec(src.slice(i));
    if (num) {
      out.push({ t: "num", v: num[0], n: Number(num[0]) });
      i += num[0].length;
      continue;
    }
    const id = /^[A-Za-z_][\w.-]*/.exec(src.slice(i));
    if (id) {
      out.push({ t: "id", v: id[0] });
      i += id[0].length;
      continue;
    }
    i++;
  }
  return out;
}

/** Примитив → строка (объекты не приводятся — против `[object Object]`). */
function strVal(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean" || typeof v === "bigint") return String(v);
  return "";
}

function eqVal(a: unknown, b: unknown): boolean {
  if (a === undefined || b === undefined) return a === b;
  if (typeof a === typeof b) return a === b;
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na === nb;
  return strVal(a) === strVal(b);
}

function cmpVal(a: unknown, b: unknown): number {
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return strVal(a).localeCompare(strVal(b));
}

/**
 * Безопасный вычислитель условий MyST (`==`, `!=`, `<`, `and`, `or`, `not`,
 * литералы, имена из контекста). Неизвестные имена — `undefined` (ложно).
 */
export function evalCondition(expr: string, env: Record<string, unknown>): boolean {
  const tokens = tokenize(expr);
  let pos = 0;
  const peek = (): Tok | undefined => tokens[pos];

  const primary = (): unknown => {
    const tok = peek();
    if (!tok) return undefined;
    if (tok.t === "op" && tok.v === "(") {
      pos++;
      const v = orExpr();
      if (peek()?.v === ")") pos++;
      return v;
    }
    if (tok.t === "id" && (tok.v === "not" || tok.v === "NOT")) {
      pos++;
      return !truthy(primary());
    }
    if (tok.t === "num") {
      pos++;
      return tok.n;
    }
    if (tok.t === "str") {
      pos++;
      return tok.v;
    }
    if (tok.t === "id") {
      pos++;
      const low = tok.v.toLowerCase();
      if (low === "true") return true;
      if (low === "false") return false;
      if (low === "none" || low === "null" || low === "nil") return undefined;
      return lookupVar(env, tok.v);
    }
    pos++;
    return undefined;
  };

  const comparison = (): unknown => {
    const left = primary();
    const tok = peek();
    if (tok?.t === "op" && ["==", "!=", "<", "<=", ">", ">="].includes(tok.v)) {
      pos++;
      const right = primary();
      switch (tok.v) {
        case "==":
          return eqVal(left, right);
        case "!=":
          return !eqVal(left, right);
        case "<":
          return cmpVal(left, right) < 0;
        case "<=":
          return cmpVal(left, right) <= 0;
        case ">":
          return cmpVal(left, right) > 0;
        default:
          return cmpVal(left, right) >= 0;
      }
    }
    return left;
  };

  const andExpr = (): unknown => {
    let left = comparison();
    while (peek()?.t === "id" && peek()!.v.toLowerCase() === "and") {
      pos++;
      const right = comparison();
      left = truthy(left) && truthy(right);
    }
    return left;
  };

  const orExpr = (): unknown => {
    let left = andExpr();
    while (peek()?.t === "id" && peek()!.v.toLowerCase() === "or") {
      pos++;
      const right = andExpr();
      left = truthy(left) || truthy(right);
    }
    return left;
  };

  try {
    return truthy(orExpr());
  } catch {
    return false;
  }
}

/**
 * Выполняется ли `{only}`/`{if}`-условие (семантика `_core/myst/preprocess.py`).
 * Неизвестные переменные дают `false` — как в VaultLine без `defines`.
 */
export function resolveConditional(
  name: string,
  arg: string,
  options: DirectiveOptions,
  env: Record<string, unknown>
): boolean {
  const expr = (arg || options.expr || "").trim();
  if (name === "if") return expr ? evalCondition(expr, env) : false;

  // `{only} linux` → определена ли переменная, иначе `linux == true`,
  // иначе `platform`/`edition`/сама переменная.
  const val = lookupVar(env, expr);
  let cond = val !== undefined ? truthy(val) : expr ? evalCondition(`${expr} == true`, env) : false;
  if (!cond && expr) {
    const platform = lookupVar(env, "platform");
    const edition = lookupVar(env, "edition");
    cond = platform === expr || edition === expr || truthy(lookupVar(env, expr));
  }
  return cond;
}

/* ─────────────────────────── указатель {index} ─────────────────────────── */

/** Термины из ролей `{index}`…`` (в порядке первого появления). */
export function collectIndexTerms(noteText: string): Array<{ term: string; display: string }> {
  // Цель не переносится на другую строку; примеры в инлайн-коде (`{index}`…``)
  // отсекаются проверкой предыдущего символа (без lookbehind — он не везде поддержан).
  const re = /\{index\}`([^`\n]+)`/g;
  const seen = new Set<string>();
  const out: Array<{ term: string; display: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(noteText))) {
    if (noteText[m.index - 1] === "`") continue;
    const raw = m[1].trim();
    const lt = /^(.*?)\s*<([^<>]+)>\s*$/.exec(raw);
    const display = lt ? lt[1].trim() || lt[2].trim() : raw;
    const term = lt ? lt[2].trim() : raw;
    const key = term.toLowerCase();
    if (!term || seen.has(key)) continue;
    seen.add(key);
    out.push({ term, display });
  }
  return out;
}

/* ─────────────────────────── сниппеты {{ snippet("…") }} ─────────────────────────── */

const SNIPPET_OPEN_RE = /<!--\s*vaultline:snippet\s+([A-Za-z0-9_.:-]+)\s*-->/;
const SNIPPET_CLOSE_RE = /<!--\s*\/vaultline:snippet\s*-->/;

/**
 * Тела сниппетов `<!-- vaultline:snippet name -->…<!-- /vaultline:snippet -->`.
 *
 * Маркеры **внутри блоков кода** игнорируются: там это пример разметки, а не
 * определение (иначе документация сниппета перекрывает настоящий).
 */
export function parseSnippets(text: string): Map<string, string> {
  const out = new Map<string, string>();
  const lines = text.split(/\r?\n/);
  const mask = codeLineMask(text);
  let name: string | null = null;
  let body: string[] = [];
  const close = (): void => {
    if (name && !out.has(name)) out.set(name, body.join("\n").trim());
    name = null;
    body = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (name === null) {
      if (mask[i]) continue; // маркер в код-блоке — пример, не определение
      const m = SNIPPET_OPEN_RE.exec(line);
      if (!m) continue;
      name = m[1];
      body = [];
      const rest = line.slice(m.index + m[0].length);
      const c = SNIPPET_CLOSE_RE.exec(rest);
      if (c) {
        if (rest.slice(0, c.index).trim()) body.push(rest.slice(0, c.index));
        close();
      }
      continue;
    }
    const c = SNIPPET_CLOSE_RE.exec(line);
    if (c) {
      if (line.slice(0, c.index).trim()) body.push(line.slice(0, c.index));
      close();
      continue;
    }
    body.push(line);
  }
  return out;
}

/* ─────────────────────────── ярлык конструкции для UI ─────────────────────────── */

/** Подпись блока в live edit: `{figure}`, `{include} _shared/intro.md`, `{if} …`. */
export function directiveConstruct(name: string, arg: string): string {
  return constructLabel("directive", { name, arg: arg.trim() });
}

/* ─────────────────────────── фенсы-директивы ─────────────────────────── */

export interface DirectiveFence {
  /** 0-based номера строк (включительно). */
  startLine: number;
  endLine: number;
  name: string;
  arg: string;
  options: DirectiveOptions;
  body: string;
}

const DIR_OPEN_RE = /^\s*(`{3,}|~{3,})\{([A-Za-z0-9_-]+)\}(?:[ \t]+(.*))?[ \t]*$/;
const FENCE_CLOSE_RE = /^\s*(`{3,}|~{3,})\s*$/;

/** Находит фенсы-директивы ```{name} ARG``` в тексте (с номерами строк). */
export function parseDirectiveFences(text: string): DirectiveFence[] {
  const lines = text.split(/\r?\n/);
  const out: DirectiveFence[] = [];
  let i = 0;
  while (i < lines.length) {
    const open = DIR_OPEN_RE.exec(lines[i]);
    if (!open) {
      i++;
      continue;
    }
    const marker = open[1][0];
    const len = open[1].length;
    let j = i + 1;
    while (j < lines.length) {
      const close = FENCE_CLOSE_RE.exec(lines[j]);
      if (close && close[1][0] === marker && close[1].length >= len) break;
      j++;
    }
    const end = Math.min(j, lines.length - 1);
    const { options, body } = parseDirectiveOptions(lines.slice(i + 1, j).join("\n"));
    out.push({
      startLine: i,
      endLine: end,
      name: open[2].toLowerCase(),
      arg: (open[3] ?? "").trim(),
      options,
      body,
    });
    i = end + 1;
  }
  return out;
}
