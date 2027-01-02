/** Таблицы: MMD-таблицы и grid-таблицы Pandoc (проходы чтения). */

import { logStep } from "../../debug";
import { defineConstruct } from "./define";

defineConstruct({
  id: "mmd-tables",
  order: 200,
  reading: {
    enabled: (s) => s.enableTables,
    run: (c) => {
      const before = c.el.querySelectorAll("table").length;
      c.helpers.applyMmdTables(c);
      const after = c.el.querySelectorAll("table.vl-mmd-table").length;
      if (after) logStep("mmd-tables", `таблиц в секции ${before}, перерисовано как MMD ${after}`);
    },
  },
});

defineConstruct({
  id: "grid-tables",
  order: 210,
  reading: {
    enabled: (s) => s.enableTables,
    run: (c) => c.helpers.applyGridTables(c),
  },
});
