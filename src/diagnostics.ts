/**
 * Диагностика документа: что плагин реально видит в DOM активной заметки.
 *
 * Нужна, когда «в Preview не рендерится» и непонятно почему: отчёт показывает
 * счётчики нашей разметки и — главное — **фрагменты DOM** мест, которые похожи
 * на необработанные конструкции (строка определения, `[#kind:label]`, `%%` в
 * блоке кода, `$$…$$ {#eq:…}`). Скопированный отчёт достаточен, чтобы понять
 * расхождение с Obsidian.
 */

import { MarkdownView, type App } from "obsidian";

import { dumpLog, logSize } from "./debug";
import type MarkdownVL from "./main";

const MARKERS: Array<[string, string]> = [
  ["dl.vl-deflist", "dl.vl-deflist"],
  ["dt/dd", "dl.vl-deflist dt, dl.vl-deflist dd"],
  ["table.vl-mmd-table", "table.vl-mmd-table"],
  ["caption", "caption"],
  ["figure.vl-figure", "figure.vl-figure"],
  ["figcaption", "figcaption"],
  ["vl-pagebreak", ".vl-pagebreak"],
  ["vl-fenced", ".vl-fenced"],
  ["vl-grid", ".vl-grid"],
  ["vl-chip", ".vl-chip"],
  ["vl-xref", ".vl-xref"],
  ["vl-label", ".vl-label"],
  ["vl-term/vl-doc", ".vl-term, .vl-doc"],
  ["vl-index-list", ".vl-index-list"],
  ["vl-source-directive", ".vl-source-directive"],
  ["vl-block-embed", ".vl-block-embed"],
  ["a.tag", "a.tag, span.tag"],
];

const clip = (s: string, n = 220): string => s.replace(/\s+/g, " ").trim().slice(0, n);

/** Корень отрендеренного документа (reading view или встроенный preview). */
function previewRoot(): ParentNode | null {
  // `activeDocument` — окно, в котором работает пользователь (popout-окна).
  const doc = activeDocument;
  const active = doc.querySelector<HTMLElement>(
    ".workspace-leaf.mod-active .markdown-preview-view, .workspace-leaf.mod-active .markdown-reading-view"
  );
  return active ?? doc.querySelector(".markdown-preview-view, .markdown-reading-view") ?? null;
}

/** Отчёт для буфера обмена: версия, настройки, счётчики и проблемные фрагменты. */
export function buildDiagnosticsReport(app: App, plugin: MarkdownVL): string {
  const view = app.workspace.getActiveViewOfType(MarkdownView);
  const file = view?.file ?? app.workspace.getActiveFile();
  const mode = view?.getMode?.() ?? "?";

  const lines: string[] = [];
  const s = plugin.settings;
  lines.push(`vl-markdown ${plugin.manifest.version}`);
  lines.push(`файл: ${file?.path ?? "(не определён)"}`);
  lines.push(
    `шаги: таблицы=${s.enableTables} колонки=${s.enableColumns} div=${s.enableFencedDivs} ` +
      `определения=${s.enableDefLists} ссылки=${s.enableXrefs} чипы=${s.enableChips} ` +
      `директивы=${s.enableDirectives} формулы=${s.enableMath} live=${s.enableLivePreview}`
  );

  lines.push(`режим окна: ${mode === "source" ? "Live Edit (source)" : mode === "preview" ? "Reading" : mode}`);
  if (mode === "source") {
    lines.push("");
    lines.push("! в Live Edit у заметки нет отрендеренного DOM — переключитесь в Reading,");
    lines.push("  иначе отчёт покажет чужие панели (или ничего).");
  }

  const root = view?.previewMode?.containerEl ?? previewRoot();
  if (!root) {
    lines.push("");
    lines.push("! не нашёл отрендеренный документ (откройте заметку в режиме чтения)");
    return lines.join("\n");
  }

  lines.push("");
  lines.push("разметка в документе:");
  const counts: string[] = [];
  for (const [label, sel] of MARKERS) {
    const n = root.querySelectorAll(sel).length;
    if (n) counts.push(`${label}=${n}`);
  }
  lines.push(counts.length ? `  ${counts.join("  ")}` : "  (ничего не найдено)");

  /** Цепочка предков — видно, кто обернул блок (например `div.el-p`). */
  const chain = (el: Element): string => {
    const out: string[] = [];
    let cur: Element | null = el;
    while (cur && out.length < 5) {
      const cls = String(cur.className ?? "").trim();
      out.push(`${cur.tagName.toLowerCase()}${cls ? "." + cls.split(/\s+/).join(".") : ""}`);
      cur = cur.parentElement;
    }
    return out.join(" < ");
  };

  /** Фрагмент DOM для первых элементов, подходящих под предикат. */
  const sample = (title: string, predicate: (el: Element) => boolean, limit = 3): void => {
    const hits = Array.from(root.querySelectorAll("p, li, pre, div, span"))
      .filter((el) => predicate(el))
      .slice(0, limit);
    if (!hits.length) return;
    lines.push("");
    lines.push(`${title} (${hits.length}):`);
    for (const el of hits) {
      lines.push(`  ${chain(el)}`);
      lines.push(`    ⇒ ${clip(el.outerHTML, 200)}`);
    }
  };

  const text = (el: Element): string => el.textContent ?? "";
  sample(
    "похоже на список определений, но не преобразовано",
    (el) => /^\s*\S[^\n]*\n\s*:(?!:)/.test(text(el)) && !el.closest("dl.vl-deflist")
  );
  sample("незаменённые ссылки-подписи [#…]", (el) => /\[#[^\]\s]+\]/.test(text(el)));
  sample(
    "[#…] разорванные тегом Obsidian",
    (el) => /^\[$/.test(text(el)) || (/^\s*:/.test(text(el)) && !el.closest("dl"))
  );
  sample("%% внутри блока кода", (el) => el.tagName === "PRE" && text(el).includes("%"));
  sample(
    "формула с меткой ($$ … {#eq:…})",
    (el) => /\$\$[\s\S]*\{#[\w:.-]+\}/.test(text(el))
  );
  lines.push("");
  lines.push(`журнал шагов (${logSize()} записей, показаны только секции с разметкой):`);
  const looksLikeVL = (d: string): boolean => /\[#[^\]\s]+\]|\$\$|%%|:::|\{[#.]/.test(d);
  lines.push(dumpLog((e) => e.step !== "секция" || looksLikeVL(e.detail)));

  return lines.join("\n");
}
