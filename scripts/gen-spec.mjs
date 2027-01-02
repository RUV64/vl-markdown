#!/usr/bin/env node
/**
 * Кодоген данных конструкций: `spec/shared/constructs.json` → `src/render/spec-data.ts`.
 *
 * Единый источник имён/видов (этап «Level 1»). Запуск: `pnpm run gen:spec`.
 * Файл-результат коммитится; тест `tests/spec-data.test.ts` ловит рассинхрон.
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = JSON.parse(readFileSync(path.join(ROOT, "spec", "shared", "constructs.json"), "utf8"));
const issuesRaw = JSON.parse(readFileSync(path.join(ROOT, "spec", "shared", "issues.json"), "utf8"));
const aliasesRaw = JSON.parse(readFileSync(path.join(ROOT, "spec", "shared", "aliases.json"), "utf8"));
const aliases = { directives: aliasesRaw.directives, roles: aliasesRaw.roles };
const { $comment: _ic, ...issues } = issuesRaw;

const q = (v) => JSON.stringify(v);
const arr = (list) => `[${list.map(q).join(", ")}]`;
const record = (obj) =>
  `{ ${Object.entries(obj)
    .map(([k, v]) => `${q(k)}: ${q(v)}`)
    .join(", ")} }`;

const out = `/* AUTO-GENERATED from spec/shared/constructs.json — do not edit.
 * Regenerate: pnpm run gen:spec
 */

/** Имя-выноска → тип Obsidian-callout. */
export const ADMONITION_TYPES: Readonly<Record<string, string>> = ${record(src.admonitions)};

/** Все имена выносок. */
export const ADMONITION_NAMES: readonly string[] = ${arr(Object.keys(src.admonitions))};

/** Роли-ссылки. */
export const REF_ROLE_NAMES: readonly string[] = ${arr(src.roles.ref)};

/** Варианты {cite:*}. */
export const CITE_ROLE_NAMES: readonly string[] = ${arr(src.roles.cite)};

/** Роли, которым нужен внешний контекст. */
export const CONTEXT_ROLE_NAMES: readonly string[] = ${arr(src.roles.context)};

/** Роли-форматирование без контекста. */
export const SIMPLE_ROLE_NAMES: readonly string[] = ${arr(src.roles.simple)};

/** Виды кросс-ссылок. */
export const XREF_KINDS: readonly string[] = ${arr(Object.keys(src.xrefKinds))};

/** Подписи видов кросс-ссылок. */
export const XREF_LABELS: Readonly<Record<string, string>> = ${record(src.xrefKinds)};

/** Известные имена директив. */
export const DIRECTIVE_NAMES: readonly string[] = ${arr(src.directives)};

/** Допустимые стили нумерации. */
export const NUMLIST_STYLE_NAMES: readonly string[] = ${arr(src.numlistStyles)};

/** Допустимые ключи атрибутов заголовка (расширение синтаксиса {key="value"}). */
export const HEADING_ATTR_NAMES: readonly string[] = ${arr(Object.keys(src.headingAttrs))};

/** Фильтры подстановок, реализуемые обеими сторонами. */
export const SUBST_FILTERS_PURE: readonly string[] = ${arr(src.substFilters.pure)};

/** Фильтры подстановок, зависящие от данных проекта (только движок). */
export const SUBST_FILTERS_ENGINE: readonly string[] = ${arr(src.substFilters.engine)};

/** Директивы-заглушки (превью: «раскрывается при сборке VaultLine»). */
export const PLACEHOLDER_DIRECTIVES: readonly string[] = ${arr(src.placeholderDirectives)};

/** Кириллические алиасы директив → канонические имена. */
export const DIRECTIVE_ALIASES: Readonly<Record<string, string>> = ${JSON.stringify(aliases.directives, null, 2)};

/** Кириллические алиасы ролей → канонические имена. */
export const ROLE_ALIASES: Readonly<Record<string, string>> = ${JSON.stringify(aliases.roles, null, 2)};

/** Коды диагностик: код → {severity, description}. */
export const ISSUE_CODES: Readonly<Record<string, { severity: string; description: string }>> = ${JSON.stringify(issues, null, 2)};
`;

writeFileSync(path.join(ROOT, "src", "render", "spec-data.ts"), out, "utf8");
console.log("spec-data.ts: обновлён");
