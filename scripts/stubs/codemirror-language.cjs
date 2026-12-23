/* Заглушка `@codemirror/language` для стенда `scripts/smoke-reading.mjs`.
   Obsidian предоставляет реальный модуль в рантайме; здесь — только то, что
   импортирует собранный плагин (сворачивание `:::`). */

const noopExtension = [];

module.exports = {
	foldService: { of: () => noopExtension },
	foldEffect: { of: () => noopExtension },
	unfoldEffect: { of: () => noopExtension },
	foldedRanges: () => ({ iter: () => {} }),
	foldable: () => null,
};
