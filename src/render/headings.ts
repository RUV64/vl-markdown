/**
 * Заголовки с атрибутами/меткой: разбор из исходника (для IR).
 *
 * ATX-заголовок `# Текст {#id .class subtitle="…"}` → `{line, level, text, id,
 * classes, attrs, label}`. Хвостовые `{…}`-группы удаляются из текста, если все
 * их токены распознаны (id/класс/флаг/ключ из `headingAttrs`/метка `{#kind:key}`).
 *
 * Чистый модуль (без DOM/Obsidian) — покрыт `tests/headings.test.ts`.
 */

import { codeLineMask } from "./code-regions";
import { HEADING_ATTR_NAMES } from "./spec-data";

export interface IrHeading {
  line: number;
  level: number;
  text: string;
  id: string | null;
  classes: string[];
  attrs: Record<string, string>;
  label: { kind: string; key: string } | null;
}

const ATX = /^ {0,3}(#{1,6})(?:\s+(.*?))?\s*#*\s*$/;
const GROUP = /\{([^{}]*)\}/g;
const KEY = /^([\p{L}\p{N}_-]+)="([^"]*)"$/u;

interface ParsedGroup {
  id: string | null;
  classes: string[];
  attrs: Record<string, string>;
  label: { kind: string; key: string } | null;
  ok: boolean;
}

/** Разбирает содержимое одной `{…}`-группы; `ok=false`, если есть чужой токен. */
function parseGroup(content: string, knownAttrs: ReadonlySet<string>): ParsedGroup {
  const out: ParsedGroup = { id: null, classes: [], attrs: {}, label: null, ok: true };
  for (const token of content.trim().split(/\s+/).filter(Boolean)) {
    if (token.startsWith("#")) {
      const body = token.slice(1);
      const colon = body.indexOf(":");
      if (colon > 0) {
        if (out.label) return { ...out, ok: false };
        out.label = { kind: body.slice(0, colon), key: body.slice(colon + 1) };
      } else if (!out.id) {
        out.id = body;
      } else {
        return { ...out, ok: false };
      }
    } else if (token.startsWith(".")) {
      out.classes.push(token.slice(1));
    } else if (token === "-") {
      // флаг «без номера» — учитывается движком, в IR не выносим
    } else {
      const m = KEY.exec(token);
      if (!m || !knownAttrs.has(m[1])) return { ...out, ok: false };
      out.attrs[m[1]] = m[2];
    }
  }
  return out;
}

/** Заголовки ATX с атрибутами/меткой. Строки в код-фенсах пропускаются. */
export function parseHeadings(text: string): IrHeading[] {
  const mask = codeLineMask(text);
  const known = new Set(HEADING_ATTR_NAMES);
  const lines = text.split(/\r?\n/);
  const out: IrHeading[] = [];

  for (let i = 0; i < lines.length; i++) {
    if (mask[i]) continue;
    const m = ATX.exec(lines[i]);
    if (!m) continue;
    let body = (m[2] ?? "").trim();

    const classes: string[] = [];
    const attrs: Record<string, string> = {};
    let label: IrHeading["label"] = null;
    let idValue: string | null = null;

    // Хвостовые `{…}`-группы, состоящие только из атрибутов, убираем из текста.
    body = body.replace(GROUP, (whole, content: string) => {
      const g = parseGroup(content, known);
      if (!g.ok) return whole;
      if (g.id) idValue = g.id;
      classes.push(...g.classes);
      Object.assign(attrs, g.attrs);
      if (g.label) label = g.label;
      return "";
    });

    out.push({
      line: i,
      level: m[1].length,
      text: body.replace(/\s+/g, " ").trim(),
      id: idValue,
      classes,
      attrs,
      label,
    });
  }
  return out;
}
