import { App, PluginSettingTab, Setting } from "obsidian";
import type { SettingDefinitionItem } from "obsidian";

import type MarkdownVL from "./main";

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
}

export const DEFAULT_SETTINGS: MarkdownVLSettings = {
  enableTables: true,
  enablePageBreak: true,
  enableColumns: true,
  enableFencedDivs: true,
  enableDefLists: true,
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
};

/** Вид контрола настройки. */
type ControlKind = "toggle" | "text" | "textarea" | "dropdown";

/** Описание одной строки настроек (общее для обоих API). */
interface SettingSpec {
  key: keyof MarkdownVLSettings;
  label: string;
  desc: string;
  kind: ControlKind;
  placeholder?: string;
  rows?: number;
  options?: Record<string, string>;
}

/**
 * Единственный список настроек: из него строится и декларативный
 * `getSettingDefinitions()` (Obsidian 1.13+, поиск по настройкам), и
 * императивный `display()` (Obsidian < 1.13). Держать в одном месте, чтобы
 * реализации не расходились.
 */
const SETTINGS: SettingSpec[] = [
  { key: "enableTables", kind: "toggle", label: "MultiMarkdown-таблицы", desc: "caption [ … ], colspan ||, rowspan ^^, multibody, выравнивание." },
  { key: "enableColumns", kind: "toggle", label: "Колонки", desc: "::::{grid} + :::{grid-item} и > [!multi-column]." },
  { key: "enablePageBreak", kind: "toggle", label: "Разрыв страницы ///", desc: "Строка /// → визуальный разделитель." },
  { key: "enableFencedDivs", kind: "toggle", label: "Fenced div ::: {.class}", desc: 'Контейнеры ::: → <div class="…">.' },
  { key: "enableDefLists", kind: "toggle", label: "Списки определений", desc: "«Термин» + «: Определение» → список определений." },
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
];

export class MarkdownVLSettingTab extends PluginSettingTab {
  plugin: MarkdownVL;

  constructor(app: App, plugin: MarkdownVL) {
    super(app, plugin);
    this.plugin = plugin;
  }

  /**
   * Obsidian 1.13+: декларативные определения — настройки появляются в поиске
   * по настройкам, значения сохраняет Obsidian. На более старых версиях метод
   * не вызывается, вкладку рисует `display()`.
   */
  getSettingDefinitions(): SettingDefinitionItem[] {
    return SETTINGS.map((spec): SettingDefinitionItem => {
      const { key, label, desc } = spec;
      switch (spec.kind) {
        case "toggle":
          return { name: label, desc, control: { type: "toggle", key } };
        case "dropdown":
          return { name: label, desc, control: { type: "dropdown", key, options: spec.options ?? {} } };
        case "textarea":
          return {
            name: label,
            desc,
            control: { type: "textarea", key, placeholder: spec.placeholder, rows: spec.rows },
          };
        case "text":
          return { name: label, desc, control: { type: "text", key, placeholder: spec.placeholder } };
      }
    });
  }

  /** Obsidian < 1.13: императивная отрисовка того же набора настроек. */
  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    for (const spec of SETTINGS) this.renderSetting(containerEl, spec);
  }

  private renderSetting(containerEl: HTMLElement, spec: SettingSpec): void {
    const setting = new Setting(containerEl).setName(spec.label).setDesc(spec.desc);
    const save = (value: string | boolean) => {
      Object.assign(this.plugin.settings, { [spec.key]: value });
      void this.plugin.saveSettings();
    };

    switch (spec.kind) {
      case "toggle":
        setting.addToggle((t) =>
          t.setValue(Boolean(this.plugin.settings[spec.key])).onChange((v) => save(v))
        );
        break;
      case "text":
        setting.addText((t) =>
          t
            .setPlaceholder(spec.placeholder ?? "")
            .setValue(String(this.plugin.settings[spec.key]))
            .onChange((v) => save(v.trim()))
        );
        break;
      case "textarea":
        setting.addTextArea((t) =>
          t
            .setPlaceholder(spec.placeholder ?? "")
            .setValue(String(this.plugin.settings[spec.key]))
            .onChange((v) => save(v))
        );
        break;
      case "dropdown":
        setting.addDropdown((d) =>
          d
            .addOptions(spec.options ?? {})
            .setValue(String(this.plugin.settings[spec.key]))
            .onChange((v) => save(v))
        );
        break;
    }
  }
}
