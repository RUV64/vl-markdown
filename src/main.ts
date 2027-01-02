import { Notice, Plugin, TFile } from "obsidian";

import { createApi, type VlMarkdownApi } from "./api";
import {
  insertInto,
  openFrontmatterWizard,
  openGridWizard,
  openInsertPalette,
  openSmartAction,
  registerAuthorCommands,
  setOutputMode,
  smartActionAvailable,
  stripSelectionMarkup,
} from "./author/register";
import { buildDiagnosticsReport } from "./diagnostics";
import { resolveLocale, setLocale, t } from "./i18n";
import { livePreviewExtension } from "./render/livepreview";
import { reviewLiveExtension } from "./render/review-live";
import { readingProcessor } from "./reading";
import { DEFAULT_SETTINGS, MarkdownVLSettings, MarkdownVLSettingTab } from "./settings";
import { invalidateCaches } from "./vault";
import { buildVlProvider, publishProvider, unpublishProvider, type VlProviderHost } from "./vl-tools";
// Саморегистрация встроенных конструкций (markdown-it плагины, live-проходы, роли).
import "./render/constructs/index";

export default class MarkdownVL extends Plugin {
  settings!: MarkdownVLSettings;
  /** Публичный API для других плагинов (см. `src/api.ts`). */
  api?: VlMarkdownApi;

  async onload(): Promise<void> {
    await this.loadSettings();
    this.applyLanguage();
    this.api = createApi(this.manifest.version);
    this.applyDebugOutlines();
    this.addSettingTab(new MarkdownVLSettingTab(this.app, this));
    // Авторинг VL-конструкций (вставка, мастера, снятие разметки, VL-действия).
    registerAuthorCommands(this);
    // Провайдер команд для панели `vl-tools` (уровень 1, VL-контракт).
    this.publishVlProvider();
    this.app.workspace.onLayoutReady(() => this.publishVlProvider());

    // Быстрая проверка, что Obsidian загрузил именно эту версию плагина.
    this.addCommand({
      id: "diagnostics",
      name: t("commands.diagnostics"),
      callback: async () => {
        const on = (v: boolean) => (v ? "вкл" : "выкл");
        const s = this.settings;
        const { listMdPlugins } = await import("./render/pipeline");
        const { listRegisteredDirectives } = await import("./render/directive-registry");
        const { listLiveBlockPasses } = await import("./render/liveplan");
        const { READING_PASS_ORDER } = await import("./render/reading-order");
        const { listRoleSpecs } = await import("./render/role-registry");
        const md = listMdPlugins().map((p) => `${p.id}@${p.order}`).join(", ");
        const dirs = listRegisteredDirectives();
        const lp = listLiveBlockPasses().map((p) => `${p.id}@${p.order}`).join(", ");
        const rp = Object.entries(READING_PASS_ORDER).sort((a,b)=>a[1]-b[1]).map(([k,v])=>`${k}@${v}`).join(", ");
        const roles = listRoleSpecs().map((r)=>`${r.id}:${r.kind}@${r.order}`).join(", ");
        const report = [
          `vl-markdown ${this.manifest.version}`,
          `live preview: ${on(s.enableLivePreview)}`,
          `таблицы: ${on(s.enableTables)} · колонки: ${on(s.enableColumns)} · ` +
            `fenced div: ${on(s.enableFencedDivs)} · списки определений: ${on(s.enableDefLists)}`,
          `директивы: ${on(s.enableDirectives)} · формулы: ${on(s.enableMath)} · ` +
            `кросс-ссылки: ${on(s.enableXrefs)} · чипы: ${on(s.enableChips)}`,
          `defines: ${s.defines ? s.defines.replace(/\n+/g, " · ") : "(пусто)"}`,
          "",
          "Реестр (самозаявленные конструкции):",
          `md-плагины (${listMdPlugins().length}): ${md}`,
          `директивы (${dirs.length}): ${dirs.join(", ")}`,
          `live-блоки (${listLiveBlockPasses().length}): ${lp}`,
          `reading-проходы (${Object.keys(READING_PASS_ORDER).length}): ${rp}`,
          `роли (${listRoleSpecs().length}): ${roles}`,
        ].join("\n");
        await navigator.clipboard?.writeText(report).catch(() => {});
        new Notice(report, 20000);
      },
    });

    // Диагностика документа: что плагин видит в отрендеренной заметке.
    this.addCommand({
      id: "diagnostics-document",
      name: t("commands.diagnosticsDocument"),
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

  onunload(): void {
    // Снимаем провайдер, чтобы панель `vl-tools` не держала мёртвые кнопки.
    unpublishProvider(this.app);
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
    this.applyLanguage();
    this.publishVlProvider();
    this.applyDebugOutlines();
  }

  /** Устанавливает язык интерфейса по настройке (`auto` → язык Obsidian). */
  applyLanguage(): void {
    setLocale(resolveLocale(this.settings.language));
  }

  /**
   * Публикует провайдер обработчиков в `vl-tools` (см. `src/vl-tools.ts`).
   * Идемпотентно; можно вызывать повторно (например, после смены языка).
   */
  publishVlProvider(): void {
    const host: VlProviderHost = {
      insert: (editor, item) => {
        if (editor) insertInto(editor, item);
      },
      openPalette: (editor, category) => {
        if (editor) openInsertPalette(this.app, editor, category);
      },
      gridWizard: (editor) => {
        if (editor) openGridWizard(this.app, editor);
      },
      frontmatterWizard: (editor) => {
        if (editor) openFrontmatterWizard(this.app, editor);
      },
      stripMarkup: (editor) => {
        if (editor) stripSelectionMarkup(editor);
      },
      smartActionAvailable,
      smartAction: (editor) => {
        if (editor) openSmartAction(this.app, editor);
      },
      setMode: (mode) => setOutputMode(this.app, mode),
    };
    publishProvider(this.app, buildVlProvider(host));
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
