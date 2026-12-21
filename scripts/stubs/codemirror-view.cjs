/* Заглушка @codemirror/view для стенда: собирает описания декораций, чтобы
   стенд мог увидеть, какие виджеты планировались. */
class WidgetType {}

const deco = (kind) => (spec = {}) => ({
	kind,
	spec,
	range: (from, to) => ({ from, to, kind, spec }),
});

const Decoration = {
	replace: deco("replace"),
	mark: deco("mark"),
	line: deco("line"),
	widget: deco("widget"),
	set: (ranges, sort) => ({ ranges, sort }),
};

const EditorView = { decorations: { from: (fn) => ({ __from: fn }) } };
const ViewPlugin = { fromClass: (cls) => ({ __class: cls }) };

module.exports = { WidgetType, Decoration, EditorView, ViewPlugin };
