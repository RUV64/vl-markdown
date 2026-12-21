/**
 * Формулы: fenced math (```` ```math ````) и блочные формулы с меткой
 * `$$ … $$ {#eq:label}`.
 *
 * Obsidian не понимает ```` ```math ```` (показывает как блок кода) и «ломает»
 * блочную формулу, если метка стоит в строке закрывающего `$$`
 * (`$$ {#eq:euler}`) — тогда `$$` не считается закрытием. Здесь: поиск таких
 * блоков и нормализация исходника (метка переносится на отдельную строку).
 */

export interface MathFence {
  /** 0-based номера строк (включительно). */
  startLine: number;
  endLine: number;
  content: string;
}

const FENCE_OPEN_RE = /^\s*(`{3,}|~{3,})\s*(\{?math\}?)\s*$/;
const FENCE_CLOSE_RE = /^\s*(`{3,}|~{3,})\s*$/;

/** Находит блоки ```` ```math ```` в тексте (вне прочих фенсов не отслеживаем). */
export function parseMathFences(text: string): MathFence[] {
  const lines = text.split(/\r?\n/);
  const out: MathFence[] = [];
  let i = 0;
  while (i < lines.length) {
    const open = FENCE_OPEN_RE.exec(lines[i]);
    if (!open) {
      i++;
      continue;
    }
    const marker = open[1][0];
    const len = open[1].length;
    let j = i + 1;
    while (j < lines.length) {
      const close = FENCE_CLOSE_RE.exec(lines[j]);
      if (close && close[1][0] === marker && close[1].length >= len) break;
      j++;
    }
    const end = Math.min(j, lines.length - 1);
    out.push({ startLine: i, endLine: end, content: lines.slice(i + 1, j).join("\n") });
    i = end + 1;
  }
  return out;
}
