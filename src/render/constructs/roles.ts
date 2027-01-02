/** Инлайн-роли `{ref}`…`` / `{term}`…`` / `{cite}`…`` и др. */

import { applyRoles } from "../roles";
import { defineConstruct } from "./define";

defineConstruct({
  id: "roles",
  order: 140,
  phase: "inline",
  reading: { run: (c) => applyRoles(c.el, c.roles) },
});
