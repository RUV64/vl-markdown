/**
 * Журнал шагов обработки — для диагностики.
 *
 * Пишем по одной короткой записи на секцию и на изменение: с каким корнем
 * пришла секция, что нашёл и что сделал шаг. Отчёт «VL: Диагностика документа»
 * показывает этот журнал, поэтому по нему сразу видно, например, дошёл ли шаг
 * списков определений до нужного абзаца и что с ним стало.
 *
 * Хранится последние `MAX` записей; стоимость — строка на шаг.
 */

export interface LogEntry {
  step: string;
  detail: string;
}

const MAX = 400;
const entries: LogEntry[] = [];

export function logStep(step: string, detail: string): void {
  entries.push({ step, detail });
  if (entries.length > MAX) entries.splice(0, entries.length - MAX);
}

export function clearLog(): void {
  entries.length = 0;
}

/** Журнал строкой; `filter` оставляет только подходящие записи. */
export function dumpLog(filter?: (entry: LogEntry) => boolean): string {
  const list = filter ? entries.filter(filter) : entries;
  if (!list.length) return "  (пусто)";
  return list.map((e) => `  ${e.step}: ${e.detail}`).join("\n");
}

/** Сколько записей накопилось (для заголовка отчёта). */
export function logSize(): number {
  return entries.length;
}
