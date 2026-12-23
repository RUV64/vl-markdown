/** Утилиты DOM (без Obsidian API) — работают и с linkedom в тестах. */

const SKIP_TAGS = new Set(["CODE", "PRE", "SCRIPT", "STYLE"]);

/** Обход текстовых узлов (CODE/PRE/SCRIPT/STYLE пропускаются). */
export function eachTextNode(root: Node, visit: (node: Node) => void): void {
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === 3) {
      visit(child);
    } else if (child.nodeType === 1) {
      const tag = ((child as Element).tagName || "").toUpperCase();
      if (SKIP_TAGS.has(tag)) continue;
      eachTextNode(child, visit);
    }
  }
}

/** Сливает соседние текстовые узлы (Obsidian/linkedom могут дробить текст). */
export function mergeTextNodes(root: Node): void {
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === 1) mergeTextNodes(child);
  }
  let node = root.firstChild;
  while (node) {
    const next = node.nextSibling;
    if (node.nodeType === 3 && next && next.nodeType === 3) {
      node.nodeValue = (node.nodeValue ?? "") + (next.nodeValue ?? "");
      next.remove();
      continue;
    }
    node = next;
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string
  );
}

/**
 * Фабрика узлов вместо прямого `document.createElement`. Код рендера не зависит
 * от Obsidian API (его гоняют и unit-тесты на linkedom), поэтому здесь — та же
 * схема, что у хелперов Obsidian `createEl`/`createDiv`/`createSpan`: приёмник —
 * конкретный документ (важно для popout-окон), приёмка — `Document`.
 */
export function createEl<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K
): HTMLElementTagNameMap[K] {
  return doc.createElement(tag);
}

export function createDiv(doc: Document): HTMLDivElement {
  return createEl(doc, "div");
}

export function createSpan(doc: Document): HTMLSpanElement {
  return createEl(doc, "span");
}

/** Элемент с атрибутами/текстом (тег — произвольная строка). */
export function makeEl(
  doc: Document,
  tag: string,
  attrs: Record<string, string> = {},
  text?: string
): HTMLElement {
  const el = createEl(doc, tag as keyof HTMLElementTagNameMap) as HTMLElement;
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") el.className = v;
    else el.setAttribute(k, v);
  }
  if (text != null) el.textContent = text;
  return el;
}

/** HTML-строка → фрагмент (разметка собирается внутри плагина). */
export function htmlFragment(doc: Document, html: string): DocumentFragment {
  // HTML формируется самим плагином (markdown-it + наши функции с экранированием);
  // raw-HTML из заметки проходит так же, как при штатном рендере Obsidian.
  // eslint-disable-next-line no-unsanitized/method -- HTML собран внутри плагина, а не пришёл из ненадёжного источника
  return doc.createRange().createContextualFragment(html);
}

/** Парсит HTML-строку во фрагмент и заменяет им текстовый узел. */
export function replaceTextWithHtml(doc: Document, node: Node, html: string): void {
  node.parentNode?.replaceChild(htmlFragment(doc, html), node);
}

/** Владелец-документ для узла (в тестах — не глобальный `document`). */
export function ownerDoc(node: Node): Document {
  return (node as Element).ownerDocument ?? (node as Document);
}

/**
 * `querySelectorAll`, **включая сам корень**: Obsidian может передать
 * пост-процессору как секцию-обёртку, так и единственный блок (абзац, таблицу,
 * `pre`). Без этого шаги «не видят» таблицу/абзац/формулу, если конструкция —
 * единственное содержимое секции.
 */
export function queryAll<E extends Element = Element>(root: ParentNode, selector: string): E[] {
  const found = Array.from(root.querySelectorAll<E>(selector));
  const el = root as unknown as Element;
  if (typeof el.matches === "function" && el.matches(selector)) found.unshift(el as E);
  return found;
}
