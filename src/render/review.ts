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

/**
 * Итоговый цвет с учётом уже установленного (inline `--vl-review-color`).
 *
 * Владелец цвета — тот, кто знает vault-конфиг (`vl-tools`): если переменная уже
 * задана, `vl-markdown` её не перезаписывает; иначе — цвет из `data-color`/имени.
 */
export function resolveReviewColor(existing: string, info: ReviewInfo): string {
    return existing || reviewColor(info);
}

/** Текст для тултипа/поповера: «Автор → Кому: примечание». */
export function reviewText(info: ReviewInfo): string {
    const who = info.to ? `${info.author} → ${info.to}` : info.author;
    return info.note ? `${who}: ${info.note}` : who;
}

/** Диапазон `span.vl-review` в исходнике (для Live-разметки). */
export interface ReviewRange {
    /** Начало открывающего тега. */
    start: number;
    /** Начало содержимого. */
    innerStart: number;
    /** Конец содержимого. */
    innerEnd: number;
    /** Конец закрывающего тега. */
    end: number;
    info: ReviewInfo;
}

const REVIEW_SPAN_RE = /<span\b[^>]*>[\s\S]*?<\/span>/gi;

/** Значение атрибута из строки тега. */
function attrOf(tag: string, name: string): string {
    const match = new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i').exec(tag);
    return match ? match[1] : '';
}

/** Находит все примечания в исходнике: границы тегов и данные. */
export function findReviewRanges(text: string): ReviewRange[] {
    const out: ReviewRange[] = [];
    REVIEW_SPAN_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = REVIEW_SPAN_RE.exec(text))) {
        const tagEnd = match[0].indexOf('>');
        const openTag = match[0].slice(0, tagEnd + 1);
        if (!/\bvl-review\b/i.test(attrOf(openTag, 'class'))) continue;

        const start = match.index;
        const innerStart = start + tagEnd + 1;
        const innerEnd = start + match[0].length - '</span>'.length;
        out.push({
            start,
            innerStart,
            innerEnd,
            end: start + match[0].length,
            info: {
                author: attrOf(openTag, 'data-author'),
                note: attrOf(openTag, 'data-note'),
                to: attrOf(openTag, 'data-to'),
                color: attrOf(openTag, 'data-color'),
                margin: attrOf(openTag, 'data-mode') === 'margin',
            },
        });
    }
    return out;
}

/** Идентификация примечания в исходнике (автор + текст + содержимое). */
export interface ReviewMatch {
    author: string;
    note: string;
    inner: string;
}

/** Экранирует значение атрибута. */
function escapeAttr(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function findMatchingRange(text: string, match: ReviewMatch): ReviewRange | null {
    return (
        findReviewRanges(text).find(
            (range) =>
                range.info.author === match.author &&
                range.info.note === match.note &&
                text.slice(range.innerStart, range.innerEnd).trim() === match.inner.trim()
        ) ?? null
    );
}

/** Разворачивает примечание в исходнике (снимает теги); `null`, если не найдено. */
export function unwrapReviewInSource(text: string, match: ReviewMatch): string | null {
    const range = findMatchingRange(text, match);
    if (!range) return null;
    return text.slice(0, range.start) + text.slice(range.innerStart, range.innerEnd) + text.slice(range.end);
}

/** Меняет текст примечания в исходнике; `null`, если не найдено. */
export function setReviewNoteInSource(text: string, match: ReviewMatch, note: string): string | null {
    const range = findMatchingRange(text, match);
    if (!range) return null;
    const span = text.slice(range.start, range.end);
    const escaped = escapeAttr(note);
    const updated = /\bdata-note\s*=\s*"/i.test(span)
        ? span.replace(/(\bdata-note\s*=\s*")[^"]*(")/i, `$1${escaped}$2`)
        : span.replace(/>/, ` data-note="${escaped}">`);
    return text.slice(0, range.start) + updated + text.slice(range.end);
}
