/** Подстановки `{{ … }}` (frontmatter + defines + сниппеты). */

import { defineConstruct } from "./define";

defineConstruct({
  id: "substitutions",
  order: 180,
  phase: "inline",
  reading: { run: (c) => c.helpers.applySubstitutions(c) },
});
