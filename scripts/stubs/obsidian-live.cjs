/* Заглушка Obsidian API для стенда Live (`scripts/stand-live.mjs`).
   Отличие от `obsidian.cjs`: `editorLivePreviewField`/`editorInfoField` —
   настоящие StateField (из `@codemirror/state`), чтобы стенд мог построить
   EditorState и посмотреть разметку поля Live. */

const { StateField } = require("@codemirror/state");
const base = require("./obsidian.cjs");

module.exports = {
	...base,
	editorLivePreviewField: StateField.define({
		create: () => true,
		update: (value) => value,
	}),
	editorInfoField: StateField.define({
		create: () => null,
		update: (value) => value,
	}),
};
