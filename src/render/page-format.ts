/**
 * Маркеры формата/ориентации секций и `fill_page` в превью.
 *
 * Движок печатает `{.landscape}` / `{.a3}` / `{.a3-landscape}` как отдельные
 * страницы нужного формата, а `:fill-page:` растягивает таблицу по высоте.
 * В Obsidian ни того, ни другого нет — показываем бейдж и контур.
 *
 * Чистый модуль (лишь DOM-утилиты) — покрыт `tests/page-format.test.ts`.
 */

import { createSpan, ownerDoc } from "../util";

/** Класс секции → подпись формата. */
export const PAGE_FORMATS: Record<string, string> = {
  landscape: "A4 landscape",
  "vl-landscape": "A4 landscape",
  a3: "A3 portrait",
  "vl-a3": "A3 portrait",
  "a3-landscape": "A3 landscape",
  "vl-a3-landscape": "A3 landscape",
};

const SELECTOR = ".landscape, .vl-landscape, .a3, .vl-a3, .a3-landscape, .vl-a3-landscape";

function badge(doc: Document, text: string): HTMLElement {
  const el = createSpan(doc);
  el.className = "vl-page-format-badge";
  el.textContent = text;
  return el;
}

/** Помечает секции формата/ориентации бейджем; возвращает число помеченных. */
export function applyPageFormatMarkers(root: ParentNode): number {
  let count = 0;
  for (const el of Array.from(root.querySelectorAll<HTMLElement>(SELECTOR))) {
    if (el.dataset.vlPageFormat) continue; // идемпотентно
    el.dataset.vlPageFormat = "1";
    el.classList.add("vl-page-format");
    const cls = Array.from(el.classList).find((c) => c in PAGE_FORMATS) ?? "";
    if (PAGE_FORMATS[cls]) el.insertBefore(badge(el.ownerDocument, PAGE_FORMATS[cls]), el.firstChild);
    count += 1;
  }
  return count;
}

/** Помечает таблицу `fill_page` (вызывается директивой `{table}`). */
export function markFillPage(target: HTMLElement, note: string): void {
  target.classList.add("vl-fill-page");
  target.insertBefore(badge(ownerDoc(target), note), target.firstChild);
}
