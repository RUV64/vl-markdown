/**
 * Границы блоков кода (``` и ~~~) — чтобы блочные VL-разборы (fenced div,
 * списки определений, колонки, таблицы) не срабатывали внутри примеров кода.
 *
 * Маска строится по строкам: `true` — строка внутри маскируемого блока вместе
 * с открывающей и закрывающей фенс-линиями. Через `keep` можно оставить
 * «непрозрачными» фенсы-конструкции (```` ```math ````, `` ```{figure} `` —
 * это разметка VL, а не пример кода): такие области отслеживаются, но не
 * маскируются, поэтому их внутренние строки продолжают разбираться.
 */

const OPEN_RE = /^ {0,3}(`{3,}|~{3,})\s*(.*)$/;
const CLOSE_RE = /^ {0,3}(`{3,}|~{3,})\s*$/;

/**
 * @param text исходник
 * @param keep предикат по info-строке фенса: `true` — не маскировать область
 */
export function codeLineMask(text: string, keep?: (info: string) => boolean): boolean[] {
	const lines = text.split(/\r?\n/);
  const mask: boolean[] = lines.map(() => false);
  let marker: string | null = null;
  let masked = false;

  for (let i = 0; i < lines.length; i++) {
    if (marker) {
      if (masked) mask[i] = true;
      const close = CLOSE_RE.exec(lines[i]);
      if (close && close[1][0] === marker[0] && close[1].length >= marker.length) {
        marker = null;
        masked = false;
      }
      continue;
    }
    const open = OPEN_RE.exec(lines[i]);
    if (!open) continue;
    marker = open[1];
    masked = !(keep?.(open[2].trim()) ?? false);
    if (masked) mask[i] = true;
  }
  return mask;
}

export interface CodeFence {
	/** 0-based номера строк блока (включительно, вместе с фенс-линиями). */
	startLine: number;
	endLine: number;
	/** info-строка фенса: `python`, `{note}`, `math`, … */
	lang: string;
	/** Содержимое без фенс-линий. */
	content: string;
}

/**
 * Находит блоки кода и директивы вместе с содержимым. Нужно, чтобы восстановить
 * текст блока: Obsidian вырезает `%% … %%` даже внутри фенсов (его разбор
 * комментариев идёт до разбора блоков кода).
 */
export function parseCodeFences(text: string): CodeFence[] {
	const lines = text.split(/\r?\n/);
	const out: CodeFence[] = [];
	let i = 0;
	while (i < lines.length) {
		const open = OPEN_RE.exec(lines[i]);
		if (!open) {
			i++;
			continue;
		}
		const marker = open[1];
		let j = i + 1;
		while (j < lines.length) {
			const close = CLOSE_RE.exec(lines[j]);
			if (close && close[1][0] === marker[0] && close[1].length >= marker.length) break;
			j++;
		}
		const end = Math.min(j, lines.length - 1);
		out.push({
			startLine: i,
			endLine: end,
			lang: open[2].trim(),
			content: lines.slice(i + 1, Math.min(j, lines.length)).join("\n"),
		});
		i = end + 1;
	}
	return out;
}

/**
 * Диапазоны инлайн-кода в строке (`` `…` ``): пары бэктик-ранов одинаковой длины.
 * Нужно для Live Edit: служебный синтаксис внутри примеров (`{{ key }}`,
 * `{#id}`, `::: {.note}`) не должен подсвечиваться как разметка.
 */
export function inlineCodeRanges(line: string): Array<[number, number]> {
	const runs: Array<{ start: number; len: number }> = [];
	let i = 0;
	while (i < line.length) {
		if (line[i] !== "`") {
			i++;
			continue;
		}
		let j = i;
		while (j < line.length && line[j] === "`") j++;
		runs.push({ start: i, len: j - i });
		i = j;
	}
	const out: Array<[number, number]> = [];
	for (let k = 0; k + 1 < runs.length; k += 2) {
		const open = runs[k];
		const close = runs[k + 1];
		out.push([open.start, close.start + close.len]);
	}
	return out;
}
