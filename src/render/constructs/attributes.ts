/** Атрибуты `{#id}`/`{.class}`/`key="…"`/`{-}` и блочные ссылки. */

import { applyInlineAttributes } from "../attributes";
import { defineConstruct } from "./define";

defineConstruct({
  id: "attributes",
  order: 120,
  phase: "inline",
  reading: { run: (c) => applyInlineAttributes(c.el) },
});
