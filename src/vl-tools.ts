/**
 * Интеграция с панелью `vl-tools` (VL-контракт, уровень 1).
 *
 * Публикуем провайдер `{ pluginId, pluginName, version, groups, handlers }`:
 * `vl-tools` строит по нему кнопки панели с группами и иконками — без ручной
 * настройки «Внешние команды». Контракт — `vl-tools/docs/vl-contract.md`.
 *
 * Модуль headless (только `obsidian`-типы и `t()`): не тянет CodeMirror/Obsidian
 * в рантайме. Регистрация идемпотентна — `vl-tools` хранит провайдеров по
 * `pluginId`, повторный вызов перезаписывает. Сервисные команды (диагностика) в
 * провайдер намеренно не попадают: панель — про работу с текстом.
 */
import type { App, Editor } from 'obsidian';

import icons from './constants/icons.json';
import type { Insertable } from './author/catalog';
import { CONSTRUCTS } from './author/catalog';
import { localizedKey, t } from './i18n/core';
import type { OutputMode } from './output-mode';

/** id плагина Obsidian (= префикс команд `vl-markdown:`). */
export const VL_PROVIDER_ID = 'vl-markdown';

/**
 * Версия VL-контракта (semver). Совместимость — по мажорной версии;
 * текущий контракт `vl-tools` — `1.0.0`.
 */
export const VL_CONTRACT_VERSION = '1.0.0';

/** Контекст, который `vl-tools` передаёт обработчику. */
export interface VlEditorContext {
  /** Активный редактор (или `null` у «прикладных» действий). */
  editor: Editor | null;
  /** Текущее выделение. */
  selection: string;
}

/** Описание группы обработчиков. */
export interface VlGroupDescriptor {
  id: string;
  /** Локализованное название (приоритет). */
  title: string;
  /** i18n-ключ названия (задел под общий слой i18n). */
  titleKey?: string;
  icon?: string;
  order?: number;
}

/** Описание одного обработчика (кнопки панели). */
export interface VlHandlerDescriptor {
  id: string;
  /** Локализованное название (приоритет). */
  title: string;
  /** i18n-ключ названия (задел под общий слой i18n). */
  titleKey?: string;
  /** id группы из `groups`. */
  group: string;
  icon?: string;
  /** Полный id команды Obsidian — для подсказки и отката на уровень 0. */
  command?: string;
  /** Доступность обработчика в контексте. */
  available?(ctx: VlEditorContext): boolean;
  run(ctx: VlEditorContext): void | Promise<void>;
}

/** Провайдер обработчиков, публикуемый внешним плагином. */
export interface VlHandlersProvider {
  pluginId: string;
  pluginName: string;
  version: string;
  groups: VlGroupDescriptor[];
  handlers: VlHandlerDescriptor[];
}

/** Runtime-API `vl-tools` (доступно как `plugin.api`). */
interface VlApi {
  readonly version: string;
  registerHandlers(provider: VlHandlersProvider): void;
  unregisterHandlers(pluginId: string): void;
}

/** Форма недокументированного `app.plugins` Obsidian. */
interface AppWithPlugins {
  plugins?: {
    plugins?: Record<string, { api?: VlApi } | undefined>;
  };
}

/** Runtime-API `vl-tools` или `null`, если плагин не загружен/выключен. */
export function getVlApi(app: App): VlApi | null {
  const plugins = (app as unknown as AppWithPlugins).plugins?.plugins;
  return plugins?.['vl-tools']?.api ?? null;
}

/**
 * Публикует провайдер в `vl-tools`.
 * @returns `false`, если `vl-tools` недоступен (можно повторить позже).
 */
export function publishProvider(app: App, provider: VlHandlersProvider): boolean {
  const api = getVlApi(app);
  if (!api) return false;
  api.registerHandlers(provider);
  return true;
}

/** Снимает регистрацию провайдера (при выгрузке плагина). */
export function unpublishProvider(app: App): void {
  getVlApi(app)?.unregisterHandlers(VL_PROVIDER_ID);
}

/**
 * Хост, реализуемый плагином: мост между описанием обработчиков и действиями.
 * Так модуль остаётся чистым и тестируемым без Obsidian.
 */
export interface VlProviderHost {
  /** Вставляет конструкцию каталога в редактор. */
  insert(editor: Editor | null, item: Insertable): void;
  /** Открывает палитру вставки (можно с категорией). */
  openPalette(editor: Editor | null, category?: string): void;
  /** Мастер сетки. */
  gridWizard(editor: Editor | null): void;
  /** Мастер frontmatter. */
  frontmatterWizard(editor: Editor | null): void;
  /** Снимает служебную VL-разметку с выделения. */
  stripMarkup(editor: Editor | null): void;
  /** Есть ли для выделения VL-действия. */
  smartActionAvailable(selection: string): boolean;
  /** Открывает выбор VL-действия для выделения. */
  smartAction(editor: Editor | null): void;
  /** Переключает режим вывода заметки. */
  setMode(mode: OutputMode): void;
}

/** Группа требует активный редактор. */
function needsEditor(ctx: VlEditorContext): boolean {
  return ctx.editor !== null;
}

/** Полный id команды Obsidian для обработчика. */
function commandId(id: string): string {
  return `${VL_PROVIDER_ID}:${id}`;
}

/**
 * Категория каталога → группа панели. Инлайн/блоки/frontmatter собираются в
 * «Вставка»; отдельными группами идут директивы, роли, метки, подстановки и
 * сетки/контейнеры (см. `docs/vlt-recommends.md`).
 */
const GROUP_BY_CATEGORY: Readonly<Record<string, string>> = {
  Директивы: 'directives',
  Роли: 'roles',
  Метки: 'labels',
  Подстановки: 'substitutions',
  Контейнеры: 'containers',
};

/** Группа панели для категории каталога. */
export function groupForCategory(category: string): string {
  return GROUP_BY_CATEGORY[category] ?? 'insert';
}

/** Иконка обработчика: своя → иконка категории → общая. */
function iconFor(item: Insertable): string {
  const itemIcons = icons.itemIcons as Record<string, string>;
  const categoryIcons = icons.categoryIcons as Record<string, string>;
  return itemIcons[item.id] ?? categoryIcons[item.category] ?? icons.defaultIcon;
}

/** Собирает провайдер `vl-tools` из хоста: группы, обработчики, иконки. */
export function buildVlProvider(host: VlProviderHost): VlHandlersProvider {
  const groups: VlGroupDescriptor[] = [
    { id: 'insert', title: t('groups.insert'), titleKey: 'groups.insert', icon: 'plus', order: 1 },
    { id: 'directives', title: t('groups.directives'), titleKey: 'groups.directives', icon: 'file-text', order: 2 },
    { id: 'roles', title: t('groups.roles'), titleKey: 'groups.roles', icon: 'braces', order: 3 },
    { id: 'labels', title: t('groups.labels'), titleKey: 'groups.labels', icon: 'tag', order: 4 },
    { id: 'substitutions', title: t('groups.substitutions'), titleKey: 'groups.substitutions', icon: 'variable', order: 5 },
    { id: 'containers', title: t('groups.containers'), titleKey: 'groups.containers', icon: 'columns', order: 6 },
    { id: 'view', title: t('groups.view'), titleKey: 'groups.view', icon: 'eye', order: 7 },
  ];

  const handlers: VlHandlerDescriptor[] = [
    // ─── Команды вставки ─────────────────────────────────────────────────
    {
      id: 'vl-insert',
      title: t('commands.insert'),
      titleKey: 'commands.insert',
      group: 'insert',
      icon: 'plus',
      command: commandId('vl-insert'),
      available: needsEditor,
      run: (ctx) => host.openPalette(ctx.editor),
    },
    {
      id: 'vl-grid-wizard',
      title: t('commands.gridWizard'),
      titleKey: 'commands.gridWizard',
      group: 'insert',
      icon: 'layout-grid',
      command: commandId('vl-grid-wizard'),
      available: needsEditor,
      run: (ctx) => host.gridWizard(ctx.editor),
    },
    {
      id: 'vl-frontmatter-wizard',
      title: t('commands.frontmatterWizard'),
      titleKey: 'commands.frontmatterWizard',
      group: 'insert',
      icon: 'file-json',
      command: commandId('vl-frontmatter-wizard'),
      available: needsEditor,
      run: (ctx) => host.frontmatterWizard(ctx.editor),
    },
    {
      id: 'vl-strip-markup',
      title: t('commands.stripMarkup'),
      titleKey: 'commands.stripMarkup',
      group: 'insert',
      icon: 'eraser',
      command: commandId('vl-strip-markup'),
      available: needsEditor,
      run: (ctx) => host.stripMarkup(ctx.editor),
    },
    {
      id: 'vl-smart-action',
      title: t('commands.smartAction'),
      titleKey: 'commands.smartAction',
      group: 'insert',
      icon: 'wand-2',
      command: commandId('vl-smart-action'),
      available: (ctx) => needsEditor(ctx) && host.smartActionAvailable(ctx.selection),
      run: (ctx) => host.smartAction(ctx.editor),
    },

    // ─── Элементы каталога (по одному на конструкцию) ────────────────────
    ...CONSTRUCTS.map((item): VlHandlerDescriptor => ({
      id: `vl-insert-${item.id}`,
      title: localizedKey(`insert.${item.id}`, item.label),
      titleKey: `insert.${item.id}`,
      group: groupForCategory(item.category),
      icon: iconFor(item),
      command: commandId(`vl-insert-${item.id}`),
      available: needsEditor,
      run: (ctx) => host.insert(ctx.editor, item),
    })),

    // ─── Режимы вывода ───────────────────────────────────────────────────
    {
      id: 'vl-mode-reading',
      title: t('commands.modeReading'),
      titleKey: 'commands.modeReading',
      group: 'view',
      icon: 'book-open',
      command: commandId('vl-mode-reading'),
      run: () => host.setMode('reading'),
    },
    {
      id: 'vl-mode-live',
      title: t('commands.modeLive'),
      titleKey: 'commands.modeLive',
      group: 'view',
      icon: 'eye',
      command: commandId('vl-mode-live'),
      run: () => host.setMode('live'),
    },
    {
      id: 'vl-mode-source',
      title: t('commands.modeSource'),
      titleKey: 'commands.modeSource',
      group: 'view',
      icon: 'code',
      command: commandId('vl-mode-source'),
      run: () => host.setMode('source'),
    },
  ];

  return {
    pluginId: VL_PROVIDER_ID,
    pluginName: 'VL Markdown',
    version: VL_CONTRACT_VERSION,
    groups,
    handlers,
  };
}
