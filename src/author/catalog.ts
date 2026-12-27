import catalogData from '../constants/catalog.json';

/**
 * Каталог VL-конструкций (ядро + extras) для вставки в заметку.
 *
 * Данные, а не код: список живёт в `src/constants/catalog.json` (как в
 * `vl-tools`/`rutypograph-ob`), а здесь — типы и чистые функции над ним. Палитра
 * и команды строятся из этого списка. Шаблоны содержат маркеры `${cursor}` (куда
 * встанет курсор) и `${sel}` (выделенный текст).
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

/** Сырой элемент JSON-каталога (до приведения `kind` к `InsertKind`). */
interface RawInsertable {
    id: string;
    category: string;
    label: string;
    hint?: string;
    kind: string;
    template?: string;
    wrap?: string;
}

/** Конструкции VL Markdown (ядро + extras). */
export const CONSTRUCTS: Insertable[] = (catalogData as RawInsertable[]).map((item) => ({
    ...item,
    kind: item.kind as InsertKind,
}));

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
