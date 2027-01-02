/**
 * Диагностики разбора (общая модель с VaultLine).
 *
 * Коды и severity — из `spec/shared/issues.json` (кодоген в `spec-data.ts`).
 * IR может нести необязательное поле `issues`.
 */

import { ISSUE_CODES } from "./spec-data";

export type IssueSeverity = "error" | "warning" | "info";

export interface Diagnostic {
  code: string;
  severity: IssueSeverity;
  message: string;
  line?: number;
}

/** Создаёт диагностику с severity из общего словаря (fallback — warning). */
export function makeDiagnostic(code: string, message: string, line?: number): Diagnostic {
  const spec = ISSUE_CODES[code];
  const severity: IssueSeverity =
    spec?.severity === "error" || spec?.severity === "info" ? spec.severity : "warning";
  return { code, severity, message, line };
}

export { ISSUE_CODES };
