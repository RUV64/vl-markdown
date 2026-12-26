/**
 * VL-подсказки по выделению (образец → конструкция VL). Чистые функции
 * (`string → …`), тестируются без Obsidian.
 */

/** Предлагаемое действие. */
export interface AuthorSuggestion {
    id: string;
    label: string;
    hint?: string;
    apply: (selection: string) => string;
}

const IMAGE_RE = /\.(?:png|jpe?g|gif|svg|webp|avif|bmp)(?:[?#].*)?$/i;
const HEADING_RE = /^#{1,6}[ \t]+\S/m;
const CITATION_RE = /^[A-Za-z][\w.:-]*\d{4}[\w.-]*$/;

function singleLine(text: string): string | null {
    const trimmed = text.trim();
    if (!trimmed || /\s/.test(trimmed)) return null;
    return trimmed;
}

/** Действия VL для выделенного текста. */
export function vlSuggestions(text: string): AuthorSuggestion[] {
    const out: AuthorSuggestion[] = [];
    const token = singleLine(text);

    if (token && IMAGE_RE.test(token)) {
        out.push({
            id: "image-figure",
            label: "Вставить рисунок",
            hint: "```{figure}",
            apply: (sel) => `\n\`\`\`{figure} ${sel.trim()}\n:alt: \n:align: left\n\nПодпись рисунка.\n\`\`\`\n`,
        });
    }

    if (HEADING_RE.test(text)) {
        out.push({
            id: "heading-label",
            label: "Метка раздела",
            hint: "{#sec:…}",
            apply: (sel) => `${sel.trimEnd()} {#sec:}`,
        });
    }

    if (token && CITATION_RE.test(token)) {
        out.push({
            id: "citation",
            label: "Оформить как {cite}",
            hint: "{cite}`…`",
            apply: (sel) => `{cite}\`${sel.trim()}\``,
        });
    }

    return out;
}
