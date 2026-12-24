import { App, PluginSettingTab, Setting } from "obsidian";
import type { SettingDefinitionItem } from "obsidian";

import type MarkdownVL from "./main";
import { DEFAULT_SETTINGS, SETTINGS, type MarkdownVLSettings, type SettingSpec } from "./settings-spec";

export { DEFAULT_SETTINGS };
export type { MarkdownVLSettings };

export class MarkdownVLSettingTab extends PluginSettingTab {
  plugin: MarkdownVL;

  constructor(app: App, plugin: MarkdownVL) {
    super(app, plugin);
    this.plugin = plugin;
  }

  /**
   * Obsidian 1.13+: декларативные определения — настройки появляются в поиске
   * по настройкам. На более старых версиях метод не вызывается, вкладку рисует
   * `display()`.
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

  /** Значение настройки — из настроек плагина (не из vault-конфига Obsidian). */
  getControlValue(key: string): unknown {
    return (this.plugin.settings as unknown as Record<string, unknown>)[key];
  }

  /** Сохраняет значение настройки и применяет побочные эффекты. */
  async setControlValue(key: string, value: unknown): Promise<void> {
    (this.plugin.settings as unknown as Record<string, unknown>)[key] = value;
    await this.plugin.saveSettings();
    this.plugin.applyDebugOutlines();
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
      this.plugin.applyDebugOutlines();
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
