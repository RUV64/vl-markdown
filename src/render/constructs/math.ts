/** ```math `` → формула. */

import { defineConstruct } from "./define";

defineConstruct({
  id: "math-fences",
  order: 100,
  reading: {
    enabled: (s) => s.enableMath,
    run: (c) => c.helpers.applyMathFences(c),
  },
});
