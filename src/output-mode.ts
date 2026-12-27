/**
 * Режимы вывода заметки (чтение / Live Preview / исходник).
 *
 * Чистое ядро: отображает наш `OutputMode` в патч состояния `MarkdownView`
 * (`getState`/`setState`). Работа с самим представлением — в `author/register.ts`
 * (там же команды `vl-mode-*`), чтобы ядро оставалось без Obsidian.
 */

/** Режим вывода, которым управляет панель. */
export type OutputMode = 'reading' | 'live' | 'source';

/** Патч состояния `MarkdownView`: `mode` + `source` (true — Live Preview). */
export interface OutputModeState {
  mode: 'source' | 'preview';
  source: boolean;
}

/** Патч состояния представления для запрошенного режима вывода. */
export function outputModeState(mode: OutputMode): OutputModeState {
  switch (mode) {
    case 'reading':
      return { mode: 'preview', source: false };
    case 'live':
      return { mode: 'source', source: true };
    case 'source':
      return { mode: 'source', source: false };
  }
}
