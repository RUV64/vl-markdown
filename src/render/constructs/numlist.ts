/** Иерархический список `:::{numlist}` (`;`). */

import { logStep } from "../../debug";
import { applyNumlistToSection } from "../numlist-dom";
import { defineConstruct } from "./define";

defineConstruct({
  id: "numlist",
  order: 30,
  reading: {
    enabled: (s) => s.enableNumlist,
    run: (c) => {
      const n = applyNumlistToSection(c.el, c.info, c.numlistParse, c.md);
      if (n) logStep("numlist", `обработано строк: ${n}`);
    },
  },
});
