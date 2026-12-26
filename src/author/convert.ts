/**
 * Мастера-конвертеры: сборка конструкций VL Markdown из параметров.
 * Чистые функции (`данные → строка`), тестируются без Obsidian.
 */

/** Собирает сетку `::::{grid} N` с ячейками `:::{grid-item}`. */
export function gridMarkup(cells: string[], columns: number): string {
    const cols = Math.max(1, Math.floor(columns) || 1);
    const items = (cells.length > 0 ? cells : ['']).map(
        (cell) => `:::{grid-item}\n${cell}\n:::`,
    );
    return `::::{grid} ${cols}\n${items.join('\n')}\n::::\n`;
}

/** Поле frontmatter. */
export interface FrontmatterField {
    key: string;
    value: string;
}

/**
 * Собирает шапку заметки из непустых полей. Значение с запятыми для ключа
 * `tags` превращается в YAML-список.
 */
export function frontmatterMarkup(fields: FrontmatterField[]): string {
    const lines: string[] = [];
    for (const field of fields) {
        const key = field.key.trim();
        const value = field.value.trim();
        if (!key || !value) continue;

        if (key === 'tags' && value.includes(',')) {
            const tags = value
                .split(',')
                .map((tag) => tag.trim())
                .filter((tag) => tag.length > 0);
            lines.push('tags:');
            for (const tag of tags) lines.push(`  - ${tag}`);
        } else {
            lines.push(`${key}: ${value}`);
        }
    }
    return lines.length > 0 ? `---\n${lines.join('\n')}\n---\n` : '';
}
