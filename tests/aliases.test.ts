import assert from "node:assert/strict";
import test from "node:test";
import { parseHTML } from "linkedom";

import { resolveDirectiveName, resolveRoleName } from "../src/render/aliases";
import { parseDirectiveFences } from "../src/render/myst";
import { buildRoleHandlers } from "../src/render/role-handlers";
import { applyRoles } from "../src/render/roles";
import { roleMatches } from "../src/render/live-inline";
import type { LabelMap } from "../src/render/xref";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("aliases: resolve directive/role", () => {
  assert.equal(resolveDirectiveName("рисунок"), "figure");
  assert.equal(resolveDirectiveName("Примечание"), "note");
  assert.equal(resolveDirectiveName("figure"), "figure");
  assert.equal(resolveRoleName("ссылка"), "ref");
  assert.equal(resolveRoleName("cite"), "cite");
});

test("aliases: parseDirectiveFences resolves Cyrillic names", () => {
  const fences = parseDirectiveFences("```{рисунок} a.png\n```\n");
  assert.equal(fences[0]?.name, "figure");
});

test("aliases: role renders through shared handlers", () => {
  const d = doc("<p>см. {ссылка}<code>fig:logo</code>.</p>");
  const labels: LabelMap = new Map([["fig:logo", { kind: "fig", num: 1 }]]);
  const roles = buildRoleHandlers({ labels, citeState: null, enableIndex: true });
  applyRoles(d.body, roles);
  const a = d.querySelector("a.vl-xref");
  assert.ok(a);
  assert.equal(a!.textContent, "рис. 1");
});

test("aliases: Live Edit recognizes Cyrillic role", () => {
  assert.equal(roleMatches("см. {ссылка}`fig:logo`").length, 1);
});
