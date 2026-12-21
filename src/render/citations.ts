/**
 * M5 — цитаты `{cite}` / `{bibliography}`.
 *
 * Реализован **встроенный фолбэк** (как в VaultLine без citeproc-py):
 * numeric («[N]») или author-date («(Фамилия, год)»). Полный CSL — через
 * VaultLine/citeproc; здесь preview, не печать.
 */

import { makeEl } from "../util";
import { splitRoleTarget } from "./roles";

export interface BibEntry {
  [field: string]: string;
}

export type CiteStyle = "numeric" | "author-date";

export interface CiteState {
  style: CiteStyle;
  entries: Map<string, BibEntry>;
  /** key → 1-based номер (порядок первого упоминания). */
  order: Map<string, number>;
}

/** Разбор BibTeX (терпимый к вложенным `{}` в значениях). */
export function parseBib(text: string): Map<string, BibEntry> {
  const entries = new Map<string, BibEntry>();
  const start = /@(\w+)\s*\{\s*([^,\s]+)\s*,/g;
  let m: RegExpExecArray | null;
  while ((m = start.exec(text))) {
    const type = m[1].toLowerCase();
    const key = m[2];
    let depth = 1;
    let i = start.lastIndex;
    let body = "";
    while (i < text.length && depth > 0) {
      const c = text[i];
      if (c === "{") depth++;
      else if (c === "}") {
        depth--;
        if (depth === 0) break;
      }
      body += c;
      i++;
    }
    start.lastIndex = i + 1;
    const fields: BibEntry = { _type: type };
    const fieldRe = /([\w-]+)\s*=\s*(\{(?:[^{}]|\{[^{}]*\})*\}|"[^"]*"|[^,]+)\s*,?/g;
    let f: RegExpExecArray | null;
    while ((f = fieldRe.exec(body))) {
      let val = f[2].trim().replace(/,$/, "").trim();
      if ((val.startsWith("{") && val.endsWith("}")) || (val.startsWith('"') && val.endsWith('"'))) {
        val = val.slice(1, -1).trim();
      }
      fields[f[1].toLowerCase()] = val.replace(/\s+/g, " ");
    }
    if (!entries.has(key)) entries.set(key, fields);
  }
  return entries;
}

/** Ключи цитирования в порядке первого упоминания (по исходнику заметки). */
export function collectCitedKeys(noteText: string): string[] {
  const keys: string[] = [];
  const re = /\{cite\}`([^`\n]+)`/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(noteText))) {
    if (noteText[m.index - 1] === "`") continue;
    const { value } = splitRoleTarget(m[1]);
    for (const k of value.split(",").map((s) => s.trim()).filter(Boolean)) {
      if (!keys.includes(k)) keys.push(k);
    }
  }
  return keys;
}

function surname(entry: BibEntry): string {
  const author = entry.author || entry.editor || "";
  const first = author.split(" and ")[0].trim();
  if (first.includes(",")) return first.split(",")[0].trim();
  return first.split(" ").pop() ?? "";
}

export function citationLabel(key: string, state: CiteState): string {
  const entry = state.entries.get(key);
  if (state.style === "numeric") return `[${state.order.get(key) ?? "?"}]`;
  if (!entry) return `(${key})`;
  return `(${surname(entry) || key}, ${entry.year || "б. г."})`;
}

/** `<cite>`-узел со ссылкой на запись списка литературы. */
export function citationNode(key: string, state: CiteState, doc: Document): Node {
  const a = makeEl(doc, "a", { class: "vl-cite-link", href: `#bib-${key}` }, citationLabel(key, state));
  const cite = makeEl(doc, "cite", { class: "vl-cite", "data-cite-key": key });
  cite.appendChild(a);
  return cite;
}

function entryText(key: string, entry: BibEntry): string {
  const source = entry.publisher || entry.journal || entry.booktitle || "";
  const parts = [entry.author || entry.editor || "", entry.title || key, source, entry.year || ""].filter(Boolean);
  return parts.join(". ");
}

/** Опись литературы: numeric → `<ol>`, иначе `<ul>` (сортируем по фамилии). */
export function buildBibliography(state: CiteState, keys: string[], doc: Document): HTMLElement | null {
  const known = keys.filter((k) => state.entries.has(k));
  if (known.length === 0) return null;
  const numeric = state.style === "numeric";
  const ordered = numeric
    ? [...known].sort((a, b) => (state.order.get(a) ?? 0) - (state.order.get(b) ?? 0))
    : [...known].sort((a, b) => surname(state.entries.get(a)!).localeCompare(surname(state.entries.get(b)!)));
  const list = makeEl(doc, numeric ? "ol" : "ul", { class: "vl-bibliography" });
  for (const key of ordered) {
    const li = makeEl(doc, "li", { id: `bib-${key}` }, entryText(key, state.entries.get(key)!));
    list.appendChild(li);
  }
  return list;
}
