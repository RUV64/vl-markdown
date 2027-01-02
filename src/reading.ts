import type { MarkdownPostProcessor, MarkdownPostProcessorContext } from "obsidian";
import { renderMath } from "obsidian";

import type MarkdownVL from "./main";
import type { CiteState } from "./render/citations";
import { buildEnv } from "./render/env";
import { parseModelCached } from "./render/ir";
import { buildNoteIndex } from "./render/note-index";
import { createVLMarkdown, renderInline } from "./render/pipeline";
import { buildRoleHandlers } from "./render/role-handlers";
import { setReadingPassOrder } from "./render/reading-order";
import { clip, hasOwnMarkup, readingHelpers, sourceExpectsWork } from "./render/reading/helpers";
import type { ReadingContext } from "./render/reading-context";
import { runReadingPasses } from "./render/reading-runner";
import type { RoleRenderer } from "./render/roles";
import type { LabelInfo, LabelMap } from "./render/xref";
import { logStep } from "./debug";
import { readBib, readNote, readNoteIndex } from "./vault";
export { setReadingPassOrder };

// Саморегистрация встроенных проходов чтения (реестр/порядок/выполнение).
import "./render/constructs/reading";

export function readingProcessor(plugin: MarkdownVL): MarkdownPostProcessor {
  const md = createVLMarkdown();
  const app = plugin.app;

  const processor = async (el: HTMLElement, ctx: MarkdownPostProcessorContext): Promise<void> => {
    const s = plugin.settings;
    const info = ctx.getSectionInfo(el);

    const sectionTag = `${el.tagName.toLowerCase()}${
      el.classList.length ? "." + Array.from(el.classList).join(".") : ""
    }`;
    logStep("секция", `${sectionTag} ${info ? `${info.lineStart}-${info.lineEnd}` : "?"}: ${clip(el.textContent ?? "")}`);

    const noteText = ctx.sourcePath ? await readNote(app, ctx.sourcePath).catch(() => "") : "";
    const model = parseModelCached(
      ctx.sourcePath ?? (info ? info.text : noteText),
      info ? info.text : noteText,
      (t) => renderInline(md, t)
    );
    const numlistParse = model.numlist;
    // Метки и ключи цитат — из кэша на путь (P2): не пересчитываем на каждую секцию.
    const index = ctx.sourcePath ? await readNoteIndex(app, ctx.sourcePath) : buildNoteIndex(noteText);
    const labels: LabelMap = s.enableXrefs ? index.labels : new Map<string, LabelInfo>();
    const env = buildEnv(app, ctx.sourcePath, plugin);
    const citedKeys = index.citedKeys;
    let citeState: CiteState | null = null;
    if (s.enableCitations) {
      const entries = await readBib(app, s.bibPath, ctx.sourcePath).catch(() => new Map());
      citeState = {
        style: s.cslStyle === "author-date" ? "author-date" : "numeric",
        entries,
        order: new Map(citedKeys.map((k, i) => [k, i + 1])),
      };
    }

    const roles: Record<string, RoleRenderer> = buildRoleHandlers({
      labels,
      citeState,
      enableIndex: s.enableIndex,
      renderMath: (tex, display) => renderMath(tex, display),
    });

    const rc: ReadingContext = {
      el,
      ctx,
      app,
      plugin,
      md,
      settings: s,
      info,
      noteText,
      numlistParse,
      model,
      labels,
      env,
      citedKeys,
      citeState,
      roles,
      getFenceBlocks: () => model.fences,
      helpers: readingHelpers,
    };

    await runReadingPasses(rc);

    // DOM секции мог быть ещё не готов (Obsidian дозаполняет его после вызова
    // пост-процессора): по исходнику конструкции есть, а в DOM их нет. Тогда
    // повторяем проход один раз — проходы идемпотентны.
    if (info && el.dataset.vlRepass !== "1") {
      const sectionText = info.text.split(/\r?\n/).slice(info.lineStart, info.lineEnd + 1).join("\n");
      if (sourceExpectsWork(sectionText) && !hasOwnMarkup(el)) {
        el.dataset.vlRepass = "1";
        logStep("repass", `секция ${info.lineStart}-${info.lineEnd}: по исходнику разметка есть, в DOM нет — повтор через кадр`);
        window.setTimeout(() => {
          void processor(el, ctx).catch((e) => console.error("vl-markdown: повторный проход упал", e));
        }, 30);
      }
    }
  };

  return processor;
}
