/**
 * Простые инлайн-роли MyST → HTML (без Obsidian API; тестируются на linkedom).
 *
 * Здесь — роли-форматирование и ссылки «загрузить/кнопка». Роли-ссылки
 * (`ref`/`cite`/`term`/…), формула `{math}` и указатель `{index}` проходят через
 * вызывающую сторону: им нужен резолвер меток или Obsidian API.
 *
 * Имя функции/список совпадают с терминами MyST, чтобы правку было легко сверять
 * с `mystmd.org/guide/roles`.
 */

import { escapeHtml } from "../util";

/** Роли-форматирование (без внешнего контекста). */
export const SIMPLE_ROLE_NAMES = [
  "sub",
  "subscript",
  "sup",
  "superscript",
  "u",
  "underline",
  "kbd",
  "keyboard",
  "del",
  "delete",
  "strike",
  "sc",
  "smallcaps",
  "abbr",
  "abbreviation",
  "si",
  "chem",
  "chemicalFormula",
  "download",
  "button",
] as const;

/** `HTML (HyperText Markup Language)` → `<abbr title="…">HTML</abbr>`. */
function abbrHtml(target: string): string {
  const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(target);
  if (m && m[1].trim()) {
    return `<abbr class="vl-abbr" title="${escapeHtml(m[2].trim())}">${escapeHtml(m[1].trim())}</abbr>`;
  }
  return `<abbr class="vl-abbr">${escapeHtml(target)}</abbr>`;
}

/** `label <file.pdf>` → ссылка-загрузка. */
function downloadHtml(target: string): string {
  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  const value = (m ? m[2] : target).trim();
  const label = m ? m[1].trim() || value : value;
  return `<a class="vl-download" href="${escapeHtml(value)}" download>${escapeHtml(label)}</a>`;
}

/** `Text (https://url)` → кнопка-ссылка. */
function buttonHtml(target: string): string {
  const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(target);
  if (m && m[1].trim()) {
    return `<a class="vl-button" href="${escapeHtml(m[2].trim())}">${escapeHtml(m[1].trim())}</a>`;
  }
  return `<span class="vl-button">${escapeHtml(target)}</span>`;
}

/** HTML инлайн-роли или `null`, если роль обрабатывается вызывающей стороной. */
export function simpleRoleHtml(name: string, target: string): string | null {
  const text = target.trim();
  switch (name) {
    case "sub":
    case "subscript":
      return `<sub class="vl-sub">${escapeHtml(text)}</sub>`;
    case "sup":
    case "superscript":
      return `<sup class="vl-sup">${escapeHtml(text)}</sup>`;
    case "u":
    case "underline":
      return `<u class="vl-u">${escapeHtml(text)}</u>`;
    case "kbd":
    case "keyboard":
      return `<kbd class="vl-kbd">${escapeHtml(text)}</kbd>`;
    case "del":
    case "delete":
    case "strike":
      return `<del class="vl-del">${escapeHtml(text)}</del>`;
    case "sc":
    case "smallcaps":
      return `<span class="vl-smallcaps">${escapeHtml(text)}</span>`;
    case "abbr":
    case "abbreviation":
      return abbrHtml(text);
    case "si":
      return `<span class="vl-si">${escapeHtml(text)}</span>`;
    case "chem":
    case "chemicalFormula":
      return `<span class="vl-chem">${escapeHtml(text)}</span>`;
    case "download":
      return downloadHtml(text);
    case "button":
      return buttonHtml(text);
    default:
      return null;
  }
}
