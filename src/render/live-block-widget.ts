/**
 * Общий блочный виджет Live Preview: подпись-кнопка «перейти к исходнику»,
 * интерактивное содержимое и переход по якорям меток.
 *
 * Вынесен из `livepreview.ts` (разбиение монолита).
 */

import type { EditorView } from "@codemirror/view";
import { WidgetType } from "@codemirror/view";

import { createDiv, createEl } from "../util";

/* ────────────────────────── блочный виджет (общий) ────────────────────────── */

export interface BlockOptions {
  /** Позиция начала исходника — куда встаёт курсор по клику на подпись. */
  from: number;
  /** Подпись конструкции в правом верхнем углу. */
  label: string;
  /** Подпись + содержимое: при изменении виджет пересоздаётся. */
  signature: string;
  /** Блок «съедает» события: содержимое интерактивно, правка — по подписи. */
  interactive?: boolean;
  /** Подсветить блок предупреждением (напр. ложное условие `{if}`/`{only}`). */
  warn?: boolean;
  /** Наполняет контейнер; асинхронный вариант поддерживается. */
  fill: (content: HTMLElement, view: EditorView) => void | Promise<void>;
  /** Строка объявления метки по её имени — для перехода по ссылке в содержимом. */
  resolveLabelLine?: (label: string) => number | null;
  teardown?: () => void;
}

export class BlockWidget extends WidgetType {
  constructor(private opts: BlockOptions) {
    super();
  }

  eq(other: BlockWidget): boolean {
    return (
      other.opts.from === this.opts.from &&
      other.opts.label === this.opts.label &&
      other.opts.signature === this.opts.signature &&
      other.opts.warn === this.opts.warn
    );
  }

  toDOM(view: EditorView): HTMLElement {
    const doc = view.dom.ownerDocument;
    const wrapper = createDiv(doc);
    wrapper.className = "vl-block";
    if (this.opts.warn) wrapper.classList.add("vl-block-warn");

    const edit = createEl(doc, "button");
    edit.type = "button";
    edit.className = "vl-block-edit";
    edit.textContent = this.opts.label;
    edit.setAttribute("aria-label", `Перейти к исходнику: ${this.opts.label}`);
    edit.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      view.dispatch({ selection: { anchor: this.opts.from }, scrollIntoView: true });
      view.focus();
    });

    const content = createDiv(doc);
    content.className = "markdown-rendered vl-block-content";
    wrapper.append(edit, content);

    // Интерактивный блок (директива): клик по телу — правка исходника,
    // но ссылки и чекбоксы внутри работают как обычно.
    if (this.opts.interactive) {
      content.addEventListener("click", (ev) => {
        const target = ev.target as Element | null;
        // Ссылка-подпись внутри содержимого — переход к объявлению метки.
        const link = target?.closest?.("a[href^='#'], a.vl-xref") as HTMLAnchorElement | null;
        const href = link?.getAttribute("href") ?? "";
        const label = href.startsWith("#") ? href.slice(1) : "";
        if (label) {
          ev.preventDefault();
          ev.stopPropagation();
          this.jump(view, this.opts.resolveLabelLine?.(label) ?? null);
          return;
        }
        if (target?.closest?.("a, button, input, textarea, select, [contenteditable]")) return;
        // Выделяли текст внутри блока — не мешаем.
        const selection = content.ownerDocument.getSelection?.();
        if (selection && !selection.isCollapsed) return;
        ev.preventDefault();
        ev.stopPropagation();
        view.dispatch({ selection: { anchor: this.opts.from }, scrollIntoView: true });
        view.focus();
      });
    }

    try {
      const result = this.opts.fill(content, view);
      if (result && typeof result.then === "function") {
        void result
          .then(() => view.requestMeasure())
          .catch((e) => console.error("vl-markdown: блок не отрендерился", e));
      }
    } catch (e) {
      console.error("vl-markdown: блок не отрендерился", e);
    }
    return wrapper;
  }

  /** Переход к строке объявления метки (или в исходник блока, если её нет). */
  private jump(view: EditorView, line: number | null): void {
    const lines = view.state.doc.lines;
    const pos =
      line == null ? this.opts.from : view.state.doc.line(Math.min(Math.max(line, 0) + 1, lines)).from;
    view.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
    view.focus();
  }

  ignoreEvent(): boolean {
    return this.opts.interactive ?? false;
  }

  destroy(): void {
    this.opts.teardown?.();
  }
}

