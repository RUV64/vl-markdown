/**
 * Сноски: разбор из исходника (для IR).
 *
 * Формы: обычная `[^id]` и определение `[^id]: текст`, инлайн `^[текст]`,
 * групповая `[слова]^[текст]` и `[слова][^id]`.
 *
 * Чистый модуль (без DOM/Obsidian) — покрыт `tests/footnotes.test.ts`.
 */

import { codeLineMask } from "./code-regions";

export interface IrFootnote {
  line: number;
  inline: boolean;
  label: string | null;
  group: string | null;
  text: string;
}

const DEF = /^\[\^([^\]]+)\]:\s*(.*)$/;
const GROUP_INLINE = /\[([^\]]+)\]\^\[([^\]]+)\]/g;
const GROUP_NAMED = /\[([^\]]+)\]\[\^([^\]]+)\]/g;
const INLINE = /\^\[([^\]]+)\]/g;
const NAMED = /\[\^([^\]]+)\]/g;

/** Сноски в порядке появления. Строки в код-фенсах пропускаются. */
export function parseFootnotes(text: string): IrFootnote[] {
  const mask = codeLineMask(text);
  const lines = text.split(/\r?\n/);
  const out: IrFootnote[] = [];

  const collect = (re: RegExp, line: number, make: (m: RegExpExecArray) => IrFootnote): void => {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(lines[line]))) out.push(make(m));
  };

  for (let i = 0; i < lines.length; i++) {
    if (mask[i]) continue;
    const def = DEF.exec(lines[i]);
    if (def) {
      out.push({ line: i, inline: false, label: def[1], group: null, text: def[2].trim() });
      continue;
    }
    collect(GROUP_INLINE, i, (m) => ({ line: i, inline: true, label: null, group: m[1], text: m[2] }));
    collect(GROUP_NAMED, i, (m) => ({ line: i, inline: false, label: m[2], group: m[1], text: "" }));
    collect(INLINE, i, (m) => ({ line: i, inline: true, label: null, group: null, text: m[1] }));
    collect(NAMED, i, (m) => ({ line: i, inline: false, label: m[1], group: null, text: "" }));
  }
  return out;
}
