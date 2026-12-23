import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import { applyRoles, splitRoleTarget } from "../src/render/roles";

function doc(body: string): Document {
  return parseHTML(`<html><body>${body}</body></html>`).document as unknown as Document;
}

test("splitRoleTarget: label <target>", () => {
  assert.deepEqual(splitRoleTarget("rис <fig:a>"), { label: "rис", value: "fig:a" });
  assert.deepEqual(splitRoleTarget("fig:a"), { label: "fig:a", value: "fig:a" });
});

test("applyRoles: {role}`target` → handler", () => {
  const d = doc("<p>см. {cite}<code>smith2020</code>.</p>");
  const seen: string[] = [];
  applyRoles(d.body, {
    cite: (target, doc0) => {
      seen.push(target);
      return doc0.createElement("span");
    },
  });
  assert.deepEqual(seen, ["smith2020"]);
  assert.ok(d.querySelector("span"));
  assert.doesNotMatch(d.body.textContent ?? "", /\{cite\}/);
  assert.equal(d.querySelector("code"), null);
});

test("applyRoles: неизвестная роль не трогается", () => {
  const d = doc("<p>{unknown}<code>x</code></p>");
  applyRoles(d.body, {});
  assert.ok(d.querySelector("code"));
  assert.match(d.body.textContent ?? "", /\{unknown\}/);
});

test("applyRoles: role без следующего <code> не трогается", () => {
  const d = doc("<p>{cite} просто текст</p>");
  applyRoles(d.body, { cite: (_t, doc0) => doc0.createElement("span") });
  assert.match(d.body.textContent ?? "", /\{cite\}/);
});

test("applyRoles: расширенные роли распознаются ({sub}, {cite:p}, {prf:ref})", () => {
  for (const role of ["sub", "cite:p", "prf:ref"]) {
    const d = doc(`<p>{${role}}<code>x</code></p>`);
    const seen: string[] = [];
    applyRoles(d.body, {
      [role]: (t, doc0) => {
        seen.push(t);
        return doc0.createElement("span");
      },
    });
    assert.deepEqual(seen, ["x"], role);
    assert.doesNotMatch(d.body.textContent ?? "", /\{/, role);
    assert.ok(d.querySelector("span"), role);
    assert.equal(d.querySelector("code"), null, role);
  }
});
