import { App, PluginSettingTab } from "obsidian";
import type { SettingDefinitionItem } from "obsidian";

import type MarkdownVL from "./main";
import { DEFAULT_SETTINGS, SETTINGS, type MarkdownVLSettings } from "./settings-spec";

export { DEFAULT_SETTINGS };
export type { MarkdownVLSettings };

/**
 * Вкладка настроек `vl-markdown` — декларативная (Obsidian 1.13+):
 * `getSettingDefinitions()` строит элементы (с поиском по настройкам), а
 * значения читает и пишет `getControlValue`/`setControlValue`.
 */
export class MarkdownVLSettingTab extends PluginSettingTab {
  plugin: MarkdownVL;

  constructor(app: App, plugin: MarkdownVL) {
    super(app, plugin);
    this.plugin = plugin;
  }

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
}
