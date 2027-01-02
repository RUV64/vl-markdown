/* AUTO-GENERATED from spec/shared/constructs.json — do not edit.
 * Regenerate: pnpm run gen:spec
 */

/** Имя-выноска → тип Obsidian-callout. */
export const ADMONITION_TYPES: Readonly<Record<string, string>> = { "note": "note", "tip": "tip", "hint": "tip", "important": "important", "warning": "warning", "caution": "warning", "attention": "warning", "danger": "danger", "error": "danger", "seealso": "info", "info": "info", "todo": "todo", "abstract": "abstract", "summary": "abstract", "tldr": "abstract", "example": "example", "quote": "quote", "cite": "quote", "success": "success", "check": "success", "done": "success", "question": "question", "help": "question", "faq": "question", "failure": "danger", "fail": "danger", "missing": "danger", "bug": "danger", "dropdown": "note", "admonition": "note", "versionadded": "note", "versionchanged": "note" };

/** Все имена выносок. */
export const ADMONITION_NAMES: readonly string[] = ["note", "tip", "hint", "important", "warning", "caution", "attention", "danger", "error", "seealso", "info", "todo", "abstract", "summary", "tldr", "example", "quote", "cite", "success", "check", "done", "question", "help", "faq", "failure", "fail", "missing", "bug", "dropdown", "admonition", "versionadded", "versionchanged"];

/** Роли-ссылки. */
export const REF_ROLE_NAMES: readonly string[] = ["ref", "numref", "eq", "prf:ref", "proof:ref"];

/** Варианты {cite:*}. */
export const CITE_ROLE_NAMES: readonly string[] = ["cite", "cite:p", "cite:t", "cite:ps", "cite:ts", "cite:ct", "cite:cts", "cite:alp", "cite:alps", "cite:label", "cite:labelpar", "cite:year", "cite:yearpar", "cite:author", "cite:authors", "cite:authorpar", "cite:authorpars", "cite:cauthor", "cite:cauthors"];

/** Роли, которым нужен внешний контекст. */
export const CONTEXT_ROLE_NAMES: readonly string[] = ["term", "doc", "index", "math"];

/** Роли-форматирование без контекста. */
export const SIMPLE_ROLE_NAMES: readonly string[] = ["sub", "subscript", "sup", "superscript", "u", "underline", "kbd", "keyboard", "del", "delete", "strike", "sc", "smallcaps", "abbr", "abbreviation", "si", "chem", "chemicalFormula", "download", "button"];

/** Виды кросс-ссылок. */
export const XREF_KINDS: readonly string[] = ["fig", "tbl", "eq", "sec", "lst", "app", "doc"];

/** Подписи видов кросс-ссылок. */
export const XREF_LABELS: Readonly<Record<string, string>> = { "fig": "рис.", "tbl": "табл.", "eq": "", "sec": "разд.", "lst": "листинг", "app": "прил.", "doc": "док." };

/** Известные имена директив. */
export const DIRECTIVE_NAMES: readonly string[] = ["table", "list-table", "code-block", "code", "code-cell", "sourcecode", "figure", "image", "margin", "glossary", "appendix", "review-comment", "include", "literalinclude", "index", "bibliography", "blockquote", "epigraph", "pull-quote", "aside", "sidebar", "topic", "mermaid", "csv-table", "toc", "tableofcontents", "table-of-contents", "toctree", "contents", "dropdown", "embed", "openapi", "asyncapi", "jsonschema", "plantuml", "diagram", "math", "only", "if", "objects", "catalog"];

/** Допустимые стили нумерации. */
export const NUMLIST_STYLE_NAMES: readonly string[] = ["a", "A", "б", "Б", "i", "I", "1", "x", "X"];

/** Допустимые ключи атрибутов заголовка (расширение синтаксиса {key="value"}). */
export const HEADING_ATTR_NAMES: readonly string[] = ["subtitle"];

/** Фильтры подстановок, реализуемые обеими сторонами. */
export const SUBST_FILTERS_PURE: readonly string[] = ["text", "escape", "propis", "plural", "date", "number", "nl2br", "punctuate_list"];

/** Фильтры подстановок, зависящие от данных проекта (только движок). */
export const SUBST_FILTERS_ENGINE: readonly string[] = ["plain", "case", "amount", "money"];

/** Директивы-заглушки (превью: «раскрывается при сборке VaultLine»). */
export const PLACEHOLDER_DIRECTIVES: readonly string[] = ["openapi", "asyncapi", "jsonschema", "plantuml", "diagram", "objects", "catalog"];

/** Кириллические алиасы директив → канонические имена. */
export const DIRECTIVE_ALIASES: Readonly<Record<string, string>> = {
  "рисунок": "figure",
  "изображение": "image",
  "таблица": "table",
  "список-таблиц": "list-table",
  "блок-кода": "code-block",
  "код": "code",
  "примечание": "note",
  "подсказка": "tip",
  "предупреждение": "warning",
  "внимание": "warning",
  "важно": "important",
  "опасность": "danger",
  "ошибка": "error",
  "пример": "example",
  "цитата": "quote",
  "включить": "include",
  "литература": "bibliography",
  "оглавление": "toc",
  "содержание": "contents",
  "индекс": "index",
  "глоссарий": "glossary",
  "вставка": "embed",
  "формула": "math",
  "только": "only",
  "если": "if",
  "приложение": "appendix",
  "выноска": "admonition",
  "объекты": "objects",
  "справочник": "catalog"
};

/** Кириллические алиасы ролей → канонические имена. */
export const ROLE_ALIASES: Readonly<Record<string, string>> = {
  "ссылка": "ref",
  "нумерованная-ссылка": "numref",
  "термин": "term",
  "документ": "doc",
  "цитата": "cite",
  "индекс": "index",
  "формула": "math",
  "нижний": "sub",
  "верхний": "sup",
  "код": "kbd",
  "зачёркнутый": "del",
  "сокращение": "abbr"
};

/** Коды диагностик: код → {severity, description}. */
export const ISSUE_CODES: Readonly<Record<string, { severity: string; description: string }>> = {
  "MYST-REF-MISS": {
    "severity": "warning",
    "description": "Не найдена цель {ref}/{numref}."
  },
  "MYST-LABEL-DUP": {
    "severity": "error",
    "description": "Дублирующаяся метка кросс-ссылки."
  },
  "MYST-INCLUDE-ABS": {
    "severity": "error",
    "description": "Абсолютный путь в include запрещён."
  },
  "MYST-INCLUDE-SIZE": {
    "severity": "warning",
    "description": "include превышает лимит размера."
  },
  "MYST-INCLUDE-MISS": {
    "severity": "warning",
    "description": "Файл include не найден."
  },
  "MYST-ROLE-LEFT": {
    "severity": "warning",
    "description": "Необработанная роль осталась в тексте."
  },
  "MYST-SUBST-MISS": {
    "severity": "warning",
    "description": "Не найдена подстановка."
  },
  "MYST-SUBST-LEFT": {
    "severity": "warning",
    "description": "Необработанная подстановка осталась в тексте."
  },
  "MYST-DIRECTIVE-MALFORMED": {
    "severity": "warning",
    "description": "Некорректная директива."
  },
  "MYST-CITE-MISS": {
    "severity": "warning",
    "description": "Ключ цитаты отсутствует в библиографии."
  },
  "MYST-EMBED-MISS": {
    "severity": "warning",
    "description": "Цель вставки не найдена."
  },
  "VL-DEFLIST-OVERWRITTEN": {
    "severity": "info",
    "description": "Список определений перезаписан другим плагином."
  }
};
