/**
 * Редакционные примечания в Live Preview (CodeMirror 6).
 *
 * Разметку `span.vl-review` создаёт `vl-tools`; здесь — отображение: теги
 * скрываются, содержимое подчёркивается цветом автора (`--vl-review-color`),
 * во всплывающей подсказке — «автор → кому: примечание». Внутри редактируемого
 * фрагмента (курсор в примечании) показывается исходник как есть.
 */

import { RangeSetBuilder, type Extension } from "@codemirror/state";
import {
    Decoration,
    ViewPlugin,
    type DecorationSet,
    type EditorView,
    type ViewUpdate,
} from "@codemirror/view";
import { editorLivePreviewField } from "obsidian";

import { findReviewRanges, reviewColor, reviewText } from "./review";

/** Строит разметку примечаний для текущего состояния. */
function buildReviewDecorations(view: EditorView): DecorationSet {
    const items: { from: number; to: number; deco: Decoration }[] = [];
    if (view.state.field(editorLivePreviewField, false)) {
        const text = view.state.doc.toString();
        const selection = view.state.selection.main;

        for (const range of findReviewRanges(text)) {
            // Внутри фрагмента с курсором/выделением — показываем исходник.
            if (selection.from <= range.end && selection.to >= range.start) continue;

            const color = reviewColor(range.info);
            items.push({ from: range.start, to: range.innerStart, deco: Decoration.replace({}) });
            items.push({
                from: range.innerStart,
                to: range.innerEnd,
                deco: Decoration.mark({
                    class: "vl-review",
                    attributes: { style: `--vl-review-color: ${color}`, title: reviewText(range.info) },
                }),
            });
            items.push({ from: range.innerEnd, to: range.end, deco: Decoration.replace({}) });
        }
    }

    items.sort((a, b) => a.from - b.from || a.to - b.to);
    const builder = new RangeSetBuilder<Decoration>();
    for (const item of items) builder.add(item.from, item.to, item.deco);
    return builder.finish();
}

class ReviewLivePlugin {
    decorations: DecorationSet;

    constructor(view: EditorView) {
        this.decorations = buildReviewDecorations(view);
    }

    update(update: ViewUpdate): void {
        if (update.docChanged || update.selectionSet || update.viewportChanged) {
            this.decorations = buildReviewDecorations(update.view);
        }
    }
}

/** CM-расширение отображения примечаний для Live Preview. */
export function reviewLiveExtension(): Extension {
    return ViewPlugin.fromClass(ReviewLivePlugin, {
        decorations: (plugin) => plugin.decorations,
    });
}
