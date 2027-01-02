/** Маркеры формата/ориентации секций и `fill_page` (проход чтения). */

import { logStep } from "../../debug";
import { applyPageFormatMarkers } from "../page-format";
import { defineConstruct } from "./define";

defineConstruct({
  id: "page-format",
  order: 45,
  reading: {
    run: (c) => {
      const n = applyPageFormatMarkers(c.el);
      if (n) logStep("page-format", `секций формата: ${n}`);
    },
  },
});
