/** Трансклюзия блоков `![[Заметка#^id]]`, которую Obsidian не разрешил. */

import { logStep } from "../../debug";
import { defineConstruct } from "./define";

defineConstruct({
  id: "block-embeds",
  order: 110,
  reading: {
    run: async (c) => {
      const n = await c.helpers.applyBlockEmbeds(c);
      if (n) logStep("block-embeds", `раскрыто вложений: ${n}`);
    },
  },
});
