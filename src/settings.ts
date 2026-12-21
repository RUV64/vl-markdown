import { App, PluginSettingTab, Setting } from "obsidian";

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
  bibPath: "",
  cslStyle: "numeric",
  defines: "",
};

export class MarkdownVLSettingTab extends PluginSettingTab {
  plugin: MarkdownVL;

  constructor(app: App, plugin: MarkdownVL) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    const toggle = (name: keyof MarkdownVLSettings, label: string, desc: string) =>
      new Setting(containerEl)
        .setName(label)
        .setDesc(desc)
        .addToggle((t) =>
          t.setValue(Boolean(this.plugin.settings[name])).onChange(async (v) => {
            (this.plugin.settings[name] as boolean) = v;
            await this.plugin.saveSettings();
          })
        );

    toggle("enableTables", "MultiMarkdown-таблицы", "caption [ … ], colspan ||, rowspan ^^, multibody, выравнивание.");
    toggle("enableColumns", "Колонки", "::::{grid} + :::{grid-item} и > [!multi-column].");
    toggle("enablePageBreak", "Разрыв страницы ///", "Строка /// → визуальный разделитель.");
    toggle("enableFencedDivs", "Fenced div ::: {.class}", 'Контейнеры ::: → <div class="…">.');
    toggle("enableDefLists", "Списки определений", "«Термин» + «: Определение» → список определений.");
    toggle("enableXrefs", "Кросс-ссылки", "{#fig:label}, [#fig:label], {ref}/{numref} (нумерация локальная).");
    toggle("enableIndex", "Указатель {index}", "Роль {index}`термин` и директива {index}.");
    toggle("enableCitations", "Цитаты CSL (фолбэк)", "{cite}/{bibliography}: numeric или author-date.");
    toggle("enableChips", "Build-time чипы", "{{ … }} и {include}/{openapi}/… как чипы.");
    toggle("enableDirectives", "MyST-директивы", "```{note}```, ```{figure}```, ```{table}```, ```{glossary}```, ```{only}```/```{if}``` и др.");
    toggle("enableMath", "Формулы", "```math и блочные формулы с меткой $$…$$ {#eq:…}.");
    toggle("enableLivePreview", "Live preview", "Виджет «///» и подсветка ::: / {{ }} в редакторе.");

    new Setting(containerEl)
      .setName("Путь к .bib")
      .setDesc("Относительно корня vault (для {cite}/{bibliography}).")
      .addText((t) =>
        t
          .setPlaceholder("references.bib")
          .setValue(this.plugin.settings.bibPath)
          .onChange(async (v) => {
            this.plugin.settings.bibPath = v.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Defines (условия и подстановки)")
      .setDesc("Строки key=value (как -oo define=key=value в VaultLine): для {if}/{only} и {{ key }}.")
      .addTextArea((t) =>
        t
          .setPlaceholder("product=vaultline\nedition=pro")
          .setValue(this.plugin.settings.defines)
          .onChange(async (v) => {
            this.plugin.settings.defines = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Стиль цитирования")
      .setDesc("numeric или author-date (полный CSL — при сборке VaultLine).")
      .addDropdown((d) =>
        d
          .addOption("numeric", "numeric")
          .addOption("author-date", "author-date")
          .setValue(this.plugin.settings.cslStyle)
          .onChange(async (v) => {
            this.plugin.settings.cslStyle = v;
            await this.plugin.saveSettings();
          })
      );
  }
}
