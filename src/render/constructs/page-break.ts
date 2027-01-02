/** Конструкция «разрыв страницы» (`///`): план и проход чтения рядом.
 *  Виджет Live Preview живёт в `livepreview.ts` (ему нужен CM6). */

import { applyPageBreaks } from "../blocks";
import type { LiveBlockPlan } from "../liveplan";
import { defineConstruct } from "./define";

defineConstruct({
  id: "page-break",
  order: 80,
  livePass: {
    setting: "enablePageBreak",
    collect(ctx) {
      const out: LiveBlockPlan[] = [];
      const lines = ctx.text.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (ctx.covered.has(i + 1) || ctx.codeMask[i]) continue;
        if (!/^\/\/\/$/.test(lines[i].trimEnd())) continue;
        out.push({ kind: "page-break", startLine: i, endLine: i });
      }
      return out;
    },
  },
  reading: { enabled: (s) => s.enablePageBreak, run: (c) => applyPageBreaks(c.el) },
});
