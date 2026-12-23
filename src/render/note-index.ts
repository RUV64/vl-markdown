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
import { collectLabels, type LabelMap } from "./xref";

export interface NoteIndex {
  labels: LabelMap;
  /** Ключи `{cite}` в порядке первого упоминания. */
  citedKeys: string[];
}

export function buildNoteIndex(noteText: string): NoteIndex {
  return {
    labels: collectLabels(noteText),
    citedKeys: collectCitedKeys(noteText),
  };
}
