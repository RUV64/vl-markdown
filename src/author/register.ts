import { Editor, Notice } from "obsidian";

import type MarkdownVL from "../main";
import { applyInsertable, CONSTRUCTS, filterByCategory, slugify, type Insertable } from "./catalog";
import { FrontmatterModal } from "./frontmatter-modal";
import { GridModal } from "./grid-modal";
import { INSERT_PALETTE_TITLE, InsertPaletteModal } from "./palette-modal";
import { vlSuggestions } from "./recognize";
import { stripVlMarkup } from "./strip";
import { AuthorSuggestModal } from "./suggest-modal";

/** Вставляет конструкцию в курсор / вокруг выделения и ставит курсор. */
function insertInto(editor: Editor, item: Insertable): void {
    const { text, cursorOffset } = applyInsertable(item, editor.getSelection());
    const from = editor.getCursor("from");
    editor.replaceSelection(text);
    editor.setCursor(editor.offsetToPos(editor.posToOffset(from) + cursorOffset));
}

/**
 * Регистрирует команды авторинга VL-конструкций.
 *
 * Отдельные команды вставки (`grouped`/`all`) можно не показывать — настройка
 * `commandMode: 'off'` оставляет только одну команду палитры, не засоряя список
 * команд Obsidian.
 */
export function registerAuthorCommands(plugin: MarkdownVL): void {
    const openPalette = (editor: Editor, category?: string): void => {
        const items = category ? filterByCategory(CONSTRUCTS, category) : CONSTRUCTS;
        new InsertPaletteModal(
            plugin.app,
            items,
            (item) => insertInto(editor, item),
            INSERT_PALETTE_TITLE,
            editor.getSelection(),
        ).open();
    };

    plugin.addCommand({
        id: "vl-insert",
        name: "Вставить конструкцию VL",
        editorCallback: (editor) => openPalette(editor),
    });

    const mode = plugin.settings.commandMode;
    if (mode === "grouped") {
        for (const category of [...new Set(CONSTRUCTS.map((item) => item.category))]) {
            plugin.addCommand({
                id: `vl-insert-cat-${slugify(category)}`,
                name: `Вставить: ${category}…`,
                editorCallback: (editor) => openPalette(editor, category),
            });
        }
    } else if (mode === "all") {
        for (const item of CONSTRUCTS) {
            plugin.addCommand({
                id: `vl-insert-${slugify(item.id)}`,
                name: `Вставить: ${item.label}`,
                editorCallback: (editor) => insertInto(editor, item),
            });
        }
    }

    plugin.addCommand({
        id: "vl-grid-wizard",
        name: "Сетка… (мастер)",
        editorCallback: (editor) =>
            new GridModal(plugin.app, (markup) => editor.replaceSelection(`\n${markup}`)).open(),
    });

    plugin.addCommand({
        id: "vl-frontmatter-wizard",
        name: "Frontmatter… (мастер)",
        editorCallback: (editor) =>
            new FrontmatterModal(plugin.app, (markup) => {
                if (!markup) return;
                editor.replaceRange(markup, { line: 0, ch: 0 }, { line: 0, ch: 0 });
            }).open(),
    });

    plugin.addCommand({
        id: "vl-strip-markup",
        name: "Снять VL-разметку",
        editorCallback: (editor) => {
            const selection = editor.getSelection();
            if (!selection) {
                new Notice("VL: выделите текст.");
                return;
            }
            const out = stripVlMarkup(selection);
            if (out !== selection) editor.replaceSelection(out);
        },
    });

    plugin.addCommand({
        id: "vl-smart-action",
        name: "Умное действие по выделению (VL)",
        editorCheckCallback: (checking: boolean, editor: Editor) => {
            const selection = editor.getSelection();
            const items = vlSuggestions(selection);
            if (items.length === 0) return false;
            if (!checking) {
                new AuthorSuggestModal(plugin.app, items, (suggestion) => {
                    editor.replaceSelection(suggestion.apply(selection));
                }).open();
            }
            return true;
        },
    });
}
