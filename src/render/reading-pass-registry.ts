/**
 * Реестр проходов чтения (порядок/фаза/включение + выполнение).
 *
 * Проходы заявляют о себе через registerReadingPass(). Оркестратор (reading.ts)
 * собирает контекст и исполняет listReadingPasses() по порядку.
 * Это делает порядок декларативным и позволяет добавлять проход регистрацией.
 */
import { sortOrdered, type Ordered } from "./order";
import type { MarkdownVLSettings } from "../settings-spec";

export type ReadingPhase = "normalize" | "structure" | "block" | "inline" | "post";

export interface ReadingPass<C = unknown> extends Ordered {
  id: string;
  order: number;
  phase?: ReadingPhase;
  after?: readonly string[];
  /** Условие включения (по настройкам). */
  enabled?: (settings: MarkdownVLSettings) => boolean;
  run: (ctx: C) => void | Promise<void>;
}

const passes = new Map<string, ReadingPass<unknown>>();

export function registerReadingPass<C = unknown>(pass: ReadingPass<C>): void {
  passes.set(pass.id, { ...(pass as unknown as ReadingPass<unknown>) });
}

export function listReadingPasses<C = unknown>(): ReadingPass<C>[] {
  return sortOrdered([...passes.values()]);
}

export function getReadingPass<C = unknown>(id: string): ReadingPass<C> | undefined {
  return passes.get(id);
}

export function setReadingPassOrder(patch: Record<string, number>): void {
  for (const [id, order] of Object.entries(patch)) {
    const p = passes.get(id);
    if (p) p.order = order;
  }
}

export function clearReadingPasses(): void {
  passes.clear();
}

export function getReadingPassOrder(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of passes.values()) out[p.id] = p.order;
  return out;
}

/** Дефолтный порядок (источник правды). */
export const DEFAULT_READING_PASS_ORDER: Record<string, number> = {
  "restore-code": 10,
  "page-break": 20,
  "numlist": 30,
  "fences": 40,
  "page-format": 45,
  "columns-callout": 50,
  "def-lists": 60,
  "data-uri-images": 70,
  "image-attributes": 80,
  "image-captions": 90,
  "math-fences": 100,
  "block-embeds": 110,
  "attributes": 120,
  "review-notes": 130,
  "roles": 140,
  "footnotes": 145,
  "directives": 150,
  "xrefs": 160,
  "anchors": 170,
  "substitutions": 180,
  "chips": 190,
  "mmd-tables": 200,
  "grid-tables": 210,
  "table-inline": 220,
};

// --- Back-compat (spec-only API used by earlier code/tests) -----------------
export interface ReadingPassSpec {
  id: string;
  order: number;
  phase?: ReadingPhase;
  setting?: string | null;
  after?: readonly string[];
}
export function registerReadingPassSpec(spec: ReadingPassSpec): void {
  const existing = passes.get(spec.id);
  if (existing) {
    existing.order = spec.order;
    existing.phase = spec.phase;
    existing.after = spec.after ? [...spec.after] : undefined;
    return;
  }
  passes.set(spec.id, { ...spec, after: spec.after ? [...spec.after] : undefined, run: () => {} });
}
export function listReadingPassSpecs(): ReadingPassSpec[] {
  return listReadingPasses().map(({ id, order, phase, after }) => ({ id, order, phase, after }));
}
export function clearReadingPassSpecs(): void { clearReadingPasses(); }
