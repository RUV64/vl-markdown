/**
 * Кириллические алиасы конструкций (общие с VaultLine).
 *
 * Источник — `spec/shared/aliases.json` (кодоген в `spec-data.ts`).
 * Директивы сравниваются без учёта регистра; роли — как есть.
 */

import { DIRECTIVE_ALIASES, ROLE_ALIASES } from "./spec-data";

/** Каноническое имя директивы (алиас → канонический). */
export function resolveDirectiveName(name: string): string {
  const key = name.toLowerCase();
  return DIRECTIVE_ALIASES[key] ?? key;
}

/** Каноническое имя роли. */
export function resolveRoleName(role: string): string {
  return ROLE_ALIASES[role] ?? role;
}

/** Все алиасы ролей (для построения регэкспа распознавателя). */
export function aliasRoleNames(): string[] {
  return Object.keys(ROLE_ALIASES);
}

/** Все алиасы директив. */
export function aliasDirectiveNames(): string[] {
  return Object.keys(DIRECTIVE_ALIASES);
}
