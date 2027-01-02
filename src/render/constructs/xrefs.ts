/** Кросс-ссылки `[#kind:label]` и внутренние якоря. */

import { logStep } from "../../debug";
import { applyXrefs, unwrapBracketTags } from "../xref";
import { defineConstruct } from "./define";

defineConstruct({
  id: "xrefs",
  order: 160,
  phase: "inline",
  reading: {
    enabled: (s) => s.enableXrefs,
    run: (c) => {
      const { el, labels } = c;
      const before = el.querySelectorAll("a.vl-xref").length;
      // Obsidian видит в `[#fig:logo]` тег и рвёт текст узлами — склеиваем обратно.
      const unwrapped = unwrapBracketTags(el);
      applyXrefs(el, labels);
      const after = el.querySelectorAll("a.vl-xref").length;
      const raw = /\[#[^\]\s]+\]/.test(el.textContent ?? "");
      if (after !== before || unwrapped || raw) {
        logStep("xrefs", `склеено тегов ${unwrapped}, ссылок ${before} → ${after}${raw ? ", остались сырые [#…]" : ""}`);
      }
    },
  },
});

defineConstruct({
  id: "anchors",
  order: 170,
  phase: "inline",
  reading: {
    enabled: (s) => s.enableXrefs,
    run: (c) => c.helpers.fixInternalAnchors(c),
  },
});
