import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { toIR } from "../src/render/ir";
import constructs from "../spec/shared/constructs.json";

/**
 * Конформанс VL IR (этап 1): фиксирует структуру документа на фикстурах.
 *
 * `UPDATE_IR=1 pnpm test` — перезаписать эталоны (осознанное изменение
 * семантики). Обычный прогон ловит случайный дрейф парсера.
 */

const DIR = path.join(process.cwd(), "spec", "fixtures");
const UPDATE = process.env.UPDATE_IR === "1";

const knownDirectives = new Set<string>([
  ...constructs.directives,
  ...Object.keys(constructs.admonitions),
]);
const knownKinds = new Set<string>(Object.keys(constructs.xrefKinds));
const knownStyles = new Set<string>(constructs.numlistStyles);

const fixtures = readdirSync(DIR)
  .filter((f) => f.endsWith(".md"))
  .sort();

for (const file of fixtures) {
  test(`conformance: ${file}`, () => {
    const src = readFileSync(path.join(DIR, file), "utf8");
    const ir = toIR(src);

    // Имена конструкций сверяем с общим словарём (этап 0): опечатка/дрейф имени
    // не должны проходить незаметно.
    for (const d of ir.directives) {
      assert.ok(knownDirectives.has(d.name), `неизвестная директива «${d.name}» (${file})`);
    }
    for (const l of ir.labels) {
      assert.ok(knownKinds.has(l.kind), `неизвестный вид метки «${l.kind}» (${file})`);
    }
    for (const d of ir.numlist.directives) {
      for (const s of d.scheme?.styles ?? []) {
        assert.ok(knownStyles.has(s), `неизвестный стиль numlist «${s}» (${file})`);
      }
    }

    const expectedPath = path.join(DIR, file.replace(/\.md$/, ".expected.json"));
    if (UPDATE) {
      writeFileSync(expectedPath, JSON.stringify(ir, null, 2) + "\n", "utf8");
      return;
    }
    assert.ok(existsSync(expectedPath), `нет эталона ${expectedPath}; запустите UPDATE_IR=1 pnpm test`);
    const expected = JSON.parse(readFileSync(expectedPath, "utf8")) as unknown;
    assert.deepEqual(ir, expected, `дрейф IR для ${file}`);
  });
}
