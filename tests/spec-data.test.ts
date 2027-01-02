import assert from "node:assert/strict";
import test from "node:test";

import constructs from "../spec/shared/constructs.json";
import issuesRaw from "../spec/shared/issues.json";
import {
  ADMONITION_NAMES,
  ADMONITION_TYPES,
  CITE_ROLE_NAMES,
  CONTEXT_ROLE_NAMES,
  DIRECTIVE_NAMES,
  HEADING_ATTR_NAMES,
  ISSUE_CODES,
  NUMLIST_STYLE_NAMES,
  PLACEHOLDER_DIRECTIVES,
  REF_ROLE_NAMES,
  SIMPLE_ROLE_NAMES,
  SUBST_FILTERS_ENGINE,
  SUBST_FILTERS_PURE,
  XREF_KINDS,
  XREF_LABELS,
} from "../src/render/spec-data";

/**
 * Кодоген данных (Level 1): `spec-data.ts` должен совпадать со спекой.
 * Ловит ручную правку сгенерированного файла или рассинхрон JSON.
 */

test("spec-data: admonitions", () => {
  assert.deepEqual({ ...ADMONITION_TYPES }, constructs.admonitions);
  assert.deepEqual([...ADMONITION_NAMES], Object.keys(constructs.admonitions));
});

test("spec-data: roles", () => {
  assert.deepEqual([...REF_ROLE_NAMES], constructs.roles.ref);
  assert.deepEqual([...CITE_ROLE_NAMES], constructs.roles.cite);
  assert.deepEqual([...CONTEXT_ROLE_NAMES], constructs.roles.context);
  assert.deepEqual([...SIMPLE_ROLE_NAMES], constructs.roles.simple);
});

test("spec-data: issue codes", () => {
  const { $comment: _c, ...issues } = issuesRaw as Record<string, unknown>;
  assert.deepEqual({ ...ISSUE_CODES }, issues);
});

test("spec-data: xref/directives/numlist", () => {
  assert.deepEqual([...XREF_KINDS], Object.keys(constructs.xrefKinds));
  assert.deepEqual({ ...XREF_LABELS }, constructs.xrefKinds);
  assert.deepEqual([...DIRECTIVE_NAMES], constructs.directives);
  assert.deepEqual([...NUMLIST_STYLE_NAMES], constructs.numlistStyles);
});

test("spec-data: heading attrs / subst filters", () => {
  assert.deepEqual([...HEADING_ATTR_NAMES], Object.keys(constructs.headingAttrs));
  assert.deepEqual([...SUBST_FILTERS_PURE], constructs.substFilters.pure);
  assert.deepEqual([...SUBST_FILTERS_ENGINE], constructs.substFilters.engine);
});

test("spec-data: placeholders / filters consumed", () => {
  assert.deepEqual([...PLACEHOLDER_DIRECTIVES], constructs.placeholderDirectives);
  // Каждая заглушка — известная директива (иначе опечатка в спеке).
  for (const n of PLACEHOLDER_DIRECTIVES) assert.ok(constructs.directives.includes(n), n);
  // Реализованные в плагине фильтры входят в объявленные «pure» (спека не занижена).
  for (const f of ["text", "escape"]) assert.ok(SUBST_FILTERS_PURE.includes(f), f);
});
