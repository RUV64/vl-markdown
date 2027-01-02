/** Рендер markdown-фрагмента внутри директивы (Obsidian). */

import { MarkdownRenderer } from "obsidian";

import type { DirectiveContext } from "./types";

export function render(ctx: DirectiveContext, target: HTMLElement, markdown: string): Promise<void> {
  return MarkdownRenderer.render(ctx.app, markdown, target, ctx.sourcePath, ctx.component);
}
