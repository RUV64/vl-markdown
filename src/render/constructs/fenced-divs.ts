/** Fenced divs/сетки (`:::`) и multi-column callout (`> [!multi-column]`). */

import { applyMultiColumnCallouts } from "../blocks";
import { applyFencesToSection } from "../fences";
import { defineConstruct } from "./define";

defineConstruct({
  id: "fences",
  order: 40,
  reading: {
    enabled: (s) => s.enableFencedDivs || s.enableColumns,
    run: (c) => applyFencesToSection(c.el, c.info, c.md, c.getFenceBlocks),
  },
});

defineConstruct({
  id: "columns-callout",
  order: 50,
  reading: {
    enabled: (s) => s.enableColumns,
    run: (c) => applyMultiColumnCallouts(c.el),
  },
});
