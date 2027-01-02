/**
 * Явный порядок проходов чтения (источник правды по умолчанию).
 *
 * Исполняемые проходы регистрируются в `constructs/reading.ts`; здесь —
 * снимок порядка по умолчанию и API его изменения (`setReadingPassOrder`).
 */
import {
  DEFAULT_READING_PASS_ORDER,
  getReadingPassOrder,
  setReadingPassOrder as setOrder,
  listReadingPassSpecs,
} from "./reading-pass-registry";

export const READING_PASS_ORDER: Record<string, number> = { ...DEFAULT_READING_PASS_ORDER };

export { listReadingPassSpecs };

/** Изменить порядок проходов чтения (частично). */
export function setReadingPassOrder(patch: Record<string, number>): void {
  Object.assign(READING_PASS_ORDER, patch);
  setOrder(patch);
}

/** Синхронизировать снимок порядка из реестра (после саморегистрации). */
export function syncReadingPassOrder(): void {
  const live = getReadingPassOrder();
  for (const k of Object.keys(READING_PASS_ORDER)) delete READING_PASS_ORDER[k];
  Object.assign(READING_PASS_ORDER, live);
}
