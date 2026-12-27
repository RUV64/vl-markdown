import { Editor, MarkdownView, Notice } from 'obsidian';
import type { App } from 'obsidian';

import { t } from '../i18n';
import { outputModeState, type OutputMode } from '../output-mode';
import type MarkdownVL from '../main';
import { applyInsertable, CONSTRUCTS, filterByCategory, slugify, type Insertable } from './catalog';
import { FrontmatterModal } from './frontmatter-modal';
import { GridModal } from './grid-modal';
import { InsertPaletteModal } from './palette-modal';
import { vlSuggestions } from './recognize';
import { stripVlMarkup } from './strip';
import { AuthorSuggestModal } from './suggest-modal';

/** Вставляет конструкцию в курсор / вокруг выделения и ставит курсор. */
export function insertInto(editor: Editor, item: Insertable): void {
    const { text, cursorOffset } = applyInsertable(item, editor.getSelection());
    const from = editor.getCursor('from');
    editor.replaceSelection(text);
    editor.setCursor(editor.offsetToPos(editor.posToOffset(from) + cursorOffset));
}

/** Открывает палитру вставки (`category` — сузить до одной категории). */
export function openInsertPalette(app: App, editor: Editor, category?: string): void {
    const items = category ? filterByCategory(CONSTRUCTS, category) : CONSTRUCTS;
    new InsertPaletteModal(
        app,
        items,
        (item) => insertInto(editor, item),
        t('palette.title'),
        editor.getSelection(),
    ).open();
}

/** Мастер сетки `::::{grid} N`. */
export function openGridWizard(app: App, editor: Editor): void {
    new GridModal(app, (markup) => editor.replaceSelection(`\n${markup}`)).open();
}

/** Мастер frontmatter (вставляет шапку в начало заметки). */
export function openFrontmatterWizard(app: App, editor: Editor): void {
    new FrontmatterModal(app, (markup) => {
        if (!markup) return;
        editor.replaceRange(markup, { line: 0, ch: 0 }, { line: 0, ch: 0 });
    }).open();
}

/** Снимает служебную VL-разметку с выделения. */
export function stripSelectionMarkup(editor: Editor): void {
    const selection = editor.getSelection();
    if (!selection) {
        new Notice(t('notices.stripNoSelection'));
        return;
    }
    const out = stripVlMarkup(selection);
    if (out !== selection) editor.replaceSelection(out);
}

/** Есть ли для выделения VL-умные действия. */
export function smartActionAvailable(selection: string): boolean {
    return vlSuggestions(selection).length > 0;
}

/** Открывает выбор VL-действия для выделения. */
export function openSmartAction(app: App, editor: Editor): void {
    const selection = editor.getSelection();
    const items = vlSuggestions(selection);
    if (items.length === 0) return;
    new AuthorSuggestModal(app, items, (suggestion) => {
        editor.replaceSelection(suggestion.apply(selection));
    }).open();
}

/** Переключает режим вывода активной заметки (чтение / Live / исходник). */
export function setOutputMode(app: App, mode: OutputMode): void {
    const view = app.workspace.getActiveViewOfType(MarkdownView);
    if (!view) return;
    void view.setState({ ...view.getState(), ...outputModeState(mode) }, { history: false });
}

/**
 * Регистрирует команды авторинга VL-конструкций и переключения режима вывода.
 *
 * Отдельные команды вставки (`grouped`/`all`) можно не показывать — настройка
 * `commandMode: 'off'` оставляет только одну команду палитры, не засоряя список
 * команд Obsidian. id команд стабильны и с префиксом `vl-`.
 */
export function registerAuthorCommands(plugin: MarkdownVL): void {
    plugin.addCommand({
        id: 'vl-insert',
        name: t('commands.insert'),
        editorCallback: (editor) => openInsertPalette(plugin.app, editor),
    });

    const mode = plugin.settings.commandMode;
    if (mode === 'grouped') {
        for (const category of [...new Set(CONSTRUCTS.map((item) => item.category))]) {
            plugin.addCommand({
                id: `vl-insert-cat-${slugify(category)}`,
                name: `${t('commands.insert')}: ${category}…`,
                editorCallback: (editor) => openInsertPalette(plugin.app, editor, category),
            });
        }
    } else if (mode === 'all') {
        for (const item of CONSTRUCTS) {
            plugin.addCommand({
                id: `vl-insert-${item.id}`,
                name: `${t('commands.insert')}: ${item.label}`,
                editorCallback: (editor) => insertInto(editor, item),
            });
        }
    }

    plugin.addCommand({
        id: 'vl-grid-wizard',
        name: t('commands.gridWizard'),
        editorCallback: (editor) => openGridWizard(plugin.app, editor),
    });

    plugin.addCommand({
        id: 'vl-frontmatter-wizard',
        name: t('commands.frontmatterWizard'),
        editorCallback: (editor) => openFrontmatterWizard(plugin.app, editor),
    });

    plugin.addCommand({
        id: 'vl-strip-markup',
        name: t('commands.stripMarkup'),
        editorCallback: (editor) => stripSelectionMarkup(editor),
    });

    plugin.addCommand({
        id: 'vl-smart-action',
        name: t('commands.smartAction'),
        editorCheckCallback: (checking: boolean, editor: Editor) => {
            if (!smartActionAvailable(editor.getSelection())) return false;
            if (!checking) openSmartAction(plugin.app, editor);
            return true;
        },
    });

    // Режимы вывода (чтение / Live / исходник) — группа «Вид» панели.
    plugin.addCommand({
        id: 'vl-mode-reading',
        name: t('commands.modeReading'),
        callback: () => setOutputMode(plugin.app, 'reading'),
    });
    plugin.addCommand({
        id: 'vl-mode-live',
        name: t('commands.modeLive'),
        callback: () => setOutputMode(plugin.app, 'live'),
    });
    plugin.addCommand({
        id: 'vl-mode-source',
        name: t('commands.modeSource'),
        callback: () => setOutputMode(plugin.app, 'source'),
    });
}
