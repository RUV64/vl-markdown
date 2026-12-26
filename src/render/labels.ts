/**
 * Подписи конструкций для Live Preview.
 *
 * В правом верхнем углу каждого блочного виджета показывается подпись —
 * какая это конструкция (`{figure} assets/x.png`, `{grid} 3`, `///`, …).
 * Функция чистая: тестируется без Obsidian и CodeMirror.
 */

export type BlockKind =
  | "table"
  | "grid-table"
  | "columns"
  | "math"
  | "page-break"
  | "page-break-alias"
  | "fenced-div"
  | "def-list"
  | "numlist"
  | "directive";

export interface BlockLabelMeta {
  /** Число колонок для `{grid} N`. */
  cols?: number;
  /** Классы fenced div (`.note`, `.text-center`, …). */
  classes?: string[];
  /** id fenced div (`#warn-1`). */
  id?: string | null;
  /** Имя и аргумент директивы (`figure`, `assets/x.png`). */
  name?: string;
  arg?: string;
  /** Подпись MMD-таблицы (текст `[ … ]`). */
  caption?: string | null;
}

/**
 * Подпись конструкции. Для fenced div с классом `page-break` возвращает
 * алиасную форму `::: {.page-break}` (её и проверяет пользователь).
 */
export function constructLabel(kind: BlockKind, meta: BlockLabelMeta = {}): string {
  switch (kind) {
    case "table":
      return meta.caption ? `таблица · [ ${meta.caption} ]` : "таблица";
    case "grid-table":
      return "таблица (grid)";
    case "columns": {
      const n = meta.cols && meta.cols > 0 ? ` ${meta.cols}` : "";
      return `{grid}${n}`;
    }
    case "math":
      return "```math";
    case "page-break":
      return "///";
    case "page-break-alias":
      return "::: {.page-break}";
    case "fenced-div": {
      const inside = [meta.id ? `#${meta.id}` : "", ...(meta.classes ?? []).map((c) => `.${c}`)]
        .filter(Boolean)
        .join(" ");
      return inside ? `::: {${inside}}` : ":::";
    }
    case "def-list":
      return "список определений";
    case "numlist":
      return "{numlist}";
    case "directive":
      return `{${meta.name ?? ""}}${meta.arg ? " " + meta.arg : ""}`;
  }
}
