/**
 * Единый markdown-it-конвейер плагина. Используется для инлайн-рендера
 * содержимого ячеек MMD-таблиц (ссылки, `**жирный**`, код). Позже сюда
 * добавятся VL-плагины (колонки, `{index}`, кросс-ссылки).
 */

import MarkdownIt from "markdown-it";
import { colonFencePlugin, mystBlockPlugin } from "markdown-it-myst-extras";

export function createVLMarkdown(): MarkdownIt {
  const md = new MarkdownIt("commonmark", { html: true, linkify: true });
  md.enable("table");
  md.enable("strikethrough");
  md.enable("smartquotes");
  md.enable("replacements");
  // MyST: `(label)=`-метки (`myst-target`), `%`-комментарии, `+++`; фенсы `:::`.
  md.use(mystBlockPlugin).use(colonFencePlugin);
  return md;
}

/** Инлайн-рендер markdown (без обёртки в `<p>`). */
export function renderInline(md: MarkdownIt, text: string): string {
  return md.renderInline(text);
}

/** Блочный рендер markdown-фрагмента (для виджетов/ячеек колонок). */
export function renderFragment(md: MarkdownIt, text: string): string {
  return md.render(text);
}
