/** `restore-code`: возврат текста блоков кода, из которых Obsidian вырезал `%%`. */

import { logStep } from "../../debug";
import { defineConstruct } from "./define";

defineConstruct({
  id: "restore-code",
  order: 10,
  phase: "normalize",
  reading: {
    run: (c) => {
      if (!c.info) return;
      const restored = c.helpers.restoreCode(c);
      if (restored) logStep("restore-code", `восстановлено блоков кода: ${restored}`);
    },
  },
});
