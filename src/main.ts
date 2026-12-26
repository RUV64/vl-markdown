import { Notice, Plugin, TFile } from "obsidian";

import { createApi, type VlMarkdownApi } from "./api";
import { registerAuthorCommands } from "./author/register";
import { buildDiagnosticsReport } from "./diagnostics";
import { livePreviewExtension } from "./render/livepreview";
import { reviewLiveExtension } from "./render/review-live";
import { readingProcessor } from "./reading";
import { DEFAULT_SETTINGS, MarkdownVLSettings, MarkdownVLSettingTab } from "./settings";
import { invalidateCaches } from "./vault";

export default class MarkdownVL extends Plugin {
  settings!: MarkdownVLSettings;
  /** Публичный API для других плагинов (см. `src/api.ts`). */
  api?: VlMarkdownApi;

  async onload(): Promise<void> {
    await this.loadSettings();
    this.api = createApi(this.manifest.version);
    this.applyDebugOutlines();
    this.addSettingTab(new MarkdownVLSettingTab(this.app, this));
    // Авторинг VL-конструкций (вставка, мастера, снятие разметки, VL-действия).
    registerAuthorCommands(this);
    // Быстрая проверка, что Obsidian загрузил именно эту версию плагина.
    this.addCommand({
      id: "diagnostics",
      name: "Диагностика: версия и включённые шаги",
      callback: () => {
        const on = (v: boolean) => (v ? "вкл" : "выкл");
        const s = this.settings;
        new Notice(
          [
            `vl-markdown ${this.manifest.version}`,
            `live preview: ${on(s.enableLivePreview)}`,
            `таблицы: ${on(s.enableTables)} · колонки: ${on(s.enableColumns)} · ` +
              `fenced div: ${on(s.enableFencedDivs)} · списки определений: ${on(s.enableDefLists)}`,
            `директивы: ${on(s.enableDirectives)} · формулы: ${on(s.enableMath)} · ` +
              `кросс-ссылки: ${on(s.enableXrefs)} · чипы: ${on(s.enableChips)}`,
            `defines: ${s.defines ? s.defines.replace(/\n+/g, " · ") : "(пусто)"}`,
          ].join("\n"),
          15000
        );
      },
    });

    // Диагностика документа: что плагин видит в отрендеренной заметке.
    this.addCommand({
      id: "diagnostics-document",
      name: "Диагностика документа (отчёт в буфер обмена)",
      callback: () => {
        const report = buildDiagnosticsReport(this.app, this);
        void navigator.clipboard?.writeText(report).catch(() => {});
        new Notice(`VL: отчёт скопирован в буфер обмена\n${report.slice(0, 900)}`, 20000);
      },
    });

    this.registerMarkdownPostProcessor(readingProcessor(this));
    if (this.settings.enableLivePreview) {
      this.registerEditorExtension(livePreviewExtension(this));
      this.registerEditorExtension(reviewLiveExtension());
    }
    // Сброс кэша исходников/библиографии при изменении файлов.
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file instanceof TFile) invalidateCaches(file.path);
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (file instanceof TFile) invalidateCaches(file.path);
      })
    );
  }

  async loadSettings(): Promise<void> {
    const data = (await this.loadData()) as Partial<MarkdownVLSettings> | null;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data);
  }

  /**
   * Переопределяем, чтобы сбрасывать кэши исходников при любом сохранении —
   * включая случай, когда настройки пишет декларативный API Obsidian 1.13+.
   */
  async saveData(data: unknown): Promise<void> {
    await super.saveData(data);
    invalidateCaches();
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.applyDebugOutlines();
  }

  /** Отладка: обвести VL-узлы (настройка «Показывать рамки VL-узлов»). */
  applyDebugOutlines(): void {
    const on = Boolean(this.settings.debugOutlines);
    // Класс — на контейнер каждой вкладки (работает и в popout-окнах).
    this.app.workspace.iterateAllLeaves((leaf) => {
      leaf.view?.containerEl?.classList.toggle("vl-debug", on);
    });
  }
}
