import { type CiteState, citationNode } from "./citations";
import { docNode, termNode } from "./refs";
import { indexTermNode } from "./index-term";
import { makeEl, htmlFragment } from "../util";
import { simpleRoleHtml, SIMPLE_ROLE_NAMES } from "./inline-roles";
import { CITE_ROLE_NAMES, REF_ROLE_NAMES, type RoleRenderer } from "./roles";
import { ROLE_ALIASES } from "./spec-data";
import { resolveLabelKind, xrefText, type LabelMap } from "./xref";

function xrefRoleNode(target: string, labels: LabelMap, doc: Document, kind?: string): Node {
  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  const value = m ? m[2].trim() : target;
  const info = resolveLabelKind(labels, value, kind);
  const text = info ? xrefText(info.kind, info.num) : value;
  const cls = info ? "vl-xref" : "vl-xref vl-xref-missing";
  return makeEl(doc, "a", { class: cls, href: `#${value}` }, text);
}

export interface RoleContext {
  labels: LabelMap;
  citeState: CiteState | null;
  enableIndex: boolean;
  /** renderMath function (injected to avoid obsidian dep in this module? but reading passes it) */
  renderMath?: (tex: string, display: boolean) => HTMLElement;
}

/** Общая фабрика обработчиков ролей (используется reading/LP). */
export function buildRoleHandlers(ctx: RoleContext): Record<string, RoleRenderer> {
  const { labels, citeState: cs, enableIndex, renderMath } = ctx;
  const citeHandler: RoleRenderer = cs
    ? (t, d) => {
        const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(t);
        const key = (m ? m[2].trim() : t).split(",")[0].trim();
        return citationNode(key, cs, d);
      }
    : (t, d) => {
        const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(t);
        const display = (m ? m[1].trim() || m[2].trim() : t).trim();
        const value = (m ? m[2].trim() : t).trim();
        return makeEl(d, "cite", { class: "vl-cite", "data-cite-key": value }, display);
      };

  const roles: Record<string, RoleRenderer> = {};
  for (const name of REF_ROLE_NAMES) {
    const kind = name === "eq" ? "eq" : name.startsWith("prf") || name.startsWith("proof") ? "prf" : undefined;
    roles[name] = (t, d) => xrefRoleNode(t, labels, d, kind);
  }
  roles.term = (t, d) => termNode(t, d);
  roles.doc = (t, d) => docNode(t, d);
  if (enableIndex) roles.index = (t, d) => indexTermNode(t, d);
  for (const name of CITE_ROLE_NAMES) roles[name] = citeHandler;
  for (const name of SIMPLE_ROLE_NAMES) {
    roles[name] = (t, d) => htmlFragment(d, simpleRoleHtml(name, t) ?? "");
  }
  // Кириллические алиасы → тот же обработчик, что у канонической роли.
  for (const [alias, canonical] of Object.entries(ROLE_ALIASES)) {
    const h = roles[canonical];
    if (h) roles[alias] = h;
  }
  roles.math = (t, d) => {
    try {
      if (renderMath) return renderMath(t.trim(), false);
    } catch { /* fallthrough */ }
    return makeEl(d, "code", { class: "vl-math-role" }, t.trim());
  };
  return roles;
}
