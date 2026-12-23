import assert from "node:assert/strict";
import test from "node:test";

import { simpleRoleHtml, SIMPLE_ROLE_NAMES } from "../src/render/inline-roles";

test("simpleRoleHtml: теги-форматирование", () => {
  assert.equal(simpleRoleHtml("sub", "2"), '<sub class="vl-sub">2</sub>');
  assert.equal(simpleRoleHtml("subscript", "2"), '<sub class="vl-sub">2</sub>');
  assert.equal(simpleRoleHtml("sup", "2"), '<sup class="vl-sup">2</sup>');
  assert.equal(simpleRoleHtml("superscript", "2"), '<sup class="vl-sup">2</sup>');
  assert.equal(simpleRoleHtml("u", "x"), '<u class="vl-u">x</u>');
  assert.equal(simpleRoleHtml("underline", "x"), '<u class="vl-u">x</u>');
  assert.equal(simpleRoleHtml("kbd", "Ctrl"), '<kbd class="vl-kbd">Ctrl</kbd>');
  assert.equal(simpleRoleHtml("keyboard", "Ctrl"), '<kbd class="vl-kbd">Ctrl</kbd>');
  assert.equal(simpleRoleHtml("del", "x"), '<del class="vl-del">x</del>');
  assert.equal(simpleRoleHtml("delete", "x"), '<del class="vl-del">x</del>');
  assert.equal(simpleRoleHtml("strike", "x"), '<del class="vl-del">x</del>');
  assert.equal(simpleRoleHtml("sc", "abc"), '<span class="vl-smallcaps">abc</span>');
  assert.equal(simpleRoleHtml("si", "3 m/s"), '<span class="vl-si">3 m/s</span>');
  assert.equal(simpleRoleHtml("chem", "H2O"), '<span class="vl-chem">H2O</span>');
});

test("simpleRoleHtml: abbr с расшифровкой и без", () => {
  assert.equal(
    simpleRoleHtml("abbr", "HTML (HyperText Markup Language)"),
    '<abbr class="vl-abbr" title="HyperText Markup Language">HTML</abbr>'
  );
  assert.equal(simpleRoleHtml("abbreviation", "HTML"), '<abbr class="vl-abbr">HTML</abbr>');
});

test("simpleRoleHtml: download и button", () => {
  assert.equal(
    simpleRoleHtml("download", "файл <files/doc.pdf>"),
    '<a class="vl-download" href="files/doc.pdf" download>файл</a>'
  );
  assert.equal(
    simpleRoleHtml("button", "Открыть (https://example.com)"),
    '<a class="vl-button" href="https://example.com">Открыть</a>'
  );
  assert.equal(
    simpleRoleHtml("button", "Просто текст"),
    '<span class="vl-button">Просто текст</span>'
  );
});

test("simpleRoleHtml: экранирование спецсимволов", () => {
  assert.equal(
    simpleRoleHtml("kbd", "a <b> & c"),
    '<kbd class="vl-kbd">a &lt;b&gt; &amp; c</kbd>'
  );
});

test("simpleRoleHtml: роли ссылок возвращают null (обрабатываются выше)", () => {
  for (const name of ["ref", "numref", "cite", "term", "doc", "index", "math"]) {
    assert.equal(simpleRoleHtml(name, "x"), null);
  }
});

test("simpleRoleHtml: все SIMPLE_ROLE_NAMES обрабатываются", () => {
  for (const name of SIMPLE_ROLE_NAMES) {
    assert.notEqual(simpleRoleHtml(name, "x"), null, name);
  }
});
