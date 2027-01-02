/**
 * Инлайн-совпадения Live Edit: роли `{name}`…`` и ссылки `[#kind:label]`.
 *
 * Чистые функции (без Obsidian/CodeMirror) — чтобы юнит-тестами проверять
 * отсечение инлайн-кода и wikilinks. Раньше логика жила прямо в `livepreview.ts`.
 */

import { inlineCodeRanges } from "./code-regions";
import { SIMPLE_ROLE_NAMES } from "./inline-roles";
import { CITE_ROLE_NAMES, CONTEXT_ROLE_NAMES, REF_ROLE_NAMES } from "./roles";
import { aliasRoleNames } from "./aliases";

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Все известные роли; длинные имена — раньше коротких (`cite:p` до `cite`). */
const ROLE_NAME_ALT = [
  ...REF_ROLE_NAMES,
  ...CITE_ROLE_NAMES,
  ...CONTEXT_ROLE_NAMES,
  ...SIMPLE_ROLE_NAMES,
  ...aliasRoleNames(),
]
  .sort((a, b) => b.length - a.length)
  .map(escapeRe)
  .join("|");

/** `{role}`target`` — имя роли (группа 1) и цель между бэктиками (группа 2). */
export const ROLE_RE = new RegExp("\\{(" + ROLE_NAME_ALT + ")\\}`([^`\\n]+)`", "g");
/** `[#kind:label]`; пробелы вокруг метки допускаются (`[#fig: label]`). */
export const XREF_RE = /\[#\s*([^\]]+?)\s*\]/g;

/** Проверка «позиция внутри инлайн-кода» для строки. */
function inCodeChecker(line: string): (pos: number, len: number) => boolean {
  const spans = inlineCodeRanges(line);
  return (pos, len) => spans.some(([a, b]) => pos < b && pos + len > a);
}

/**
 * Роли `{name}`…``, которые нужно рендерить.
 *
 * Собственные бэктики роли (`{ref}`target``) — часть конструкции, а не инлайн-код,
 * поэтому код проверяем только по позиции `{`: иначе роль всегда считалась бы
 * «внутри кода» и не рендерилась (баг N8/N9/N13).
 */
export function roleMatches(line: string): RegExpExecArray[] {
  const inCode = inCodeChecker(line);
  const out: RegExpExecArray[] = [];
  ROLE_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = ROLE_RE.exec(line))) {
    if (line[m.index - 1] === "`" || inCode(m.index, 1)) continue;
    out.push(m);
  }
  return out;
}

/**
 * Ссылки `[#kind:label]`, которые нужно рендерить.
 * Не трогаем wikilinks `[[#…]]`: наш `[#…]` — их внутренняя часть (баг N7).
 */
export function xrefMatches(line: string): RegExpExecArray[] {
  const inCode = inCodeChecker(line);
  const out: RegExpExecArray[] = [];
  XREF_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = XREF_RE.exec(line))) {
    if (inCode(m.index, m[0].length)) continue;
    if (line[m.index - 1] === "[" || line[m.index + m[0].length] === "]") continue;
    out.push(m);
  }
  return out;
}
