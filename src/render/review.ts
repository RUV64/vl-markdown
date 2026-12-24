/**
 * Отображение редакционных примечаний `span.vl-review` (разметку создаёт
 * плагин `vl-tools`): подчёркивание цветом автора, показ по клику/наведению,
 * вынос на поля.
 *
 * Чистые помощники — без Obsidian.
 */

/** Цвет примечания по умолчанию. */
export const DEFAULT_REVIEW_COLOR = '#e93147';

export interface ReviewInfo {
    author: string;
    note: string;
    /** Адресат (`data-to`), если есть. */
    to: string;
    /** Явный цвет (`data-color`), если задан. */
    color: string;
    /** Показывать на полях (`data-mode="margin"`). */
    margin: boolean;
}

/** Читает данные примечания из элемента. */
export function reviewInfo(el: Element): ReviewInfo {
    const attr = (name: string): string => (el.getAttribute(name) ?? '').trim();
    return {
        author: attr('data-author'),
        note: attr('data-note'),
        to: attr('data-to'),
        color: attr('data-color'),
        margin: attr('data-mode') === 'margin',
    };
}

/** Детерминированный цвет по имени автора (`hsl`) — как в `vl-tools`. */
export function colorFromName(author: string): string {
    const name = author.trim();
    if (!name) return DEFAULT_REVIEW_COLOR;

    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    return `hsl(${Math.abs(hash) % 360} 65% 45%)`;
}

/** Цвет примечания: явный `data-color` → иначе из имени автора. */
export function reviewColor(info: ReviewInfo): string {
    return info.color || colorFromName(info.author);
}

/** Текст для тултипа/поповера: «Автор → Кому: примечание». */
export function reviewText(info: ReviewInfo): string {
    const who = info.to ? `${info.author} → ${info.to}` : info.author;
    return info.note ? `${who}: ${info.note}` : who;
}
