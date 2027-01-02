/** Конструкция «сноски»: инлайн `^[…]` → `<sup>` + список в конце секции. */

import { logStep } from "../../debug";
import { applyFootnotes } from "../footnotes-dom";
import { defineConstruct } from "./define";

defineConstruct({
  id: "footnotes",
  order: 145,
  phase: "inline",
  reading: {
    run: (c) => {
      const n = applyFootnotes(c.el);
      if (n) logStep("footnotes", `сносок: ${n}`);
    },
  },
});
