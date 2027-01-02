/**
 * Исполнитель проходов чтения: берёт зарегистрированные проходы
 * (`reading-pass-registry.ts`), фильтрует по `enabled(settings)` и исполняет
 * в явном порядке (фаза → order → after → id). Ошибка одного прохода не
 * отменяет остальные.
 */

import type { ReadingContext } from "./reading-context";
import { listReadingPasses, type ReadingPass } from "./reading-pass-registry";

export async function runReadingPasses(c: ReadingContext): Promise<void> {
  const passes = listReadingPasses<ReadingContext>();
  for (const pass of passes) {
    if (!isEnabled(pass, c)) continue;
    try {
      await pass.run(c);
    } catch (e) {
      console.error(`vl-markdown: проход «${pass.id}» упал`, e);
    }
  }
}

function isEnabled(pass: ReadingPass<ReadingContext>, c: ReadingContext): boolean {
  if (!pass.enabled) return true;
  try {
    return pass.enabled(c.settings);
  } catch {
    return true;
  }
}
