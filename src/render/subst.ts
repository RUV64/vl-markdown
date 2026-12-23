/**
 * Подстановки `{{ key }}` / `{{ a.b.c }}` / `{{ key | upper }}` и
 * `{{ snippet("name") }}` (VL Markdown §12).
 *
 * В preview значение берётся из frontmatter заметки (+ `defines`/настройки);
 * неизвестные ключи остаются как есть (их покажет чип). Фильтры: `upper`,
 * `lower`, `title`, `capitalize`, `trim`, `text`, `escape`.
 */

import { lookupVar } from "./myst";

export type SubstContext = Record<string, unknown>;

export interface SubstOptions {
  /** Тело сниппета по имени (`{{ snippet("…") }}`); нет — не трогаем. */
  snippet?: (name: string) => string | null;
}

/** Снимает простую markdown-разметку (фильтр `| text`). */
function filterText(value: string): string {
  return value
    .replace(/```[^\n]*\n?/g, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*([-*_])\1{2,}\s*$/gm, "")
    .replace(/(\*\*|__)(.+?)\1/gs, "$2")
    .replace(/(\*|_)(.+?)\1/gs, "$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\{#?[^}]*\}/g, "")
    .trim();
}

function filterEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function applyFilter(value: string, filter: string): string {
  switch (filter.toLowerCase()) {
    case "upper":
      return value.toUpperCase();
    case "lower":
      return value.toLowerCase();
    case "title":
      return value.replace(/(^|\s)(\S)/g, (_m, sp: string, ch: string) => sp + ch.toUpperCase());
    case "capitalize":
      return value.charAt(0).toUpperCase() + value.slice(1);
    case "trim":
      return value.trim();
    case "text":
      return filterText(value);
    case "escape":
      return filterEscape(value);
    default:
      return value;
  }
}

const SNIPPET_CALL_RE = /\{\{\s*snippet\(\s*["'“”«»]([A-Za-z0-9_.:-]+)["'“”«»]\s*\)\s*\}\}/g;
const SUBST_RE = /\{\{\s*([\p{L}\p{N}_.-]+)(?:\s*\|\s*([\w.-]+))?\s*\}\}/gu;

/** `key=value` построчно (настройка «defines», как `-oo define=…` в VaultLine). */
export function parseDefines(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of (text ?? "").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const m = /^([\w.-]+)\s*=\s*(.*)$/.exec(t);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

/** Примитив → строка (объекты/функции не приводим). */
function stringValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") return String(value);
  return "";
}

/** Подставляет известные `{{ … }}` из контекста; неизвестные не трогает. */
export function resolveSubstitutions(
  text: string,
  ctx: SubstContext,
  opts: SubstOptions = {}
): string {
  let out = text;
  if (opts.snippet && out.includes("snippet(")) {
    out = out.replace(SNIPPET_CALL_RE, (whole, name: string) => opts.snippet!(name) ?? whole);
  }
  return out.replace(SUBST_RE, (whole, rawKey: string, filter?: string) => {
    const value = lookupVar(ctx, rawKey);
    if (value == null || typeof value === "object" || typeof value === "function") return whole;
    const str = stringValue(value);
    return filter ? applyFilter(str, filter) : str;
  });
}
