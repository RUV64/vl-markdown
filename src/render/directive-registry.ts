export type DirectiveHandler<Ctx = unknown, Req = unknown> = (
	ctx: Ctx,
	req: Req,
	target: HTMLElement
) => Promise<void> | void;

import { resolveDirectiveName } from "./aliases";

const handlers = new Map<string, DirectiveHandler<unknown, unknown>>();

/** Регистрирует обработчик директивы (самозаявление конструкции). */
export function registerDirective<Ctx = unknown, Req = unknown>(
	names: string | readonly string[],
	handler: DirectiveHandler<Ctx, Req>
): void {
	const list = typeof names === "string" ? [names] : names;
	for (const name of list) handlers.set(String(name).toLowerCase(), handler);
}

export function getDirectiveHandler<Ctx = unknown, Req = unknown>(
	name: string
): DirectiveHandler<Ctx, Req> | undefined {
	return handlers.get(resolveDirectiveName(name));
}

export function listRegisteredDirectives(): string[] {
	return [...new Set(handlers.keys())].sort();
}

/** Для тестов/перезагрузки. */
export function resetDirectiveRegistry(): void {
	handlers.clear();
}
