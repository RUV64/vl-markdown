/** Типы контекста и запроса директивы (без Obsidian-рендера). */

import type { App, Component } from "obsidian";
import type { DirectiveOptions } from "../myst";

export type FileReader = (name: string) => Promise<string | null>;

export interface DirectiveRequest {
  name: string;
  arg: string;
  options: DirectiveOptions;
  body: string;
}

export interface DirectiveContext {
  app: App;
  component: Component;
  sourcePath: string;
  /** Читает текстовый файл vault (include/literalinclude/bibliography). */
  readFile: FileReader;
  /** `reading` — скрывать ложные условия/рецензии; `live` — показывать всё. */
  mode: "reading" | "live";
  /** Контекст условий и подстановок (frontmatter + defines). */
  env: Record<string, unknown>;
  /** Исходник заметки — для `{index}`. */
  noteText: string;
  /** Ключи `{cite}` в порядке появления (для `{bibliography}`). */
  citedKeys: string[];
  cslStyle: string;
  bibPath: string;
}
