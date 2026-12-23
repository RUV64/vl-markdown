/**
 * Опции `{code}` / `{code-block}` / `{sourcecode}`: нумерация и подсветка строк.
 * Чистые функции (без Obsidian) — тестируются на linkedom.
 */

import { escapeHtml } from "../util";

/** `"3,5,7-9"` → множество номеров строк (1-based). */
export function parseLineSpec(spec: string): Set<number> {
  const out = new Set<number>();
  for (const part of spec.split(",")) {
    const m = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);
    if (!m) continue;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let i = a; i <= b; i++) out.add(i);
  }
  return out;
}

/**
 * Листинг с нумерацией строк: `<ol start>` — номер строки. Подсвеченные строки
 * (`:emphasize-lines:`) получают класс `.vl-line-hl`.
 */
export function numberedCodeHtml(
  body: string,
  start: number,
  emphasize: Set<number>,
  cls = ""
): string {
  const lines = body.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  const items = lines
    .map((line, i) => {
      const hl = emphasize.has(i + 1) ? " vl-line-hl" : "";
      return `<li class="vl-cl${hl}">${escapeHtml(line) || "&nbsp;"}</li>`;
    })
    .join("");
  const classes = ["vl-code-numbered", cls].filter(Boolean).join(" ");
  return `<div class="${classes}"><ol start="${start}">${items}</ol></div>`;
}
