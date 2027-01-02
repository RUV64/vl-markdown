/**
 * Контекст прохода чтения (reading view).
 *
 * Оркестратор `reading.ts` собирает данные секции и адаптерные хелперы
 * (DOM/Obsidian), а зарегистрированные проходы (`constructs/reading.ts`)
 * исполняются по реестру (`reading-pass-registry.ts`). Проходы не тянут
 * Obsidian-состояние сами — всё приходит через этот контекст.
 */

import type { App, MarkdownPostProcessorContext, MarkdownSectionInformation } from "obsidian";
import type MarkdownIt from "markdown-it";

import type MarkdownVL from "../main";
import type { MarkdownVLSettings } from "../settings-spec";
import type { FenceBlock } from "./fences";
import type { VlDocumentModel } from "./ir";
import type { NumlistParse } from "./numlist";
import type { LabelMap } from "./xref";
import type { CiteState } from "./citations";
import type { RoleRenderer } from "./roles";

/** Адаптерные операции над DOM секции (реализуются в `reading.ts`). */
export interface ReadingHelpers {
  norm: (s: string | null | undefined) => string;
  clip: (s: string, n?: number) => string;

  /** `%%` внутри блоков кода Obsidian вырезает — вернуть текст из исходника. */
  restoreCode: (c: ReadingContext) => number;
  /** ```math → формула. */
  applyMathFences: (c: ReadingContext) => void;
  /** MMD-таблицы (сопоставление DOM ↔ источник). */
  applyMmdTables: (c: ReadingContext) => void;
  /** Grid-таблицы Pandoc. */
  applyGridTables: (c: ReadingContext) => void;
  /** Трансклюзия блоков с не-ASCII id. */
  applyBlockEmbeds: (c: ReadingContext) => Promise<number>;
  /** Фенсы-директивы `{name}`. */
  applyFencedDirectives: (c: ReadingContext) => Promise<void>;
  /** Подстановки `{{ … }}`. */
  applySubstitutions: (c: ReadingContext) => Promise<void>;
  /** Редакционные примечания. */
  applyReviewNotes: (c: ReadingContext) => void;
  /** Внутренние якоря ссылок. */
  fixInternalAnchors: (c: ReadingContext) => void;
}

/** Всё, что нужно проходам чтения для одной секции. */
export interface ReadingContext {
  el: HTMLElement;
  ctx: MarkdownPostProcessorContext;
  app: App;
  plugin: MarkdownVL;
  md: MarkdownIt;
  settings: MarkdownVLSettings;
  info: MarkdownSectionInformation | null;
  noteText: string;
  numlistParse: NumlistParse;
  /** Единая модель разбора заметки (`parseModel`). */
  model: VlDocumentModel;
  labels: LabelMap;
  env: Record<string, unknown>;
  citedKeys: string[];
  citeState: CiteState | null;
  roles: Record<string, RoleRenderer>;
  /** Кэш разбора фенсов по тексту заметки. */
  getFenceBlocks: (text: string) => FenceBlock[];
  helpers: ReadingHelpers;
}
