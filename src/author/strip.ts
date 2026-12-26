/**
 * Снятие служебной VL-разметки: метки/атрибуты/блок-ссылки, роли `{role}`…``.
 * Чистая функция (`string → string`), тестируется без Obsidian.
 */

/** Снимает служебную VL-разметку, оставляя читаемый текст. */
export function stripVlMarkup(text: string): string {
    return text
        .replace(/\{#[\p{L}\p{N}_:-]+[^}\n]*\}/gu, '') // `{#id}` / `{#kind:label}` + `.class`
        .replace(/\{-?\}/g, '') // `{-}`
        .replace(/^\s*\([\p{L}][\p{L}\p{N}_.:-]*\)=\s*$/gmu, '') // `(label)=` строкой
        .replace(/\s\^[\p{L}\p{N}][\p{L}\p{N}-]*\s*$/gmu, '') // `^block-id`
        .replace(/\{[a-zA-Z]+(?::[a-zA-Z]+)?\}`([^`\n]+)`/g, '$1'); // `{role}`target`` → target
}
