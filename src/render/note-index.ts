/**
 * Индекс заметки для reading view: метки кросс-ссылок и ключи цитат.
 *
 * Считается один раз по исходнику заметки и кэшируется (`vault.ts:readNoteIndex`):
 * раньше `collectLabels`/`collectCitedKeys` прогонялись по **всей** заметке на
 * каждую секцию → O(секции × длина заметки).
 *
 * Чистый модуль (тестируется без Obsidian).
 */

import { collectCitedKeys } from "./citations";
import { parseNumlist } from "./numlist";
import { collectLabels, type LabelInfo, type LabelMap } from "./xref";

export interface NoteIndex {
  labels: LabelMap;
  /** Ключи `{cite}` в порядке первого упоминания. */
  citedKeys: string[];
}

/**
 * Метки заметки, включая пункты `:::{numlist}`: у пункта с `{#sec:label}` номер —
 * иерархический (`I.А`), а не порядковый. Строки-пункты исключаются из обычного
 * сбора, чтобы не сбивать нумерацию `sec`. Ключ кладём и с видом (`sec:intro`),
 * и без (`intro`) — чтобы работали и `[#sec:intro]`, и `{ref}`intro``.
 */
export function collectLabelsWithNumlist(noteText: string, withLines = false): LabelMap {
  const items = parseNumlist(noteText).items;
  const itemLines = new Set(items.map((it) => it.line));
  const labels = collectLabels(noteText, withLines, itemLines);
  for (const item of items) {
    if (!item.label) continue;
    const prefixed = `${item.label.kind}:${item.label.key}`;
    const bare = item.label.key;
    if (labels.has(prefixed) || labels.has(bare)) continue;
    const num = item.number.replace(/\.$/, "");
    const info: LabelInfo = withLines
      ? { kind: item.label.kind, num, line: item.line }
      : { kind: item.label.kind, num };
    labels.set(prefixed, info);
    labels.set(bare, info);
  }
  return labels;
}

export function buildNoteIndex(noteText: string): NoteIndex {
  return {
    labels: collectLabelsWithNumlist(noteText),
    citedKeys: collectCitedKeys(noteText),
  };
}
