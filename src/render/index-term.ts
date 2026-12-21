/**
 * M4 — задний указатель: роль `{index}`term`` и директива `{index}`.
 * В Obsidian страниц нет → список терминов со ссылками-якорями.
 */

import { makeEl } from "../util";

/** Слаг термина для id-якоря указателя (`#vlidx-…`). */
export function indexSlug(term: string): string {
  return term
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** Роль `{index}` → якорь-термин (`#vlidx-…`). */
export function indexTermNode(target: string, doc: Document): Node {
  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  const display = m ? m[1].trim() || m[2].trim() : target;
  const term = m ? m[2].trim() : target;
  return makeEl(doc, "span", { class: "vl-index-mark", id: `vlidx-${indexSlug(term)}`, "data-term": term }, display);
}

/** Строит `.vl-index-list` из всех `.vl-index-mark` внутри `root`. */
export function buildIndexList(root: ParentNode, doc: Document): HTMLElement | null {
  const marks = Array.from(root.querySelectorAll(".vl-index-mark"));
  if (marks.length === 0) return null;
  const byTerm = new Map<string, { spelling: string; ids: string[] }>();
  marks.forEach((mark, i) => {
    const term = (mark.getAttribute("data-term") || mark.textContent || "").trim();
    if (!term) return;
    const id = `vlidx-${i}`;
    mark.setAttribute("id", id);
    const key = term.toLowerCase();
    if (!byTerm.has(key)) byTerm.set(key, { spelling: term, ids: [] });
    byTerm.get(key)!.ids.push(id);
  });
  const list = makeEl(doc, "ul", { class: "vl-index-list" });
  const keys = [...byTerm.keys()].sort((a, b) => byTerm.get(a)!.spelling.localeCompare(byTerm.get(b)!.spelling));
  for (const key of keys) {
    const entry = byTerm.get(key)!;
    const li = makeEl(doc, "li");
    li.appendChild(makeEl(doc, "span", { class: "vl-index-term" }, entry.spelling));
    const refs = makeEl(doc, "span", { class: "vl-index-refs" });
    for (const id of entry.ids) {
      const a = makeEl(doc, "a", { class: "vl-index-ref", href: `#${id}` }, "•");
      refs.appendChild(a);
    }
    li.appendChild(refs);
    list.appendChild(li);
  }
  return list;
}

/** Строит `.vl-index-list` из терминов заметки (не зависит от секций/тайминга). */
export function buildIndexListFromTerms(
  doc: Document,
  terms: Array<{ term: string; display: string }>
): HTMLElement | null {
  if (!terms.length) return null;
  const sorted = [...terms].sort((a, b) => a.term.localeCompare(b.term));
  const list = makeEl(doc, "ul", { class: "vl-index-list" });
  for (const { term, display } of sorted) {
    const li = makeEl(doc, "li");
    li.appendChild(makeEl(doc, "span", { class: "vl-index-term" }, display));
    const refs = makeEl(doc, "span", { class: "vl-index-refs" });
    refs.appendChild(makeEl(doc, "a", { class: "vl-index-ref", href: `#vlidx-${indexSlug(term)}` }, "•"));
    li.appendChild(refs);
    list.appendChild(li);
  }
  return list;
}
