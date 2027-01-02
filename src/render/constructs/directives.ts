/** Фенсы-директивы `{name}` (раскрытие через Obsidian `MarkdownRenderer`). */

import { defineConstruct } from "./define";

defineConstruct({
  id: "directives",
  order: 150,
  phase: "inline",
  reading: {
    enabled: (s) => s.enableDirectives,
    run: (c) => c.helpers.applyFencedDirectives(c),
  },
});
