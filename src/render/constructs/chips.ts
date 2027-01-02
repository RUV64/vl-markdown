/** Чипы build-time (`{{ … }}`-неразрешённые и т. п.). */

import { logStep } from "../../debug";
import { applyChips } from "../chips";
import { defineConstruct } from "./define";

defineConstruct({
  id: "chips",
  order: 190,
  phase: "inline",
  reading: {
    enabled: (s) => s.enableChips,
    run: (c) => {
      applyChips(c.el);
      const n = c.el.querySelectorAll(".vl-chip").length;
      if (n) logStep("chips", `чипов в секции: ${n}`);
    },
  },
});
