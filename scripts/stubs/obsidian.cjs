/* Заглушка Obsidian API для стенда `scripts/smoke-reading.mjs`.
   Реализованы только те члены, которые использует собранный плагин. */

class Component {
	load() {}
	unload() {}
	onload() {}
	onunload() {}
	register() {}
	registerEvent() {}
	registerDomEvent() {}
	registerInterval() {}
	addChild(child) {
		child?.onload?.();
		return child;
	}
	removeChild(child) {
		child?.onunload?.();
		return child;
	}
}

class MarkdownRenderChild extends Component {
	constructor(containerEl) {
		super();
		this.containerEl = containerEl;
	}
}

class Plugin extends Component {
	constructor(app, manifest) {
		super();
		this.app = app;
		this.manifest = manifest;
		this.processors = [];
	}
	async loadData() {
		return this.__data ?? null;
	}
	async saveData(data) {
		this.__data = data;
	}
	addSettingTab() {}
	addRibbonIcon() {}
	addCommand() {}
	addStatusBarItem() {}
	registerMarkdownPostProcessor(fn) {
		this.processors.push(fn);
	}
	registerEditorExtension() {}
}

class PluginSettingTab {
	constructor(app, plugin) {
		this.app = app;
		this.plugin = plugin;
		this.containerEl = document.createElement("div");
	}
}

class Setting {
	constructor(el) {
		this.settingEl = el;
	}
	setName() { return this; }
	setDesc() { return this; }
	setHeading() { return this; }
	addClass() { return this; }
	addToggle() { return this; }
	addText() { return this; }
	addTextArea() { return this; }
	addDropdown() { return this; }
	addButton() { return this; }
	addExtraButton() { return this; }
}

class TFile {
	constructor(path) {
		this.path = path;
		this.name = path.split("/").pop();
		this.extension = this.name.includes(".") ? this.name.split(".").pop() : "";
	}
}

class Notice {
	static instances = [];
	constructor(message) {
		this.message = message;
		Notice.instances.push(this);
	}
}

let renderHook = null;
/** Стенд задаёт рендер markdown (в Obsidian — его собственный pipeline). */
function setRenderHook(fn) {
	renderHook = fn;
}

const MarkdownRenderer = {
	async render(_app, markdown, el, _path, _component) {
		if (renderHook) renderHook(markdown, el);
	},
};

function renderMath(src, block) {
	const el = document.createElement(block ? "div" : "span");
	el.className = "math";
	el.textContent = String(src);
	return el;
}

module.exports = {
	Component,
	MarkdownRenderChild,
	MarkdownRenderer,
	Notice,
	Plugin,
	PluginSettingTab,
	Setting,
	TFile,
	editorInfoField: { __name: "editorInfoField" },
	editorLivePreviewField: { __name: "editorLivePreviewField" },
	renderMath,
	setRenderHook,
	getLanguage: () => "ru",
	normalizePath: (p) => p,
	Platform: { isDesktop: true, isDesktopApp: true, isMobile: false },
	requestUrl: async () => ({ status: 200, text: "" }),
};
