import { parseFenceBlocks, type FenceBlock } from "./render/fences";

/**
 * Публичный API `vl-markdown` для других плагинов (например, `vl-tools`).
 *
 * Доступ: `app.plugins.plugins["vl-markdown"]?.api`. Если плагин выключен,
 * потребитель работает без него (деградация).
 */
export interface VlMarkdownApi {
  /** Версия плагина (для совместимости потребителей). */
  version: string;
  /** Блоки `:::` и сеток `::::{grid}` в исходнике. */
  parseFences(text: string): FenceBlock[];
  /** Блок-фенс под смещением (0-based) или `null`. */
  fenceAt(text: string, offset: number): FenceBlock | null;
}

/** Создаёт API по версии плагина. */
export function createApi(version: string): VlMarkdownApi {
  return {
    version,
    parseFences: parseFenceBlocks,
    fenceAt(text, offset) {
      const line = text.slice(0, Math.max(0, offset)).split("\n").length - 1;
      return (
        parseFenceBlocks(text).find((block) => line >= block.startLine && line <= block.endLine) ??
        null
      );
    },
  };
}
