import assert from "node:assert/strict";
import test from "node:test";

import { parseHTML } from "linkedom";

import {
  buildBibliography,
  citationLabel,
  collectCitedKeys,
  parseBib,
  type CiteState,
} from "../src/render/citations";

const BIB = `@article{smith2020,
  author = {Smith, John and Doe, Jane},
  title = {A Study},
  journal = {Journal of Stuff},
  year = {2020},
}
@book{ivanov2019,
  author = {Иванов, Иван},
  title = {Основы},
  publisher = {Наука},
  year = {2019},
}`;

function doc(): Document {
  return parseHTML("<html><body></body></html>").document as unknown as Document;
}

test("parseBib: ключи и поля", () => {
  const e = parseBib(BIB);
  assert.equal(e.size, 2);
  assert.equal(e.get("smith2020")!.author, "Smith, John and Doe, Jane");
  assert.equal(e.get("smith2020")!._type, "article");
  assert.equal(e.get("ivanov2019")!.publisher, "Наука");
});

test("collectCitedKeys: порядок первого упоминания", () => {
  const keys = collectCitedKeys("См. {cite}`smith2020` и {cite}`ivanov2019` и {cite}`smith2020`.");
  assert.deepEqual(keys, ["smith2020", "ivanov2019"]);
});

test("citationLabel: numeric и author-date", () => {
  const entries = parseBib(BIB);
  const numeric: CiteState = { style: "numeric", entries, order: new Map([["smith2020", 1]]) };
  assert.equal(citationLabel("smith2020", numeric), "[1]");
  const ad: CiteState = { style: "author-date", entries, order: new Map() };
  assert.equal(citationLabel("smith2020", ad), "(Smith, 2020)");
  assert.equal(citationLabel("ivanov2019", ad), "(Иванов, 2019)");
});

test("buildBibliography: numeric по порядку цитирования", () => {
  const entries = parseBib(BIB);
  const state: CiteState = {
    style: "numeric",
    entries,
    order: new Map([
      ["ivanov2019", 1],
      ["smith2020", 2],
    ]),
  };
  const list = buildBibliography(state, ["ivanov2019", "smith2020"], doc())!;
  assert.equal(list.tagName, "OL");
  const items = Array.from(list.querySelectorAll("li")).map((li) => li.id);
  assert.deepEqual(items, ["bib-ivanov2019", "bib-smith2020"]);
});

test("buildBibliography: автор-год — UL с обеими записями", () => {
  const entries = parseBib(BIB);
  const state: CiteState = { style: "author-date", entries, order: new Map() };
  const list = buildBibliography(state, ["smith2020", "ivanov2019"], doc())!;
  assert.equal(list.tagName, "UL");
  const items = Array.from(list.querySelectorAll("li"))
    .map((li) => li.id)
    .sort();
  assert.deepEqual(items, ["bib-ivanov2019", "bib-smith2020"]);
});
