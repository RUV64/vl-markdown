/**
 * Типы `@codemirror/language`: в `node_modules` модуля нет (Obsidian предоставляет
 * его в рантайме, esbuild держит external). Нужен только `foldService` —
 * сворачивание `:::`-блоков в Live.
 */
declare module "@codemirror/language" {
  import type { EditorState, Extension } from "@codemirror/state";
  export const foldService: {
    of(
      handler: (
        state: EditorState,
        lineStart: number,
        lineEnd: number
      ) => { from: number; to: number } | null
    ): Extension;
  };
}
