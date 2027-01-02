/** Списки определений: `<dl>` из DOM, при неудаче — по исходнику (из модели). */

import { logStep } from "../../debug";
import { queryAll } from "../../util";
import { applyDefinitionLists, buildDefListFromSource, plainInline } from "../deflist";
import { renderInline } from "../pipeline";
import { defineConstruct } from "./define";

defineConstruct({
  id: "def-lists",
  order: 60,
  reading: {
    enabled: (s) => s.enableDefLists,
    run: (c) => {
      const { el, info, md, helpers } = c;
      applyDefinitionLists(el);
      // Не распознали по DOM? Строим по исходнику секции (из единой модели).
      if (!el.querySelector("dl.vl-deflist") && info) {
        const blocks = c.model.defLists.filter(
          (d) => d.startLine >= info.lineStart && d.endLine <= info.lineEnd
        );
        for (const block of blocks) {
          const term = helpers.norm(plainInline(block.term));
          const target = queryAll<HTMLElement>(el, "p").find(
            (p) => !p.closest("dl") && helpers.norm(p.textContent ?? "").includes(term)
          );
          if (!target) continue;
          const dl = buildDefListFromSource(target.ownerDocument, block, (t) => renderInline(md, t));
          if (target.parentNode) target.replaceWith(dl);
          else target.replaceChildren(...Array.from(dl.children));
          logStep("def-lists", `по исходнику: «${helpers.clip(block.term, 40)}» → <dl> (${block.defs.length} опр.)`);
        }
      }
      const made = el.querySelectorAll("dl.vl-deflist").length;
      if (!made) return;
      window.setTimeout(() => {
        const left = el.querySelectorAll("dl.vl-deflist").length;
        if (left !== made) {
          logStep("def-lists", `! результат перезаписан: было ${made}, осталось ${left}, текст: ${helpers.clip(el.textContent ?? "")}`);
        }
      }, 50);
    },
  },
});
