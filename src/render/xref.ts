/**
 * M3 — кросс-ссылки: метки `{#fig:label}` / `(label)=` и ссылки
 * `[#fig:label]` (и роли `{ref}`/`{numref}` — см. roles.ts).
 *
 * Нумерация — локальная, по порядку объявлений в заметке (как в VaultLine до
 * появления `vl-index.json`). Скан-функции чистые (тестируются без Obsidian).
 */

import { eachTextNode, escapeHtml, replaceTextWithHtml } from "../util";
import { resolveDirectiveName } from "./aliases";

export interface LabelInfo {
  kind: string;
  /** Номер по порядку (для numlist — иерархический, поэтому строка). */
  num: number | string;
  /** 0-based строка объявления (для перехода из Live Edit). */
  line?: number;
}

export type LabelMap = Map<string, LabelInfo>;

const DECL_RE = /\{#([a-zA-Z]+):([^}\s]+)\}/g;
const DECL_REPL = /\{#([a-zA-Z]+):([^}\s]+)\}/g;
const LINE_LABEL_RE = /^\s*\(([\p{L}][\p{L}\p{N}_.:-]*)\)=\s*$/u;
/**
 * Ссылка `[#fig:label]` — ключ включает вид (`fig:label`), как и id.
 * Пробелы вокруг метки допускаются (`[#fig: label]`), это частая опечатка.
 */
const REF_RE = /\[#\s*([^\]]+?)\s*\]/g;

/**
 * Ищет метку по ключу с фолбэком `kind:label` → `kind-label` → `label`
 * (заголовки часто помечены `{#sec-top}`, а ссылаются на `[#sec:top]`).
 */
export function resolveLabel(labels: LabelMap, key: string): LabelInfo | undefined {
  const direct = labels.get(key);
  if (direct) return direct;
  const m = /^([A-Za-z]+):(.+)$/.exec(key);
  if (m) {
    return labels.get(`${m[1]}-${m[2]}`) ?? labels.get(m[2]);
  }
  return undefined;
}

/** `resolveLabel` + фолбэк по виду (`{eq}`euler`` → метка `eq:euler`). */
export function resolveLabelKind(
  labels: LabelMap,
  key: string,
  kind?: string
): LabelInfo | undefined {
  const direct = resolveLabel(labels, key);
  if (direct) return direct;
  return kind ? resolveLabel(labels, `${kind}:${key}`) : undefined;
}

/** Текст ссылки по виду и номеру («рис. 3», «табл. 1», «(2)», …). */
export function xrefText(kind: string, num: number | string): string {
  switch (kind) {
    case "fig":
      return `рис. ${num}`;
    case "tbl":
      return `табл. ${num}`;
    case "eq":
      return `(${num})`;
    case "lst":
      return `листинг ${num}`;
    case "app":
      return `прил. ${num}`;
    case "sec":
      return `разд. ${num}`;
    default:
      return String(num);
  }
}

/** Директивы с `:name:` → вид метки (как в VaultLine: figure→fig, table→tbl). */
const DIR_KIND: Record<string, string> = {
  figure: "fig",
  image: "fig",
  table: "tbl",
  "list-table": "tbl",
  "code-block": "lst",
  code: "lst",
  sourcecode: "lst",
};
const DIR_OPEN_RE = /^\s*(?:`{3,}|~{3,})\{([^\s{}]+)\}(?:[ \t]|$)/u;
const FENCE_CLOSE_RE = /^\s*(?:`{3,}|~{3,})\s*$/;

/**
 * Obsidian видит в `[#fig:logo]` тег `#fig` и **разрывает текст** узлами
 * (`[`, `<a class="tag">#fig</a>`, `:logo]`), после чего `applyXrefs` не может
 * склеить конструкцию. Возвращаем такие теги в текст — до обработки ссылок.
 */
export function unwrapBracketTags(root: ParentNode): number {
  let merged = 0;
  for (const tag of Array.from(root.querySelectorAll("a.tag, span.tag, .cm-tag"))) {
    const prev = tag.previousSibling;
    const next = tag.nextSibling;
    if (!prev || prev.nodeType !== 3 || !(prev.nodeValue ?? "").endsWith("[")) continue;
    if (!next || next.nodeType !== 3) continue;
    const name = (tag.textContent ?? "").replace(/^#/, "");
    if (!name) continue;
    const rest = next.nodeValue ?? "";
    // Obsidian называет тегом либо `#fig` (тогда следом `:logo]`), либо сразу
    // `#fig:logo` (тогда следом `]`) — поддерживаем оба варианта.
    const close = rest.indexOf("]");
    if (close === -1 || close > 60) continue;
    const tail = rest.slice(0, close); // ":logo" или ""
    if (tail && !tail.startsWith(":")) continue;
    // Склеиваем только то, что станет ссылкой-подписью `#вид:метка`:
    // обычный тег в квадратных скобках (`[#tag]`) не трогаем.
    if (!/^#?[A-Za-z]+:/.test(`#${name}${tail}`)) continue;
    prev.nodeValue = `${prev.nodeValue}#${name}${tail}]`;
    next.nodeValue = rest.slice(close + 1);
    (tag as ChildNode).remove();
    merged++;
  }
  return merged;
}

/**
 * Собирает метки заметки с нумерацией по порядку объявлений (по видам).
 * `withLines` добавляет номер строки объявления (нужно для перехода в Live Edit).
 * `skipLines` — строки, которые не считать здесь (метки пунктов `numlist`: их
 * нумерация иерархическая и приходит из `parseNumlist`).
 */
export function collectLabels(noteText: string, withLines = false, skipLines?: Set<number>): LabelMap {
  const map: LabelMap = new Map();
  const counts = new Map<string, number>();
  const add = (kind: string, keys: string[], line: number): void => {
    if (!keys.length || keys.some((k) => map.has(k))) return;
    const n = (counts.get(kind) ?? 0) + 1;
    counts.set(kind, n);
    const info: LabelInfo = withLines ? { kind, num: n, line } : { kind, num: n };
    for (const k of keys) map.set(k, info);
  };

  const lines = noteText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (skipLines?.has(i)) continue;
    const line = lines[i];
    let m: RegExpExecArray | null;
    DECL_RE.lastIndex = 0;
    while ((m = DECL_RE.exec(line))) add(m[1], [`${m[1]}:${m[2]}`], i);

    const lm = LINE_LABEL_RE.exec(line);
    if (lm) add("sec", [lm[1]], i);

    // `:name:` внутри директивы ```{figure}```/```{table}```/```{code-block}```.
    const dm = DIR_OPEN_RE.exec(line);
    if (dm) {
      const kind = DIR_KIND[resolveDirectiveName(dm[1])];
      for (let j = i + 1; j < lines.length; j++) {
        if (FENCE_CLOSE_RE.test(lines[j])) break;
        const nm = /^\s*:name:\s*(\S+)/.exec(lines[j]);
        if (nm) {
          // `:name:` может быть `label` или `kind:label` — не удваиваем вид.
          // Для голой метки храним и её, и канонический `kind:label`.
          const raw = nm[1];
          add(kind, raw.includes(":") ? [raw] : [raw, `${kind}:${raw}`], i);
          break;
        }
      }
    }
  }
  return map;
}

/** Заменяет в DOM ссылки `[#kind:label]` и скрывает объявления `{#kind:label}`. */
export function applyXrefs(root: ParentNode, labels: LabelMap): void {
  eachTextNode(root, (node) => {
    const original = node.nodeValue ?? "";
    if (!original.includes("[#") && !original.includes("{#")) return;
    let html = escapeHtml(original).replace(REF_RE, (_m, raw: string) => {
      // `[#fig: label]` — пробелы внутри метки убираем (частый случай при наборе).
      const label = raw.replace(/\s+/g, "");
      const info = resolveLabel(labels, label);
      const text = info ? xrefText(info.kind, info.num) : label;
      const cls = info ? "vl-xref" : "vl-xref vl-xref-missing";
      return `<a class="${cls}" href="#${label}">${text}</a>`;
    });
    html = html.replace(DECL_REPL, (_m, kind: string, name: string) =>
      `<span class="vl-label" id="${kind}:${name}"></span>`
    );
    if (html !== escapeHtml(original)) {
      replaceTextWithHtml(node.ownerDocument ?? (node as unknown as Document), node, html);
    }
  });
}
