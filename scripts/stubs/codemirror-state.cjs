/* Заглушка @codemirror/state для стенда (значения не используются — нужен
   только успешный импорт и вызов `StateField.define`). */
const StateField = {
	define: (spec) => ({ __stateField: spec }),
};
const Prec = { highest: (x) => x, high: (x) => x, lowest: (x) => x, default: (x) => x };
const EditorState = { create: () => ({}) };
module.exports = { StateField, Prec, EditorState };
