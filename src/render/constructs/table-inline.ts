/** Повторный прогон VL-разметки по собранным таблицам (`table-inline`). */

import { applyChips } from "../chips";
import { applyRoles } from "../roles";
import { applyXrefs, unwrapBracketTags } from "../xref";
import { defineConstruct } from "./define";

defineConstruct({
  id: "table-inline",
  order: 220,
  phase: "post",
  after: ["mmd-tables", "grid-tables"],
  reading: {
    enabled: (s) => s.enableTables,
    run: async (c) => {
      const { el, settings: s, labels } = c;
      applyRoles(el, c.roles);
      if (s.enableXrefs) {
        unwrapBracketTags(el);
        applyXrefs(el, labels);
      }
      await c.helpers.applySubstitutions(c);
      if (s.enableChips) applyChips(el);
      if (s.enableXrefs) c.helpers.fixInternalAnchors(c);
    },
  },
});
