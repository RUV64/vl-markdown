/**
 * Диспетчер MyST-директив (reading view / live preview).
 *
 * Тонкий слой: `renderDirective()` маршрутизирует запрос в реестр
 * (`directive-registry`). Встроенные обработчики — в `directives/builtins.ts`
 * (рендер-хелперы — `directives/render-helpers.ts`).
 *
 * Директива ```` ```{name} ARG ```` превращается в канонический вид:
 * выноска → callout (`> [!type]`), `{figure}` → `<figure>`, `{glossary}` →
 * `<dl>`, `{table}`/`{list-table}`/`{code-block}` → markdown, `{only}`/`{if}` →
 * условный блок, `{index}` → список терминов, `{bibliography}` → список
 * литературы, `{review-comment}` — врезка. Директивы-источники → плейсхолдер.
 */

import { getDirectiveHandler, listRegisteredDirectives, registerDirective } from "./directive-registry";
import { render } from "./directives/render";
import { sourceBlock } from "./directives/render-helpers";
import type { DirectiveContext, DirectiveRequest } from "./directives/types";
import { resolveConditional } from "./myst";

export type { DirectiveHandler } from "./directive-registry";
export { getDirectiveHandler, listRegisteredDirectives, registerDirective };
export type { DirectiveContext, DirectiveRequest, FileReader } from "./directives/types";

// Встроенные директивы (самозаявление).
import "./directives/builtins";

/** Рендерит директиву в `target`. Неизвестные/без данных → плейсхолдер. */
export async function renderDirective(
  ctx: DirectiveContext,
  req: DirectiveRequest,
  target: HTMLElement
): Promise<void> {
  const doc = target.ownerDocument;
  const { name, arg, options, body } = req;

  if (name === "math") {
    await render(ctx, target, `$$\n${body.trim()}\n$$`);
    return;
  }

  // Условные блоки — особый случай: скрывают тело в reading при ложном условии.
  if (name === "only" || name === "if") {
    if (!resolveConditional(name, arg, options, ctx.env) && ctx.mode === "reading") return;
    if (body.trim()) await render(ctx, target, body);
    return;
  }

  const handler = getDirectiveHandler<DirectiveContext, DirectiveRequest>(name);
  if (handler) {
    await handler(ctx, req, target);
    return;
  }

  target.appendChild(sourceBlock(doc, name, arg));
}
