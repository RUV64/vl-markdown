import assert from "node:assert/strict";
import test from "node:test";

import { planLiveBlocks } from "../src/render/liveplan";
import { registerLiveBlockPass } from "../src/render/registry";

const ALL = {
  enableColumns: true,
  enableMath: true,
  enableFencedDivs: true,
  enablePageBreak: true,
  enableDirectives: true,
  enableTables: true,
  enableDefLists: true,
  enableNumlist: true,
};

/** Инверсия: проходы читают единый `parseModel`, а не парсят текст сами. */
test("liveplan: проходы получают общий model", () => {
  let hasModel = false;
  registerLiveBlockPass({
    id: "__model_probe__",
    order: 100000,
    collect(ctx) {
      hasModel = Boolean(ctx.model && ctx.model.ir && Array.isArray(ctx.model.fences));
      return [];
    },
  });
  const plans = planLiveBlocks(":::{.note}\nтекст\n:::\n", ALL);
  assert.ok(hasModel, "ctx.model должен быть доступен проходу");
  assert.ok(plans.some((p) => p.kind === "fenced-div"));
});
