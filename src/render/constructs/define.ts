/**
 * Фасад регистрации конструкции: одна декларация → все реестры.
 *
 * Чистый модуль: не импортирует Live Preview/CM6. Блочные рендереры
 * регистрируются через хук `setBlockRendererRegistrar()`, который ставит
 * `livepreview.ts` (так избегаем цикла liveplan ↔ livepreview).
 */

import type MarkdownIt from "markdown-it";

import type { MarkdownVLSettings } from "../../settings-spec";
import type { DirectiveHandler } from "../directive-registry";
import { registerDirective } from "../directive-registry";
import type { BlockRenderer } from "../livepreview";
import type { LiveBlockPlan } from "../liveplan";
import type { Phase } from "../order";
import { DEFAULT_READING_PASS_ORDER, registerReadingPass, type ReadingPass } from "../reading-pass-registry";
import type { ReadingContext } from "../reading-context";
import type { LiveBlockPass } from "../registry";
import { registerLiveBlockPass, registerMdPlugin } from "../registry";
import { registerRoleSpec, type RoleSpec } from "../role-registry";

export interface ConstructReadingSpec {
  run: ReadingPass<ReadingContext>["run"];
  enabled?: (s: MarkdownVLSettings) => boolean;
  /** По умолчанию — `DEFAULT_READING_PASS_ORDER[id]`. */
  order?: number;
  phase?: Phase;
  after?: readonly string[];
}

export interface ConstructSpec {
  id: string;
  order: number;
  phase?: Phase;
  after?: readonly string[];
  mdPlugin?: { id?: string; apply: (md: MarkdownIt) => void };
  livePass?: Omit<LiveBlockPass, "id" | "order" | "phase" | "after">;
  liveRender?: { kind: LiveBlockPlan["kind"]; render: BlockRenderer };
  reading?: ConstructReadingSpec;
  directives?: { names: string | readonly string[]; handler?: DirectiveHandler };
  roles?: RoleSpec;
}

type BlockRendererRegistrar = (kind: LiveBlockPlan["kind"], render: BlockRenderer) => void;

let blockRendererRegistrar: BlockRendererRegistrar | null = null;

/** Ставится `livepreview.ts` при загрузке (единая точка регистрации виджетов). */
export function setBlockRendererRegistrar(fn: BlockRendererRegistrar): void {
  blockRendererRegistrar = fn;
}

/** Регистрирует конструкцию во всех реестрах (идемпотентно — реестры на Map). */
export function defineConstruct(spec: ConstructSpec): void {
  if (spec.mdPlugin) {
    registerMdPlugin({
      id: spec.mdPlugin.id ?? spec.id,
      order: spec.order,
      phase: spec.phase,
      after: spec.after,
      apply: spec.mdPlugin.apply,
    });
  }
  if (spec.livePass) {
    registerLiveBlockPass({
      ...spec.livePass,
      id: spec.id,
      order: spec.order,
      phase: spec.phase ?? "block",
      after: spec.after,
    });
  }
  if (spec.liveRender && blockRendererRegistrar) {
    blockRendererRegistrar(spec.liveRender.kind, spec.liveRender.render);
  }
  if (spec.reading) {
    registerReadingPass<ReadingContext>({
      id: spec.id,
      order: spec.reading.order ?? DEFAULT_READING_PASS_ORDER[spec.id] ?? spec.order,
      phase: spec.reading.phase ?? spec.phase ?? "block",
      after: spec.reading.after ?? spec.after,
      enabled: spec.reading.enabled,
      run: spec.reading.run,
    });
  }
  if (spec.directives?.handler) {
    registerDirective(spec.directives.names, spec.directives.handler);
  }
  if (spec.roles) {
    registerRoleSpec(spec.roles);
  }
}
