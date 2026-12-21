/**
 * Трансклюзия блоков `![[Заметка#^id]]`.
 *
 * Obsidian разрешает такие вложения сам, но **идентификатор блока у него
 * ASCII-only**: `^блок-вложения` он не находит и показывает «Не удалось найти
 * …». Здесь мы находим абзац с меткой `^id` в исходнике заметки и отдаём его
 * текст на рендер — так работают и не-ASCII идентификаторы.
 *
 * Функции чистые (тестируются без Obsidian).
 */

/** Разбирает цель вложения: `Заметка#^id` → `{ note, id }`. */
export function parseBlockEmbedTarget(raw: string): { note: string; id: string } | null {
	const target = (raw ?? "").trim();
	if (!target) return null;
	const m = /^(.*?)#\^(.+)$/.exec(target);
	if (!m) return null;
	const note = m[1].trim();
	const id = m[2].trim();
	if (!id) return null;
	return { note, id };
}

function escapeRe(s: string): string {
	return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Текст абзаца, помеченного `^id` (без самой метки); `null` — не найден.
 * Абзац — строки вокруг метки до первой пустой строки.
 */
export function findBlockByRef(text: string, id: string): string | null {
	if (!id) return null;
	const lines = text.split(/\r?\n/);
	const marker = new RegExp(`\\s*\\^${escapeRe(id)}\\s*$`);
	for (let i = 0; i < lines.length; i++) {
		if (!marker.test(lines[i])) continue;
		let start = i;
		let end = i;
		while (start > 0 && lines[start - 1].trim() !== "") start--;
		while (end + 1 < lines.length && lines[end + 1].trim() !== "") end++;
		const block = lines.slice(start, end + 1).join("\n").replace(marker, "");
		return block.trim() ? block : null;
	}
	return null;
}

/** Ссылка на блок в Obsidian считает «неразрешённой»? */
export function looksUnresolved(node: { classList: { contains(c: string): boolean }; textContent: string | null }): boolean {
	if (node.classList.contains("is-unresolved")) return true;
	return /Не удалось найти|not found/i.test(node.textContent ?? "");
}
