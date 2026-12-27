/**
 * Спецификация настроек `vl-markdown` (чистые данные, без Obsidian).
 *
 * Из неё строится декларативный `getSettingDefinitions()` (Obsidian 1.13+,
 * поиск по настройкам).
 */

import type { LanguageSetting } from "./i18n/core";

export interface MarkdownVLSettings {
  /** MultiMarkdown-таблицы (caption/colspan/rowspan/multibody). */
  enableTables: boolean;
  /** Разрыв страницы `///`. */
  enablePageBreak: boolean;
  /** Колонки `::::{grid}` / `> [!multi-column]`. */
  enableColumns: boolean;
  /** Fenced div `::: {.class}`. */
  enableFencedDivs: boolean;
  /** Списки определений `Термин` + `: Определение`. */
  enableDefLists: boolean;
  /** Иерархические нумерованные списки `:::{numlist}` + пункты `;`. */
  enableNumlist: boolean;
  /** Кросс-ссылки `{#kind:label}` / `[#kind:label]` / `{ref}` / `{numref}`. */
  enableXrefs: boolean;
  /** Задний указатель `{index}`. */
  enableIndex: boolean;
  /** Цитаты `{cite}` / `{bibliography}` (встроенный фолбэк). */
  enableCitations: boolean;
  /** Build-time чипы `{{ … }}` / `{include}`. */
  enableChips: boolean;
  /** MyST-директивы ```{note}```/```{figure}```/… */
  enableDirectives: boolean;
  /** Формулы: fenced math и блочные формулы с меткой. */
  enableMath: boolean;
  /** Live preview (CodeMirror). */
  enableLivePreview: boolean;
  /** Отладка: обвести все VL-узлы пунктирной рамкой. */
  debugOutlines: boolean;
  /** Путь к .bib в vault (для `{cite}`/`{bibliography}`). */
  bibPath: string;
  /** Стиль цитирования: `numeric` | `author-date`. */
  cslStyle: string;
  /** Определения `key=value` (как `-oo define=…`): условия и подстановки. */
  defines: string;
  /** Команды вставки VL-конструкций: off / grouped / all. */
  commandMode: "off" | "grouped" | "all";
  /** Язык интерфейса: auto (по Obsidian) / ru / en. */
  language: LanguageSetting;
}

export const DEFAULT_SETTINGS: MarkdownVLSettings = {
  enableTables: true,
  enablePageBreak: true,
  enableColumns: true,
  enableFencedDivs: true,
  enableDefLists: true,
  enableNumlist: true,
  enableXrefs: true,
  enableIndex: true,
  enableCitations: false,
  enableChips: true,
  enableDirectives: true,
  enableMath: true,
  enableLivePreview: true,
  debugOutlines: false,
  bibPath: "",
  cslStyle: "numeric",
  defines: "",
  commandMode: "grouped",
  language: "auto",
};

/** Вид контрола настройки. */
export type ControlKind = "toggle" | "text" | "textarea" | "dropdown";

/** Описание одной строки настроек (общее для обоих API). */
export interface SettingSpec {
  key: keyof MarkdownVLSettings;
  label: string;
  desc: string;
  kind: ControlKind;
  placeholder?: string;
  rows?: number;
  options?: Record<string, string>;
}

/** Единственный список настроек. */
export const SETTINGS: SettingSpec[] = [
  { key: "enableTables", kind: "toggle", label: "MultiMarkdown-таблицы", desc: "caption [ … ], colspan ||, rowspan ^^, multibody, выравнивание." },
  { key: "enableColumns", kind: "toggle", label: "Колонки", desc: "::::{grid} + :::{grid-item} и > [!multi-column]." },
  { key: "enablePageBreak", kind: "toggle", label: "Разрыв страницы ///", desc: "Строка /// → визуальный разделитель." },
  { key: "enableFencedDivs", kind: "toggle", label: "Fenced div ::: {.class}", desc: 'Контейнеры ::: → <div class="…">.' },
  { key: "enableDefLists", kind: "toggle", label: "Списки определений", desc: "«Термин» + «: Определение» → список определений." },
  { key: "enableNumlist", kind: "toggle", label: "Иерархические списки", desc: ":::{numlist} + пункты `;` (уровни по отступу; номера a/A/б/Б/i/I/1/x/X)." },
  { key: "enableXrefs", kind: "toggle", label: "Кросс-ссылки", desc: "{#fig:label}, [#fig:label], {ref}/{numref} (нумерация локальная)." },
  { key: "enableIndex", kind: "toggle", label: "Указатель {index}", desc: "Роль {index}`термин` и директива {index}." },
  { key: "enableCitations", kind: "toggle", label: "Цитаты CSL (фолбэк)", desc: "{cite}/{bibliography}: numeric или author-date." },
  { key: "enableChips", kind: "toggle", label: "Build-time чипы", desc: "{{ … }} и {include}/{openapi}/… как чипы." },
  { key: "enableDirectives", kind: "toggle", label: "MyST-директивы", desc: "```{note}```, ```{figure}```, ```{table}```, ```{glossary}```, ```{only}```/```{if}``` и др." },
  { key: "enableMath", kind: "toggle", label: "Формулы", desc: "```math и блочные формулы с меткой $$…$$ {#eq:…}." },
  { key: "enableLivePreview", kind: "toggle", label: "Live preview", desc: "Виджет «///» и подсветка ::: / {{ }} в редакторе." },
  { key: "debugOutlines", kind: "toggle", label: "Показывать рамки VL-узлов", desc: "Отладка: обвести все элементы плагина пунктиром." },
  {
    key: "bibPath",
    kind: "text",
    label: "Путь к .bib",
    desc: "Относительно корня vault (для {cite}/{bibliography}).",
    placeholder: "references.bib",
  },
  {
    key: "defines",
    kind: "textarea",
    label: "Defines (условия и подстановки)",
    desc: "Строки key=value (как -oo define=key=value в VaultLine): для {if}/{only} и {{ key }}.",
    placeholder: "product=vaultline\nedition=pro",
  },
  {
    key: "cslStyle",
    kind: "dropdown",
    label: "Стиль цитирования",
    desc: "numeric или author-date (полный CSL — при сборке VaultLine).",
    options: { numeric: "numeric", "author-date": "author-date" },
  },
  {
    key: "commandMode",
    kind: "dropdown",
    label: "Команды вставки VL",
    desc: "Как выставлять конструкции VL в списке команд: по группам, каждый элемент или только палитра.",
    options: { off: "Только палитра", grouped: "По группам", all: "Каждый элемент" },
  },
  {
    key: "language",
    kind: "dropdown",
    label: "Язык интерфейса",
    desc: "Названия команд и кнопок панели vl-tools. auto — язык Obsidian.",
    options: { auto: "Авто", ru: "Русский", en: "English" },
  },
];
