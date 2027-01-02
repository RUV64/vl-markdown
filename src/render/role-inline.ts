import { escapeHtml } from "../util";
import { simpleRoleHtml } from "./inline-roles";
import { CITE_ROLE_NAMES, REF_ROLE_NAMES } from "./roles";
import { resolveRoleName } from "./aliases";
import { indexSlug } from "./index-term";
import { resolveLabelKind, xrefText, type LabelMap } from "./xref";

/**
 * Общий HTML-рендер инлайн-роли для Live Preview.
 * Логика разрешения меток/цитат/простых ролей единая с reading (role-handlers).
 */
export function roleInlineHtml(
  role: string,
  target: string,
  labels: LabelMap,
  renderMathHtml?: (tex: string) => string,
): { html: string; line: number | null } {
  role = resolveRoleName(role);
  const simple = simpleRoleHtml(role, target);
  if (simple !== null) return { html: simple, line: null };

  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  const display = (m ? m[1].trim() || m[2].trim() : target).trim();
  const value = (m ? m[2].trim() : target).trim();

  if (REF_ROLE_NAMES.includes(role)) {
    const kind =
      role === "eq" ? "eq" : role.startsWith("prf") || role.startsWith("proof") ? "prf" : undefined;
    const info = resolveLabelKind(labels, value, kind);
    const text = info ? xrefText(info.kind, info.num) : display;
    return {
      html: `<a class="vl-xref${info ? "" : " vl-xref-missing"}">${escapeHtml(text)}</a>`,
      line: info?.line ?? null,
    };
  }
  if (CITE_ROLE_NAMES.includes(role)) {
    return { html: `<cite class="vl-cite" data-cite-key="${escapeHtml(value)}">${escapeHtml(display)}</cite>`, line: null };
  }

  switch (role) {
    case "term":
      return { html: `<span class="vl-term" data-term="${escapeHtml(value)}">${escapeHtml(display)}</span>`, line: null };
    case "doc":
      return { html: `<span class="vl-doc" data-doc="${escapeHtml(value)}">${escapeHtml(display)}</span>`, line: null };
    case "index":
      return {
        html: `<span class="vl-index-mark" id="vlidx-${escapeHtml(indexSlug(value))}" data-term="${escapeHtml(value)}">${escapeHtml(display)}</span>`,
        line: null,
      };
    case "math":
      if (renderMathHtml) {
        try { return { html: renderMathHtml(value), line: null }; } catch { /* fallthrough */ }
      }
      return { html: `<code class="vl-math-role">${escapeHtml(value)}</code>`, line: null };
    default:
      return { html: escapeHtml(display), line: null };
  }
}
