/** Редакционные примечания (`span.vl-review`). */

import { defineConstruct } from "./define";

defineConstruct({
  id: "review-notes",
  order: 130,
  phase: "inline",
  reading: { run: (c) => c.helpers.applyReviewNotes(c) },
});
