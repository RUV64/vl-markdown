/**
 * `{toc}`: оглавление по заголовкам заметки. Чистая функция (без Obsidian).
 *
 * Ссылки — вики-ссылки `[[#Заголовок]]`: их отрисовывает и обрабатывает сам
 * Obsidian, поэтому переходам не нужны наши якоря.
 */

export interface Heading {
  level: number;
  /** Текст заголовка без атрибутов `{#id .class}`. */
  text: string;
}

const HEADING_RE = /^(#{1,6})[ \t]+(.+?)[ \t]*$/;
const ATTRS_RE = /\s*\{[^}]*\}\s*$/;

/** Заголовки ATX из исходника (внутри код-фенсов игнорируются). */
export function collectHeadings(noteText: string): Heading[] {
  const out: Heading[] = [];
  let fence: string | null = null;
  for (const line of noteText.replace(/\r\n?/g, "\n").split("\n")) {
    const fm = /^[ \t]{0,3}(`{3,}|~{3,})/.exec(line);
    if (fm) {
      if (fence === null) fence = fm[1][0] + fm[1].length;
      else if (fm[1][0] + fm[1].length === fence) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const m = HEADING_RE.exec(line);
    if (!m) continue;
    const text = m[2].replace(ATTRS_RE, "").trim();
    if (text) out.push({ level: m[1].length, text });
  }
  return out;
}

/** Вложенный markdown-список вики-ссылок (до уровня `maxLevel`). */
export function tocMarkdown(headings: Heading[], maxLevel: number): string {
  const list = headings.filter((h) => h.level <= maxLevel);
  if (!list.length) return "";
  const base = Math.min(...list.map((h) => h.level));
  return list
    .map((h) => `${"  ".repeat(Math.max(0, h.level - base))}- [[#${h.text}]]`)
    .join("\n");
}
