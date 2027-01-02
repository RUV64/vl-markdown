import assert from "node:assert/strict";
import test from "node:test";

import { parseFootnotes } from "../src/render/footnotes";
import { parseHeadings } from "../src/render/headings";
import { toIR } from "../src/render/ir";

/** Детерминированный ГПСЧ (LCG) — фаззинг без внешних зависимостей. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 0x100000000;
}

const ALPHABET = [
  "#", " ", "{", "}", "[", "]", "(", ")", ".", ":", "|", "-", "`", "^", "*",
  "\n", "а", "1", "_", "=", "«", "»", "\t", ">", "~",
];

test("fuzz: парсеры не падают и идемпотентны", () => {
  const rand = rng(20270102);
  for (let i = 0; i < 500; i++) {
    let text = "";
    const n = Math.floor(rand() * 60);
    for (let j = 0; j < n; j++) {
      text += ALPHABET[Math.floor(rand() * ALPHABET.length)];
    }
    assert.doesNotThrow(() => toIR(text));
    assert.doesNotThrow(() => parseHeadings(text));
    assert.doesNotThrow(() => parseFootnotes(text));
    assert.deepEqual(toIR(text), toIR(text), `не идемпотентно: ${JSON.stringify(text)}`);
  }
});
