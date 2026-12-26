/**
 * Каталог VL-конструкций (ядро + extras) для вставки в заметку.
 *
 * Данные, а не код: палитра и команды строятся из этого списка. Шаблоны содержат
 * маркеры `${cursor}` (куда встанет курсор) и `${sel}` (выделенный текст).
 */

/**
 * Транслитерация для идентификаторов команд (кириллица → латиница).
 * Идентификаторы команд Obsidian должны быть ASCII-стабильными.
 */
const TRANSLIT: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
    и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch',
    ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

/** Стабильный ASCII-слаг из произвольного текста (для id команд). */
export function slugify(text: string): string {
    return text
        .toLowerCase()
        .split('')
        .map((ch) => TRANSLIT[ch] ?? ch)
        .join('')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/** Вид вставки: спецсимвол, инлайн-конструкция или блочная. */
export type InsertKind = 'symbol' | 'inline' | 'block';

/** Описание вставки в каталоге. */
export interface Insertable {
    id: string;
    /** Категория для группировки в палитре. */
    category: string;
    /** Название для интерфейса. */
    label: string;
    /** Подпись с кодами/синтаксисом. */
    hint?: string;
    kind: InsertKind;
    /** Текст-шаблон; `${cursor}` — позиция курсора после вставки. */
    template?: string;
    /** Обёртка выделения; `${sel}` — выделенный текст. */
    wrap?: string;
}

/** Конструкции VL Markdown (ядро + extras). */
export const CONSTRUCTS: Insertable[] = [
    // ─── Инлайн-обёртки ───
    { id: 'bold', category: 'Инлайн', label: 'Полужирный', hint: '**…**', kind: 'inline', wrap: '**${sel}**' },
    { id: 'italic', category: 'Инлайн', label: 'Курсив', hint: '*…*', kind: 'inline', wrap: '*${sel}*' },
    { id: 'code', category: 'Инлайн', label: 'Код', hint: '`…`', kind: 'inline', wrap: '`${sel}`' },
    { id: 'strike', category: 'Инлайн', label: 'Зачёркнутый', hint: '~~…~~', kind: 'inline', wrap: '~~${sel}~~' },
    { id: 'highlight', category: 'Инлайн', label: 'Выделение', hint: '==…==', kind: 'inline', wrap: '==${sel}==' },

    // ─── Блоки ───
    { id: 'page-break', category: 'Блоки', label: 'Разрыв страницы', hint: '///', kind: 'block', template: '\n///\n${cursor}' },
    { id: 'hr', category: 'Блоки', label: 'Горизонтальная линия', hint: '---', kind: 'block', template: '\n---\n${cursor}' },
    { id: 'code-fence', category: 'Блоки', label: 'Блок кода', hint: '```', kind: 'block', template: '\n```\n${cursor}\n```\n' },
    { id: 'callout', category: 'Блоки', label: 'Выноска', hint: '> [!note]', kind: 'block', template: '\n> [!note] ${cursor}\n' },
    { id: 'table', category: 'Блоки', label: 'Таблица 2×2', hint: '| … |', kind: 'block', template: '\n|  |  |\n| --- | --- |\n| ${cursor} |  |\n' },
    { id: 'fenced-div', category: 'Блоки', label: 'Fenced div', hint: ':::{.note}', kind: 'block', template: '\n::: {.note}\n${cursor}\n:::\n' },

    // ─── Контейнеры и колонки ───
    { id: 'grid-2', category: 'Контейнеры', label: 'Сетка 2 колонки', hint: '::::{grid} 2', kind: 'block', template: '\n::::{grid} 2\n:::{grid-item}\n${cursor}\n:::\n:::{grid-item}\n\n:::\n::::\n' },
    { id: 'grid-3', category: 'Контейнеры', label: 'Сетка 3 колонки', hint: '::::{grid} 3', kind: 'block', template: '\n::::{grid} 3\n:::{grid-item}\n${cursor}\n:::\n:::{grid-item}\n\n:::\n:::{grid-item}\n\n:::\n::::\n' },

    // ─── Директивы ───
    { id: 'dir-note', category: 'Директивы', label: '{note}', hint: '```{note}', kind: 'block', template: '\n```{note} ${cursor}\nТекст выноски.\n```\n' },
    { id: 'dir-warning', category: 'Директивы', label: '{warning}', hint: '```{warning}', kind: 'block', template: '\n```{warning} ${cursor}\n```\n' },
    { id: 'dir-figure', category: 'Директивы', label: '{figure}', hint: '```{figure}', kind: 'block', template: '\n```{figure} assets/pic.png\n:alt: ${cursor}\n:align: left\n:width: 200px\n\nПодпись рисунка.\n```\n' },
    { id: 'dir-margin', category: 'Директивы', label: '{margin}', hint: '```{margin}', kind: 'block', template: '\n```{margin}\n${cursor}\n```\n' },
    { id: 'dir-table', category: 'Директивы', label: '{table}', hint: '```{table}', kind: 'block', template: '\n```{table} Подпись\n:name: tbl-1\n\n| A | B |\n| --- | --- |\n| ${cursor} |  |\n```\n' },
    { id: 'dir-list-table', category: 'Директивы', label: '{list-table}', hint: '```{list-table}', kind: 'block', template: '\n```{list-table}\n:header-rows: 1\n\n* - A\n  - B\n* - ${cursor}\n  - \n```\n' },
    { id: 'dir-code-block', category: 'Директивы', label: '{code-block}', hint: '```{code-block} python', kind: 'block', template: '\n```{code-block} python\n:caption: ${cursor}\n\ndef f():\n    return 1\n```\n' },
    { id: 'dir-math', category: 'Директивы', label: '{math}', hint: '```{math}', kind: 'block', template: '\n```{math}\n${cursor}\n```\n' },
    { id: 'dir-mermaid', category: 'Директивы', label: '{mermaid}', hint: '```{mermaid}', kind: 'block', template: '\n```{mermaid}\ngraph LR\n  A --> B\n```\n' },
    { id: 'dir-csv-table', category: 'Директивы', label: '{csv-table}', hint: '```{csv-table}', kind: 'block', template: '\n```{csv-table}\n:header: A, B\n\n${cursor}1, 2\n```\n' },
    { id: 'dir-dropdown', category: 'Директивы', label: '{dropdown}', hint: '```{dropdown}', kind: 'block', template: '\n```{dropdown} ${cursor}\nСодержимое.\n```\n' },
    { id: 'dir-toc', category: 'Директивы', label: '{toc}', hint: '```{toc}', kind: 'block', template: '\n```{toc}\n```\n' },
    { id: 'dir-glossary', category: 'Директивы', label: '{glossary}', hint: '```{glossary}', kind: 'block', template: '\n```{glossary}\nТермин\n  Определение.\n```\n' },
    { id: 'dir-appendix', category: 'Директивы', label: '{appendix}', hint: '```{appendix} А', kind: 'block', template: '\n```{appendix} А\n${cursor}\n```\n' },
    { id: 'dir-index', category: 'Директивы', label: '{index}', hint: '```{index}', kind: 'block', template: '\n```{index}\n```\n' },
    { id: 'dir-bibliography', category: 'Директивы', label: '{bibliography}', hint: '```{bibliography}', kind: 'block', template: '\n```{bibliography}\n:style: numeric\n```\n' },
    { id: 'dir-include', category: 'Директивы', label: '{include}', hint: '```{include}', kind: 'block', template: '\n```{include} ${cursor}\n```\n' },
    { id: 'dir-only', category: 'Директивы', label: '{if}/{only}', hint: '```{if} …', kind: 'block', template: '\n```{if} edition == "pro"\n${cursor}\n```\n' },
    { id: 'dir-review', category: 'Директивы', label: '{review-comment}', hint: '```{review-comment}', kind: 'block', template: '\n```{review-comment} ${cursor}\n```\n' },

    // ─── Роли (обёртки) ───
    { id: 'role-ref', category: 'Роли', label: '{ref}', hint: '{ref}`…`', kind: 'inline', wrap: '{ref}`${sel}`' },
    { id: 'role-numref', category: 'Роли', label: '{numref}', hint: '{numref}`…`', kind: 'inline', wrap: '{numref}`${sel}`' },
    { id: 'role-eq', category: 'Роли', label: '{eq}', hint: '{eq}`…`', kind: 'inline', wrap: '{eq}`${sel}`' },
    { id: 'role-term', category: 'Роли', label: '{term}', hint: '{term}`…`', kind: 'inline', wrap: '{term}`${sel}`' },
    { id: 'role-doc', category: 'Роли', label: '{doc}', hint: '{doc}`…`', kind: 'inline', wrap: '{doc}`${sel}`' },
    { id: 'role-cite', category: 'Роли', label: '{cite}', hint: '{cite}`…`', kind: 'inline', wrap: '{cite}`${sel}`' },
    { id: 'role-index', category: 'Роли', label: '{index}', hint: '{index}`…`', kind: 'inline', wrap: '{index}`${sel}`' },
    { id: 'role-math', category: 'Роли', label: '{math}', hint: '{math}`…`', kind: 'inline', wrap: '{math}`${sel}`' },
    { id: 'role-sub', category: 'Роли', label: '{sub}', hint: '{sub}`…`', kind: 'inline', wrap: '{sub}`${sel}`' },
    { id: 'role-sup', category: 'Роли', label: '{sup}', hint: '{sup}`…`', kind: 'inline', wrap: '{sup}`${sel}`' },
    { id: 'role-kbd', category: 'Роли', label: '{kbd}', hint: '{kbd}`…`', kind: 'inline', wrap: '{kbd}`${sel}`' },
    { id: 'role-abbr', category: 'Роли', label: '{abbr}', hint: '{abbr}`…`', kind: 'inline', wrap: '{abbr}`${sel}`' },

    // ─── Метки и ссылки ───
    { id: 'label-fig', category: 'Метки', label: 'Метка рисунка', hint: '{#fig:…}', kind: 'inline', template: '{#fig:${cursor}}' },
    { id: 'label-tbl', category: 'Метки', label: 'Метка таблицы', hint: '{#tbl:…}', kind: 'inline', template: '{#tbl:${cursor}}' },
    { id: 'label-eq', category: 'Метки', label: 'Метка формулы', hint: '{#eq:…}', kind: 'inline', template: '{#eq:${cursor}}' },
    { id: 'label-sec', category: 'Метки', label: 'Метка раздела (label)=', hint: '(label)=', kind: 'inline', template: '(${cursor})=' },
    { id: 'xref-fig', category: 'Метки', label: 'Ссылка на рисунок', hint: '[#fig:…]', kind: 'inline', template: '[#fig:${cursor}]' },
    { id: 'blockref', category: 'Метки', label: 'Блок-ссылка', hint: '^block-id', kind: 'inline', template: ' ^${cursor}' },
    { id: 'heading-attrs', category: 'Метки', label: 'Атрибуты заголовка', hint: '{#id .class}', kind: 'inline', template: ' {#${cursor} .unnumbered}' },

    // ─── Подстановки ───
    { id: 'subst-key', category: 'Подстановки', label: 'Подстановка', hint: '{{ key }}', kind: 'inline', template: '{{ ${cursor} }}' },
    { id: 'subst-filter', category: 'Подстановки', label: 'Подстановка с фильтром', hint: '{{ key | upper }}', kind: 'inline', template: '{{ ${cursor} | upper }}' },
    { id: 'subst-snippet', category: 'Подстановки', label: 'Сниппет', hint: '{{ snippet("…") }}', kind: 'inline', template: '{{ snippet("${cursor}") }}' },

    // ─── Frontmatter ───
    { id: 'frontmatter', category: 'Frontmatter', label: 'Frontmatter', hint: '--- … ---', kind: 'block', template: '---\ntitle: ${cursor}\ntags:\n  - \n---\n' },
];

/** Все конструкции каталога. */
export function allConstructs(): Insertable[] {
    return CONSTRUCTS;
}

/** Оставляет только включённые категории (`enabled` пуст → все). */
export function filterEnabledCategories<T extends { category: string }>(items: T[], enabled: string[]): T[] {
    if (enabled.length === 0) return items;
    const set = new Set(enabled);
    return items.filter((item) => set.has(item.category));
}

/** Отбор вставок по подстроке (метка/категория/подсказка). */
export function filterInsertables(query: string, items: Insertable[] = CONSTRUCTS): Insertable[] {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
        `${item.label} ${item.category} ${item.hint ?? ''}`.toLowerCase().includes(q),
    );
}

/**
 * Готовит текст для вставки и позицию курсора (относительно начала вставки).
 *
 * Для обёртки (`wrap`) текст обрамляет выделение, курсор — сразу за префиксом
 * (внутри обёртки). Для шаблона подставляются `${sel}` (выделение) и `${cursor}`
 * (позиция курсора после вставки).
 */
export function applyInsertable(
    item: Insertable,
    selection: string,
): { text: string; cursorOffset: number } {
    const expand = (chunk: string): string => chunk.split('${sel}').join(selection);

    if (item.wrap) {
        const marker = '${sel}';
        const at = item.wrap.indexOf(marker);
        const prefix = at === -1 ? item.wrap : item.wrap.slice(0, at);
        const suffix = at === -1 ? '' : item.wrap.slice(at + marker.length);
        const text = `${prefix}${selection}${suffix}`;
        return { text, cursorOffset: prefix.length };
    }

    const template = item.template ?? '';
    const marker = '${cursor}';
    const at = template.indexOf(marker);
    const before = at === -1 ? template : template.slice(0, at);
    const after = at === -1 ? '' : template.slice(at + marker.length);
    const textBefore = expand(before);
    return { text: textBefore + expand(after), cursorOffset: textBefore.length };
}

/**
 * Однострочное превью результата вставки для палитры: подставляет пример
 * (выделение или слово «текст»), сворачивает переводы строк в `⏎` и обрезает.
 */
export function previewText(item: Insertable, selection: string, maxLength = 60): string {
    const sample = selection || 'текст';
    const oneLine = applyInsertable(item, sample).text.replace(/\n/g, '⏎');
    return oneLine.length > maxLength ? `${oneLine.slice(0, maxLength - 1)}…` : oneLine;
}

/** Фильтр по категории (`''` — все). Работает для любых элементов с `category`. */
export function filterByCategory<T extends { category: string }>(items: T[], category: string): T[] {
    return category ? items.filter((item) => item.category === category) : items;
}

/** Окружён ли фрагмент `[from, to)` маркерами `open`…`close`. */
export function isWrapped(text: string, from: number, to: number, open: string, close: string): boolean {
    if (!open || !close || from >= to) return false;
    return text.slice(Math.max(0, from - open.length), from) === open && text.slice(to, to + close.length) === close;
}

/**
 * Активные обёртки выделения: id элементов, чьи маркеры (`**…**`, `==…==`, …)
 * окружают выделенный фрагмент — для подсветки кнопок панели.
 */
export function activeWrapIds(items: Insertable[], text: string, from: number, to: number): string[] {
    const out: string[] = [];
    for (const item of items) {
        if (!item.wrap) continue;
        const marker = '${sel}';
        const at = item.wrap.indexOf(marker);
        if (at < 0) continue;
        const open = item.wrap.slice(0, at);
        const close = item.wrap.slice(at + marker.length);
        if (!isWrapped(text, from, to, open, close)) continue;
        // Отсеиваем более короткие обёртки внутри длинной (`*` внутри `**`).
        const before = text[from - open.length - 1];
        const after = text[to + close.length];
        if (before !== undefined && before === open[0]) continue;
        if (after !== undefined && after === close[close.length - 1]) continue;
        out.push(item.id);
    }
    return out;
}
