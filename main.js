/*
VL Markdown (vl-markdown) — Obsidian plugin, built from source.
*/
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => MarkdownVL
});
module.exports = __toCommonJS(main_exports);
var import_obsidian7 = require("obsidian");

// src/diagnostics.ts
var import_obsidian = require("obsidian");

// src/debug.ts
var MAX = 400;
var entries = [];
function logStep(step, detail) {
  entries.push({ step, detail });
  if (entries.length > MAX)
    entries.splice(0, entries.length - MAX);
}
function dumpLog(filter) {
  const list2 = filter ? entries.filter(filter) : entries;
  if (!list2.length)
    return "  (пусто)";
  return list2.map((e) => `  ${e.step}: ${e.detail}`).join("\n");
}
function logSize() {
  return entries.length;
}

// src/diagnostics.ts
var MARKERS = [
  ["dl.vl-deflist", "dl.vl-deflist"],
  ["dt/dd", "dl.vl-deflist dt, dl.vl-deflist dd"],
  ["table.vl-mmd-table", "table.vl-mmd-table"],
  ["caption", "caption"],
  ["figure.vl-figure", "figure.vl-figure"],
  ["figcaption", "figcaption"],
  ["vl-pagebreak", ".vl-pagebreak"],
  ["vl-fenced", ".vl-fenced"],
  ["vl-grid", ".vl-grid"],
  ["vl-chip", ".vl-chip"],
  ["vl-xref", ".vl-xref"],
  ["vl-label", ".vl-label"],
  ["vl-term/vl-doc", ".vl-term, .vl-doc"],
  ["vl-index-list", ".vl-index-list"],
  ["vl-source-directive", ".vl-source-directive"],
  ["vl-block-embed", ".vl-block-embed"],
  ["a.tag", "a.tag, span.tag"]
];
var clip = (s, n = 220) => s.replace(/\s+/g, " ").trim().slice(0, n);
function previewRoot() {
  var _a2;
  const doc = activeDocument;
  const active = doc.querySelector(
    ".workspace-leaf.mod-active .markdown-preview-view, .workspace-leaf.mod-active .markdown-reading-view"
  );
  return (_a2 = active != null ? active : doc.querySelector(".markdown-preview-view, .markdown-reading-view")) != null ? _a2 : null;
}
function buildDiagnosticsReport(app, plugin) {
  var _a2, _b, _c, _d, _e, _f;
  const view = app.workspace.getActiveViewOfType(import_obsidian.MarkdownView);
  const file = (_a2 = view == null ? void 0 : view.file) != null ? _a2 : app.workspace.getActiveFile();
  const mode = (_c = (_b = view == null ? void 0 : view.getMode) == null ? void 0 : _b.call(view)) != null ? _c : "?";
  const lines = [];
  const s = plugin.settings;
  lines.push(`vl-markdown ${plugin.manifest.version}`);
  lines.push(`файл: ${(_d = file == null ? void 0 : file.path) != null ? _d : "(не определён)"}`);
  lines.push(
    `шаги: таблицы=${s.enableTables} колонки=${s.enableColumns} div=${s.enableFencedDivs} определения=${s.enableDefLists} ссылки=${s.enableXrefs} чипы=${s.enableChips} директивы=${s.enableDirectives} формулы=${s.enableMath} live=${s.enableLivePreview}`
  );
  lines.push(`режим окна: ${mode === "source" ? "Live Edit (source)" : mode === "preview" ? "Reading" : mode}`);
  if (mode === "source") {
    lines.push("");
    lines.push("! в Live Edit у заметки нет отрендеренного DOM — переключитесь в Reading,");
    lines.push("  иначе отчёт покажет чужие панели (или ничего).");
  }
  const root = (_f = (_e = view == null ? void 0 : view.previewMode) == null ? void 0 : _e.containerEl) != null ? _f : previewRoot();
  if (!root) {
    lines.push("");
    lines.push("! не нашёл отрендеренный документ (откройте заметку в режиме чтения)");
    return lines.join("\n");
  }
  lines.push("");
  lines.push("разметка в документе:");
  const counts = [];
  for (const [label, sel] of MARKERS) {
    const n = root.querySelectorAll(sel).length;
    if (n)
      counts.push(`${label}=${n}`);
  }
  lines.push(counts.length ? `  ${counts.join("  ")}` : "  (ничего не найдено)");
  const chain = (el) => {
    var _a3;
    const out = [];
    let cur = el;
    while (cur && out.length < 5) {
      const cls = String((_a3 = cur.className) != null ? _a3 : "").trim();
      out.push(`${cur.tagName.toLowerCase()}${cls ? "." + cls.split(/\s+/).join(".") : ""}`);
      cur = cur.parentElement;
    }
    return out.join(" < ");
  };
  const sample = (title, predicate, limit = 3) => {
    const hits = Array.from(root.querySelectorAll("p, li, pre, div, span")).filter((el) => predicate(el)).slice(0, limit);
    if (!hits.length)
      return;
    lines.push("");
    lines.push(`${title} (${hits.length}):`);
    for (const el of hits) {
      lines.push(`  ${chain(el)}`);
      lines.push(`    ⇒ ${clip(el.outerHTML, 200)}`);
    }
  };
  const text2 = (el) => {
    var _a3;
    return (_a3 = el.textContent) != null ? _a3 : "";
  };
  sample(
    "похоже на список определений, но не преобразовано",
    (el) => /^\s*\S[^\n]*\n\s*:(?!:)/.test(text2(el)) && !el.closest("dl.vl-deflist")
  );
  sample("незаменённые ссылки-подписи [#…]", (el) => /\[#[^\]\s]+\]/.test(text2(el)));
  sample(
    "[#…] разорванные тегом Obsidian",
    (el) => /^\[$/.test(text2(el)) || /^\s*:/.test(text2(el)) && !el.closest("dl")
  );
  sample("%% внутри блока кода", (el) => el.tagName === "PRE" && text2(el).includes("%"));
  sample(
    "формула с меткой ($$ … {#eq:…})",
    (el) => /\$\$[\s\S]*\{#[\w:.-]+\}/.test(text2(el))
  );
  lines.push("");
  lines.push(`журнал шагов (${logSize()} записей, показаны только секции с разметкой):`);
  const looksLikeVL = (d) => /\[#[^\]\s]+\]|\$\$|%%|:::|\{[#.]/.test(d);
  lines.push(dumpLog((e) => e.step !== "секция" || looksLikeVL(e.detail)));
  return lines.join("\n");
}

// src/render/livepreview.ts
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");
var import_obsidian4 = require("obsidian");

// src/util.ts
var SKIP_TAGS = /* @__PURE__ */ new Set(["CODE", "PRE", "SCRIPT", "STYLE"]);
function eachTextNode(root, visit) {
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === 3) {
      visit(child);
    } else if (child.nodeType === 1) {
      const tag = (child.tagName || "").toUpperCase();
      if (SKIP_TAGS.has(tag))
        continue;
      eachTextNode(child, visit);
    }
  }
}
function escapeHtml(s) {
  return s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]
  );
}
function makeEl(doc, tag, attrs = {}, text2) {
  const el = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class")
      el.className = v;
    else
      el.setAttribute(k, v);
  }
  if (text2 != null)
    el.textContent = text2;
  return el;
}
function htmlFragment(doc, html) {
  return doc.createRange().createContextualFragment(html);
}
function replaceTextWithHtml(doc, node, html) {
  var _a2;
  (_a2 = node.parentNode) == null ? void 0 : _a2.replaceChild(htmlFragment(doc, html), node);
}
function ownerDoc(node) {
  var _a2;
  return (_a2 = node.ownerDocument) != null ? _a2 : node;
}
function queryAll(root, selector) {
  const found = Array.from(root.querySelectorAll(selector));
  const el = root;
  if (typeof el.matches === "function" && el.matches(selector))
    found.unshift(el);
  return found;
}

// src/vault.ts
var import_obsidian2 = require("obsidian");

// src/render/roles.ts
var ROLE_AT_END = /\{(ref|numref|cite|term|doc|index)\}\s*$/;
function splitRoleTarget(target) {
  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  if (m)
    return { label: m[1].trim() || m[2].trim(), value: m[2].trim() };
  return { label: target, value: target };
}
function applyRoles(root, handlers) {
  const doc = ownerDoc(root);
  eachTextNode(root, (node) => {
    var _a2, _b, _c;
    const data = (_a2 = node.nodeValue) != null ? _a2 : "";
    const m = ROLE_AT_END.exec(data);
    if (!m)
      return;
    let sib = node.nextSibling;
    while (sib && sib.nodeType === 3 && !((_b = sib.nodeValue) != null ? _b : "").trim())
      sib = sib.nextSibling;
    if (!sib || sib.nodeType !== 1 || sib.tagName !== "CODE")
      return;
    const handler = handlers[m[1]];
    if (!handler)
      return;
    const rendered = handler(((_c = sib.textContent) != null ? _c : "").trim(), doc);
    if (!rendered)
      return;
    node.nodeValue = data.slice(0, m.index);
    sib.replaceWith(rendered);
  });
}

// src/render/citations.ts
function parseBib(text2) {
  const entries2 = /* @__PURE__ */ new Map();
  const start = /@(\w+)\s*\{\s*([^,\s]+)\s*,/g;
  let m;
  while (m = start.exec(text2)) {
    const type = m[1].toLowerCase();
    const key = m[2];
    let depth = 1;
    let i = start.lastIndex;
    let body = "";
    while (i < text2.length && depth > 0) {
      const c = text2[i];
      if (c === "{")
        depth++;
      else if (c === "}") {
        depth--;
        if (depth === 0)
          break;
      }
      body += c;
      i++;
    }
    start.lastIndex = i + 1;
    const fields = { _type: type };
    const fieldRe = /([\w-]+)\s*=\s*(\{(?:[^{}]|\{[^{}]*\})*\}|"[^"]*"|[^,]+)\s*,?/g;
    let f;
    while (f = fieldRe.exec(body)) {
      let val = f[2].trim().replace(/,$/, "").trim();
      if (val.startsWith("{") && val.endsWith("}") || val.startsWith('"') && val.endsWith('"')) {
        val = val.slice(1, -1).trim();
      }
      fields[f[1].toLowerCase()] = val.replace(/\s+/g, " ");
    }
    if (!entries2.has(key))
      entries2.set(key, fields);
  }
  return entries2;
}
function collectCitedKeys(noteText) {
  const keys = [];
  const re = /\{cite\}`([^`\n]+)`/g;
  let m;
  while (m = re.exec(noteText)) {
    if (noteText[m.index - 1] === "`")
      continue;
    const { value } = splitRoleTarget(m[1]);
    for (const k of value.split(",").map((s) => s.trim()).filter(Boolean)) {
      if (!keys.includes(k))
        keys.push(k);
    }
  }
  return keys;
}
function surname(entry) {
  var _a2;
  const author = entry.author || entry.editor || "";
  const first = author.split(" and ")[0].trim();
  if (first.includes(","))
    return first.split(",")[0].trim();
  return (_a2 = first.split(" ").pop()) != null ? _a2 : "";
}
function citationLabel(key, state) {
  var _a2;
  const entry = state.entries.get(key);
  if (state.style === "numeric")
    return `[${(_a2 = state.order.get(key)) != null ? _a2 : "?"}]`;
  if (!entry)
    return `(${key})`;
  return `(${surname(entry) || key}, ${entry.year || "б. г."})`;
}
function citationNode(key, state, doc) {
  const a = makeEl(doc, "a", { class: "vl-cite-link", href: `#bib-${key}` }, citationLabel(key, state));
  const cite = makeEl(doc, "cite", { class: "vl-cite", "data-cite-key": key });
  cite.appendChild(a);
  return cite;
}
function entryText(key, entry) {
  const source = entry.publisher || entry.journal || entry.booktitle || "";
  const parts = [entry.author || entry.editor || "", entry.title || key, source, entry.year || ""].filter(Boolean);
  return parts.join(". ");
}
function buildBibliography(state, keys, doc) {
  const known = keys.filter((k) => state.entries.has(k));
  if (known.length === 0)
    return null;
  const numeric = state.style === "numeric";
  const ordered = numeric ? [...known].sort((a, b) => {
    var _a2, _b;
    return ((_a2 = state.order.get(a)) != null ? _a2 : 0) - ((_b = state.order.get(b)) != null ? _b : 0);
  }) : [...known].sort((a, b) => surname(state.entries.get(a)).localeCompare(surname(state.entries.get(b))));
  const list2 = makeEl(doc, numeric ? "ol" : "ul", { class: "vl-bibliography" });
  for (const key of ordered) {
    const li = makeEl(doc, "li", { id: `bib-${key}` }, entryText(key, state.entries.get(key)));
    list2.appendChild(li);
  }
  return list2;
}

// src/render/labels.ts
function constructLabel(kind, meta = {}) {
  var _a2, _b;
  switch (kind) {
    case "table":
      return meta.caption ? `таблица · [ ${meta.caption} ]` : "таблица";
    case "grid-table":
      return "таблица (grid)";
    case "columns": {
      const n = meta.cols && meta.cols > 0 ? ` ${meta.cols}` : "";
      return `{grid}${n}`;
    }
    case "math":
      return "```math";
    case "page-break":
      return "///";
    case "page-break-alias":
      return "::: {.page-break}";
    case "fenced-div": {
      const inside = [meta.id ? `#${meta.id}` : "", ...((_a2 = meta.classes) != null ? _a2 : []).map((c) => `.${c}`)].filter(Boolean).join(" ");
      return inside ? `::: {${inside}}` : ":::";
    }
    case "def-list":
      return "список определений";
    case "directive":
      return `{${(_b = meta.name) != null ? _b : ""}}${meta.arg ? " " + meta.arg : ""}`;
  }
}

// src/render/myst.ts
var ADMONITIONS = {
  note: "note",
  tip: "tip",
  hint: "tip",
  important: "important",
  warning: "warning",
  caution: "warning",
  attention: "warning",
  danger: "danger",
  error: "danger",
  seealso: "info",
  info: "info",
  todo: "todo",
  abstract: "abstract",
  summary: "abstract",
  tldr: "abstract",
  example: "example",
  quote: "quote",
  cite: "quote",
  success: "success",
  check: "success",
  done: "success",
  question: "question",
  help: "question",
  faq: "question",
  failure: "danger",
  fail: "danger",
  missing: "danger",
  bug: "danger",
  dropdown: "note"
};
var ADMONITION_NAMES = /* @__PURE__ */ new Set([
  ...Object.keys(ADMONITIONS),
  "admonition",
  "versionadded",
  "versionchanged"
]);
function parseDirectiveOptions(text2) {
  var _a2;
  const lines = text2.replace(/\r\n?/g, "\n").split("\n");
  const options = {};
  let i = 0;
  while (i < lines.length) {
    const m = /^\s*:([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i]);
    if (!m)
      break;
    options[m[1].toLowerCase()] = m[2];
    i++;
  }
  if (((_a2 = lines[i]) == null ? void 0 : _a2.trim()) === "")
    i++;
  return { options, body: lines.slice(i).join("\n") };
}
function admonitionType(name, options) {
  var _a2, _b;
  for (const cls of ((_a2 = options.class) != null ? _a2 : "").split(/\s+/)) {
    if (ADMONITIONS[cls])
      return ADMONITIONS[cls];
  }
  return (_b = ADMONITIONS[name]) != null ? _b : "note";
}
function admonitionTitle(name, arg) {
  if (name === "versionadded")
    return `Добавлено в ${arg}`.trim();
  if (name === "versionchanged")
    return `Изменено в ${arg}`.trim();
  return arg.trim();
}
function quoteMarkdown(body) {
  return body.replace(/\r\n?/g, "\n").split("\n").map((l) => l ? `> ${l}` : ">").join("\n");
}
function listTableToMarkdown(body, headerRows = 0) {
  var _a2, _b;
  const rows = [];
  for (const line of body.replace(/\r\n?/g, "\n").split("\n")) {
    const row = /^\s*\*\s+-\s+(.*)$/.exec(line);
    const cell = /^\s+-\s+(.*)$/.exec(line);
    if (row)
      rows.push([row[1]]);
    else if (cell && rows.length)
      rows[rows.length - 1].push(cell[1]);
    else if (line.trim())
      return null;
  }
  const width = (_b = (_a2 = rows[0]) == null ? void 0 : _a2.length) != null ? _b : 0;
  if (!width || rows.some((r) => r.length !== width) || headerRows > 1)
    return null;
  const out = rows.map((r) => "| " + r.map((c) => c.replace(/\|/g, "\\|")).join(" | ") + " |");
  const divider = "| " + Array(width).fill("---").join(" | ") + " |";
  if (headerRows === 1)
    out.splice(1, 0, divider);
  else
    out.unshift("| " + Array(width).fill(" ").join(" | ") + " |", divider);
  return out.join("\n");
}
function glossaryEntries(body) {
  const lines = body.replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const term = lines[i].trim();
    if (!term) {
      i++;
      continue;
    }
    i++;
    const defs = [];
    while (i < lines.length && (lines[i].startsWith("  ") || lines[i].startsWith("	") || !lines[i].trim())) {
      if (lines[i].trim())
        defs.push(lines[i].trim());
      i++;
    }
    out.push({ term, defs });
  }
  return out;
}
function lookupVar(ctx, path) {
  let cur = ctx;
  for (const part of path.split(".")) {
    if (!cur || typeof cur !== "object")
      return void 0;
    const obj = cur;
    if (part in obj) {
      cur = obj[part];
      continue;
    }
    const key = Object.keys(obj).find((k) => k.toLowerCase() === part.toLowerCase());
    if (key === void 0)
      return void 0;
    cur = obj[key];
  }
  return cur;
}
function truthy(value) {
  if (value == null)
    return false;
  if (typeof value === "boolean")
    return value;
  if (typeof value === "number")
    return value !== 0;
  if (typeof value !== "string")
    return true;
  const s = value.trim().toLowerCase();
  return s !== "" && s !== "false" && s !== "0" && s !== "no" && s !== "off";
}
function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === "==" || two === "!=" || two === "<=" || two === ">=") {
      out.push({ t: "op", v: two });
      i += 2;
      continue;
    }
    if (c === "<" || c === ">" || c === "(" || c === ")") {
      out.push({ t: "op", v: c });
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let str = "";
      while (j < src.length && src[j] !== c) {
        if (src[j] === "\\" && j + 1 < src.length) {
          str += src[j + 1];
          j += 2;
        } else {
          str += src[j];
          j++;
        }
      }
      out.push({ t: "str", v: str });
      i = j + 1;
      continue;
    }
    const num = /^-?\d+(?:\.\d+)?/.exec(src.slice(i));
    if (num) {
      out.push({ t: "num", v: num[0], n: Number(num[0]) });
      i += num[0].length;
      continue;
    }
    const id = /^[A-Za-z_][\w.-]*/.exec(src.slice(i));
    if (id) {
      out.push({ t: "id", v: id[0] });
      i += id[0].length;
      continue;
    }
    i++;
  }
  return out;
}
function strVal(v) {
  if (typeof v === "string")
    return v;
  if (typeof v === "number" || typeof v === "boolean" || typeof v === "bigint")
    return String(v);
  return "";
}
function eqVal(a, b) {
  if (a === void 0 || b === void 0)
    return a === b;
  if (typeof a === typeof b)
    return a === b;
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb))
    return na === nb;
  return strVal(a) === strVal(b);
}
function cmpVal(a, b) {
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb))
    return na - nb;
  return strVal(a).localeCompare(strVal(b));
}
function evalCondition(expr, env) {
  const tokens = tokenize(expr);
  let pos = 0;
  const peek = () => tokens[pos];
  const primary = () => {
    var _a2;
    const tok = peek();
    if (!tok)
      return void 0;
    if (tok.t === "op" && tok.v === "(") {
      pos++;
      const v = orExpr();
      if (((_a2 = peek()) == null ? void 0 : _a2.v) === ")")
        pos++;
      return v;
    }
    if (tok.t === "id" && (tok.v === "not" || tok.v === "NOT")) {
      pos++;
      return !truthy(primary());
    }
    if (tok.t === "num") {
      pos++;
      return tok.n;
    }
    if (tok.t === "str") {
      pos++;
      return tok.v;
    }
    if (tok.t === "id") {
      pos++;
      const low = tok.v.toLowerCase();
      if (low === "true")
        return true;
      if (low === "false")
        return false;
      if (low === "none" || low === "null" || low === "nil")
        return void 0;
      return lookupVar(env, tok.v);
    }
    pos++;
    return void 0;
  };
  const comparison = () => {
    const left = primary();
    const tok = peek();
    if ((tok == null ? void 0 : tok.t) === "op" && ["==", "!=", "<", "<=", ">", ">="].includes(tok.v)) {
      pos++;
      const right = primary();
      switch (tok.v) {
        case "==":
          return eqVal(left, right);
        case "!=":
          return !eqVal(left, right);
        case "<":
          return cmpVal(left, right) < 0;
        case "<=":
          return cmpVal(left, right) <= 0;
        case ">":
          return cmpVal(left, right) > 0;
        default:
          return cmpVal(left, right) >= 0;
      }
    }
    return left;
  };
  const andExpr = () => {
    var _a2;
    let left = comparison();
    while (((_a2 = peek()) == null ? void 0 : _a2.t) === "id" && peek().v.toLowerCase() === "and") {
      pos++;
      const right = comparison();
      left = truthy(left) && truthy(right);
    }
    return left;
  };
  const orExpr = () => {
    var _a2;
    let left = andExpr();
    while (((_a2 = peek()) == null ? void 0 : _a2.t) === "id" && peek().v.toLowerCase() === "or") {
      pos++;
      const right = andExpr();
      left = truthy(left) || truthy(right);
    }
    return left;
  };
  try {
    return truthy(orExpr());
  } catch (e) {
    return false;
  }
}
function resolveConditional(name, arg, options, env) {
  const expr = (arg || options.expr || "").trim();
  if (name === "if")
    return expr ? evalCondition(expr, env) : false;
  const val = lookupVar(env, expr);
  let cond = val !== void 0 ? truthy(val) : expr ? evalCondition(`${expr} == true`, env) : false;
  if (!cond && expr) {
    const platform = lookupVar(env, "platform");
    const edition = lookupVar(env, "edition");
    cond = platform === expr || edition === expr || truthy(lookupVar(env, expr));
  }
  return cond;
}
function collectIndexTerms(noteText) {
  const re = /\{index\}`([^`\n]+)`/g;
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  let m;
  while (m = re.exec(noteText)) {
    if (noteText[m.index - 1] === "`")
      continue;
    const raw = m[1].trim();
    const lt = /^(.*?)\s*<([^<>]+)>\s*$/.exec(raw);
    const display = lt ? lt[1].trim() || lt[2].trim() : raw;
    const term = lt ? lt[2].trim() : raw;
    const key = term.toLowerCase();
    if (!term || seen.has(key))
      continue;
    seen.add(key);
    out.push({ term, display });
  }
  return out;
}
var SNIPPET_RE = /<!--\s*vaultline:snippet\s+([A-Za-z0-9_.:-]+)\s*-->([\s\S]*?)<!--\s*\/vaultline:snippet\s*-->/g;
function parseSnippets(text2) {
  const out = /* @__PURE__ */ new Map();
  let m;
  SNIPPET_RE.lastIndex = 0;
  while (m = SNIPPET_RE.exec(text2)) {
    if (!out.has(m[1]))
      out.set(m[1], m[2].trim());
  }
  return out;
}
var DIR_OPEN_RE = /^\s*(`{3,}|~{3,})\{([A-Za-z0-9_-]+)\}(?:[ \t]+(.*))?[ \t]*$/;
var FENCE_CLOSE_RE = /^\s*(`{3,}|~{3,})\s*$/;
function parseDirectiveFences(text2) {
  var _a2;
  const lines = text2.split(/\r?\n/);
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const open = DIR_OPEN_RE.exec(lines[i]);
    if (!open) {
      i++;
      continue;
    }
    const marker = open[1][0];
    const len = open[1].length;
    let j = i + 1;
    while (j < lines.length) {
      const close = FENCE_CLOSE_RE.exec(lines[j]);
      if (close && close[1][0] === marker && close[1].length >= len)
        break;
      j++;
    }
    const end = Math.min(j, lines.length - 1);
    const { options, body } = parseDirectiveOptions(lines.slice(i + 1, j).join("\n"));
    out.push({
      startLine: i,
      endLine: end,
      name: open[2].toLowerCase(),
      arg: ((_a2 = open[3]) != null ? _a2 : "").trim(),
      options,
      body
    });
    i = end + 1;
  }
  return out;
}

// src/vault.ts
var noteCache = /* @__PURE__ */ new Map();
var bibCache = /* @__PURE__ */ new Map();
var snippetCache = null;
async function readNote(app, path) {
  const cached = noteCache.get(path);
  if (cached !== void 0)
    return cached;
  const file = app.vault.getAbstractFileByPath(path);
  const text2 = file instanceof import_obsidian2.TFile ? await app.vault.cachedRead(file) : "";
  noteCache.set(path, text2);
  return text2;
}
async function readBib(app, path, sourcePath = "") {
  var _a2;
  if (!path)
    return /* @__PURE__ */ new Map();
  const key = `${path}\0${sourcePath}`;
  const cached = bibCache.get(key);
  if (cached)
    return cached;
  const file = (_a2 = app.metadataCache.getFirstLinkpathDest(path, sourcePath)) != null ? _a2 : app.vault.getAbstractFileByPath(path);
  const entries2 = file instanceof import_obsidian2.TFile ? parseBib(await app.vault.cachedRead(file)) : /* @__PURE__ */ new Map();
  bibCache.set(key, entries2);
  return entries2;
}
async function readEmbed(app, name, sourcePath = "") {
  var _a2;
  if (!name)
    return null;
  const dest = (_a2 = app.metadataCache.getFirstLinkpathDest(name, sourcePath)) != null ? _a2 : app.vault.getFiles().find((f) => f.name === name);
  if (!(dest instanceof import_obsidian2.TFile))
    return null;
  return app.vault.cachedRead(dest).catch(() => null);
}
async function loadSnippets(app) {
  if (snippetCache)
    return snippetCache;
  const map2 = /* @__PURE__ */ new Map();
  for (const file of app.vault.getMarkdownFiles()) {
    const text2 = await app.vault.cachedRead(file).catch(() => "");
    if (!text2.includes("vaultline:snippet"))
      continue;
    for (const [name, body] of parseSnippets(text2))
      if (!map2.has(name))
        map2.set(name, body);
  }
  snippetCache = map2;
  return map2;
}
function invalidateCaches(path) {
  if (!path) {
    noteCache.clear();
    bibCache.clear();
    snippetCache = null;
    return;
  }
  noteCache.delete(path);
  bibCache.clear();
  snippetCache = null;
}

// src/render/chips.ts
var CHIP_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;
var PLACEHOLDER_ALIAS_RE = /\{(page|pages|title|chapter|section|date|time|name)\}/g;
function applyChips(root) {
  const doc = ownerDoc(root);
  eachTextNode(root, (node) => {
    var _a2;
    const original = (_a2 = node.nodeValue) != null ? _a2 : "";
    if (!original.includes("{"))
      return;
    const chip = (body) => `<span class="vl-chip" title="build-time">{{ ${body} }}</span>`;
    const html = escapeHtml(original).replace(CHIP_RE, (_m, body) => chip(body)).replace(PLACEHOLDER_ALIAS_RE, (_m, name) => chip(name));
    if (html !== escapeHtml(original))
      replaceTextWithHtml(doc, node, html);
  });
}
function chipBlock(doc, name, argument) {
  const label = `{${name}}${argument ? " " + argument : ""}`;
  const el = makeEl(doc, "div", { class: "vl-chip vl-chip-block", title: "build-time" }, label);
  return el;
}

// src/render/directives.ts
var import_obsidian3 = require("obsidian");

// src/render/index-term.ts
function indexSlug(term) {
  return term.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
}
function indexTermNode(target, doc) {
  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  const display = m ? m[1].trim() || m[2].trim() : target;
  const term = m ? m[2].trim() : target;
  return makeEl(doc, "span", { class: "vl-index-mark", id: `vlidx-${indexSlug(term)}`, "data-term": term }, display);
}
function buildIndexListFromTerms(doc, terms) {
  if (!terms.length)
    return null;
  const sorted = [...terms].sort((a, b) => a.term.localeCompare(b.term));
  const list2 = makeEl(doc, "ul", { class: "vl-index-list" });
  for (const { term, display } of sorted) {
    const li = makeEl(doc, "li");
    li.appendChild(makeEl(doc, "span", { class: "vl-index-term" }, display));
    const refs = makeEl(doc, "span", { class: "vl-index-refs" });
    refs.appendChild(makeEl(doc, "a", { class: "vl-index-ref", href: `#vlidx-${indexSlug(term)}` }, "•"));
    li.appendChild(refs);
    list2.appendChild(li);
  }
  return list2;
}

// src/render/directives.ts
function render(ctx, target, markdown) {
  return import_obsidian3.MarkdownRenderer.render(ctx.app, markdown, target, ctx.sourcePath, ctx.component);
}
function sourceBlock(doc, name, arg) {
  const box = doc.createElement("div");
  box.className = "vl-source-directive";
  const label = doc.createElement("span");
  label.className = "vl-source-directive-name";
  label.textContent = `{${name}}`;
  box.appendChild(label);
  if (arg) {
    const value = doc.createElement("span");
    value.className = "vl-source-directive-arg";
    value.textContent = arg;
    box.appendChild(value);
  }
  const note = doc.createElement("span");
  note.className = "vl-source-directive-note";
  note.textContent = "раскрывается при сборке VaultLine";
  box.appendChild(note);
  return box;
}
async function renderFigure(ctx, req, target) {
  const doc = target.ownerDocument;
  const url = (req.arg || req.options.file || "").trim();
  const alt = req.options.alt || "";
  const caption = req.body.trim();
  const name = req.options.name || req.options.label || "";
  const align = req.options.align || "";
  const width = req.options.width || "";
  const figure = doc.createElement("figure");
  figure.className = "myst-figure" + (align ? ` align-${align}` : "");
  if (name)
    figure.id = name;
  const holder = doc.createElement("div");
  await render(ctx, holder, `![${alt}](${url})`);
  const img = holder.querySelector("img");
  if (img) {
    if (width)
      img.style.width = width;
    figure.appendChild(img);
  }
  if (caption) {
    const cap = doc.createElement("figcaption");
    cap.textContent = caption;
    figure.appendChild(cap);
  }
  target.appendChild(figure);
}
async function renderBibliography(ctx, req, target) {
  const doc = target.ownerDocument;
  const path = (req.arg || req.options.path || req.options.file || ctx.bibPath || "").trim();
  const text2 = path ? await ctx.readFile(path) : null;
  if (text2 == null) {
    target.appendChild(chipBlock(doc, "bibliography", path));
    return;
  }
  const style = (req.options.style || ctx.cslStyle || "numeric").toLowerCase();
  const state = {
    style: style.startsWith("author") ? "author-date" : "numeric",
    entries: parseBib(text2),
    order: new Map(ctx.citedKeys.map((k, i) => [k, i + 1]))
  };
  const keys = ctx.citedKeys.length ? ctx.citedKeys : [...state.entries.keys()];
  const list2 = buildBibliography(state, keys, doc);
  if (list2)
    target.appendChild(list2);
  else
    target.appendChild(chipBlock(doc, "bibliography", path));
}
function renderIndex(ctx, target) {
  const list2 = buildIndexListFromTerms(target.ownerDocument, collectIndexTerms(ctx.noteText));
  if (list2)
    target.appendChild(list2);
}
async function renderDirective(ctx, req, target) {
  const doc = target.ownerDocument;
  const { name, arg, options, body } = req;
  if (name === "math") {
    await render(ctx, target, `$$
${body.trim()}
$$`);
    return;
  }
  if (ADMONITION_NAMES.has(name)) {
    const type = admonitionType(name, options);
    const title = admonitionTitle(name, arg);
    const head = title ? `> [!${type}] ${title}
` : `> [!${type}]
`;
    await render(ctx, target, head + quoteMarkdown(body));
    return;
  }
  if (name === "only" || name === "if") {
    if (!resolveConditional(name, arg, options, ctx.env) && ctx.mode === "reading")
      return;
    if (body.trim())
      await render(ctx, target, body);
    return;
  }
  if (name === "table" || name === "list-table") {
    const caption = (arg || options.caption || "").trim();
    const decl = options.name ? `{#tbl:${options.name}}` : "";
    const capLine = `${caption} ${decl}`.trim();
    let md = body;
    if (name === "list-table") {
      const table2 = listTableToMarkdown(body, Number(options["header-rows"] || 0));
      if (!table2) {
        target.appendChild(chipBlock(doc, name, arg));
        return;
      }
      md = table2;
    }
    await render(ctx, target, (capLine ? capLine + "\n\n" : "") + md);
    return;
  }
  if (name === "code-block" || name === "code" || name === "code-cell") {
    const lang = (arg || options.language || "text").trim();
    const caption = (options.caption || "").trim();
    const decl = options.name ? `{#lst:${options.name}}` : "";
    const capLine = `${caption} ${decl}`.trim();
    const md = (capLine ? capLine + "\n\n" : "") + "```" + lang + "\n" + body.replace(/\n$/, "") + "\n```";
    await render(ctx, target, md);
    return;
  }
  if (name === "figure" || name === "image") {
    await renderFigure(ctx, req, target);
    return;
  }
  if (name === "glossary") {
    const dl = doc.createElement("dl");
    dl.className = "myst-glossary";
    for (const { term, defs } of glossaryEntries(body)) {
      const dt = doc.createElement("dt");
      dt.textContent = term;
      dl.appendChild(dt);
      const dd = doc.createElement("dd");
      dd.textContent = defs.join(" ");
      dl.appendChild(dd);
    }
    target.appendChild(dl);
    return;
  }
  if (name === "appendix") {
    const section = doc.createElement("section");
    section.className = "myst-appendix";
    const heading2 = doc.createElement("h1");
    heading2.textContent = arg ? `Приложение ${arg}` : "Приложение";
    section.appendChild(heading2);
    target.appendChild(section);
    if (body.trim())
      await render(ctx, section, body);
    return;
  }
  if (name === "review-comment") {
    if (ctx.mode === "reading")
      return;
    const box = doc.createElement("div");
    box.className = "myst-review-comment";
    if (arg.trim()) {
      const title = doc.createElement("div");
      title.className = "myst-review-comment-author";
      title.textContent = `Рецензия: ${arg.trim()}`;
      box.appendChild(title);
    }
    target.appendChild(box);
    if (body.trim())
      await render(ctx, box, body);
    return;
  }
  if (name === "include" || name === "literalinclude") {
    const file = (arg || options.file || "").trim();
    const raw = file ? await ctx.readFile(file) : null;
    if (raw == null) {
      target.appendChild(chipBlock(doc, name, file));
      return;
    }
    const content = raw.replace(/\r\n?/g, "\n").replace(/^\n+/, "").replace(/\n+$/, "");
    if (name === "literalinclude") {
      const lang = (options.language || "text").trim();
      await render(ctx, target, "```" + lang + "\n" + content + "\n```");
    } else {
      await render(ctx, target, content);
    }
    return;
  }
  if (name === "index") {
    renderIndex(ctx, target);
    return;
  }
  if (name === "bibliography") {
    await renderBibliography(ctx, req, target);
    return;
  }
  target.appendChild(sourceBlock(doc, name, arg));
}

// src/render/blocks.ts
var OPEN_RE = /^(:{3,})\s*(\S.*)?$/;
var CLOSE_RE = /^(:{3,})\s*$/;
var PAGE_BREAK_RE = /^\/\/\/$/;
function isPageBreakText(text2) {
  return PAGE_BREAK_RE.test(text2.trim());
}
function isElement(node) {
  return node.nodeType === 1;
}
function directText(el) {
  var _a2;
  return ((_a2 = el.textContent) != null ? _a2 : "").trim();
}
function openerInfo(node) {
  if (!isElement(node))
    return null;
  const text2 = directText(node);
  const m = OPEN_RE.exec(text2);
  if (!m || !m[2])
    return null;
  const parsed = parseFenceInfo(m[2]);
  return { colons: m[1].length, ...parsed };
}
function closerColons(node) {
  if (!isElement(node))
    return 0;
  const m = CLOSE_RE.exec(directText(node));
  return m ? m[1].length : 0;
}
function parseFenceInfo(info) {
  const t = (info || "").trim();
  let classes = [];
  let id = null;
  let arg = "";
  let body = t;
  const braces = /^\{([^}]*)\}\s*(.*)$/.exec(t);
  if (braces) {
    body = braces[1];
    arg = braces[2].trim();
  }
  for (const tok of body.split(/\s+/)) {
    if (!tok)
      continue;
    if (tok.startsWith("#"))
      id = tok.slice(1);
    else if (tok.startsWith("."))
      classes.push(tok.slice(1));
    else
      classes.push(tok);
  }
  if (classes.length === 1 && classes[0] === "div") {
    classes = arg.split(/\s+/).filter(Boolean);
    arg = "";
  }
  return { classes, id, arg };
}
function applyPageBreaks(root) {
  var _a2, _b;
  const doc = (_a2 = root.ownerDocument) != null ? _a2 : root;
  for (const el of queryAll(root, "p")) {
    if (!isPageBreakText((_b = el.textContent) != null ? _b : ""))
      continue;
    const div = doc.createElement("div");
    div.className = "vl-pagebreak";
    div.textContent = "разрыв страницы";
    el.replaceWith(div);
  }
}
function applyFenceClasses(div, info) {
  const classes = info.classes.length ? info.classes : [];
  const mapped = classes.map(
    (c) => c === "grid" ? "vl-grid" : c === "grid-item" ? "vl-grid-item" : c === "page-break" ? "vl-pagebreak" : c
  );
  div.className = mapped.join(" ");
  if (info.id)
    div.id = info.id;
  if (classes.includes("grid")) {
    const cols = parseInt(info.arg, 10);
    div.style.setProperty("--vl-cols", String(Number.isFinite(cols) && cols > 0 ? cols : 2));
  }
}
function applyFencedDivs(root) {
  var _a2;
  const container = root;
  const nodes = Array.from(container.childNodes);
  const out = [];
  let i = 0;
  while (i < nodes.length) {
    const info = openerInfo(nodes[i]);
    if (!info) {
      out.push(nodes[i]);
      i++;
      continue;
    }
    const doc = container.ownerDocument;
    const inner = [];
    let depth = 1;
    let j = i + 1;
    while (j < nodes.length) {
      const o = openerInfo(nodes[j]);
      const c = closerColons(nodes[j]);
      if (o && o.colons >= info.colons)
        depth++;
      else if (c >= info.colons) {
        depth--;
        if (depth === 0) {
          j++;
          break;
        }
      }
      inner.push(nodes[j]);
      j++;
    }
    const div = doc.createElement("div");
    applyFenceClasses(div, info);
    for (const ch of inner)
      div.appendChild(ch);
    if (div.classList.contains("vl-pagebreak") && !((_a2 = div.textContent) != null ? _a2 : "").trim()) {
      div.textContent = "разрыв страницы";
    }
    applyFencedDivs(div);
    out.push(div);
    i = j;
  }
  while (container.firstChild)
    container.removeChild(container.firstChild);
  for (const n of out)
    container.appendChild(n);
}
function applyMultiColumnCallouts(root) {
  var _a2;
  const doc = (_a2 = root.ownerDocument) != null ? _a2 : root;
  for (const callout of queryAll(root, '.callout[data-callout="multi-column"]')) {
    const nested = Array.from(callout.querySelectorAll(".callout"));
    if (nested.length === 0)
      continue;
    const grid = doc.createElement("div");
    grid.className = "vl-grid";
    grid.style.setProperty("--vl-cols", String(nested.length));
    for (const child of nested) {
      const item = doc.createElement("div");
      item.className = "vl-grid-item";
      item.appendChild(child);
      grid.appendChild(item);
    }
    callout.replaceWith(grid);
  }
}
function restoreCodeBlocks(root, fences, lineStart, lineEnd2) {
  const inSection = fences.filter((f) => f.endLine >= lineStart && f.startLine <= lineEnd2);
  if (!inSection.length)
    return 0;
  const pres = queryAll(root, "pre");
  let restored = 0;
  inSection.forEach((fence2, idx) => {
    var _a2;
    const pre = pres[idx];
    if (!pre || !fence2.content.includes("%%"))
      return;
    const code2 = pre.querySelector("code");
    if (!code2)
      return;
    if (((_a2 = code2.textContent) != null ? _a2 : "") === fence2.content)
      return;
    code2.textContent = fence2.content;
    restored++;
  });
  return restored;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/common/utils.mjs
var utils_exports = {};
__export(utils_exports, {
  arrayReplaceAt: () => arrayReplaceAt,
  asciiTrim: () => asciiTrim,
  assign: () => assign,
  escapeHtml: () => escapeHtml2,
  escapeRE: () => escapeRE,
  fromCodePoint: () => fromCodePoint2,
  has: () => has,
  isMdAsciiPunct: () => isMdAsciiPunct,
  isPunctChar: () => isPunctChar,
  isPunctCharCode: () => isPunctCharCode,
  isSpace: () => isSpace,
  isString: () => isString,
  isValidEntityCode: () => isValidEntityCode,
  isWhiteSpace: () => isWhiteSpace,
  lib: () => lib,
  normalizeReference: () => normalizeReference,
  unescapeAll: () => unescapeAll,
  unescapeMd: () => unescapeMd
});

// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/index.mjs
var mdurl_exports = {};
__export(mdurl_exports, {
  decode: () => decode_default,
  encode: () => encode_default,
  format: () => format,
  parse: () => parse_default
});

// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/lib/decode.mjs
var decodeCache = {};
function getDecodeCache(exclude) {
  let cache = decodeCache[exclude];
  if (cache) {
    return cache;
  }
  cache = decodeCache[exclude] = [];
  for (let i = 0; i < 128; i++) {
    const ch = String.fromCharCode(i);
    cache.push(ch);
  }
  for (let i = 0; i < exclude.length; i++) {
    const ch = exclude.charCodeAt(i);
    cache[ch] = "%" + ("0" + ch.toString(16).toUpperCase()).slice(-2);
  }
  return cache;
}
function decode(string, exclude) {
  if (typeof exclude !== "string") {
    exclude = decode.defaultChars;
  }
  const cache = getDecodeCache(exclude);
  return string.replace(/(%[a-f0-9]{2})+/gi, function(seq) {
    let result = "";
    for (let i = 0, l = seq.length; i < l; i += 3) {
      const b1 = parseInt(seq.slice(i + 1, i + 3), 16);
      if (b1 < 128) {
        result += cache[b1];
        continue;
      }
      if ((b1 & 224) === 192 && i + 3 < l) {
        const b2 = parseInt(seq.slice(i + 4, i + 6), 16);
        if ((b2 & 192) === 128) {
          const chr = b1 << 6 & 1984 | b2 & 63;
          if (chr < 128) {
            result += "��";
          } else {
            result += String.fromCharCode(chr);
          }
          i += 3;
          continue;
        }
      }
      if ((b1 & 240) === 224 && i + 6 < l) {
        const b2 = parseInt(seq.slice(i + 4, i + 6), 16);
        const b3 = parseInt(seq.slice(i + 7, i + 9), 16);
        if ((b2 & 192) === 128 && (b3 & 192) === 128) {
          const chr = b1 << 12 & 61440 | b2 << 6 & 4032 | b3 & 63;
          if (chr < 2048 || chr >= 55296 && chr <= 57343) {
            result += "���";
          } else {
            result += String.fromCharCode(chr);
          }
          i += 6;
          continue;
        }
      }
      if ((b1 & 248) === 240 && i + 9 < l) {
        const b2 = parseInt(seq.slice(i + 4, i + 6), 16);
        const b3 = parseInt(seq.slice(i + 7, i + 9), 16);
        const b4 = parseInt(seq.slice(i + 10, i + 12), 16);
        if ((b2 & 192) === 128 && (b3 & 192) === 128 && (b4 & 192) === 128) {
          let chr = b1 << 18 & 1835008 | b2 << 12 & 258048 | b3 << 6 & 4032 | b4 & 63;
          if (chr < 65536 || chr > 1114111) {
            result += "����";
          } else {
            chr -= 65536;
            result += String.fromCharCode(55296 + (chr >> 10), 56320 + (chr & 1023));
          }
          i += 9;
          continue;
        }
      }
      result += "�";
    }
    return result;
  });
}
decode.defaultChars = ";/?:@&=+$,#";
decode.componentChars = "";
var decode_default = decode;

// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/lib/encode.mjs
var encodeCache = {};
function getEncodeCache(exclude) {
  let cache = encodeCache[exclude];
  if (cache) {
    return cache;
  }
  cache = encodeCache[exclude] = [];
  for (let i = 0; i < 128; i++) {
    const ch = String.fromCharCode(i);
    if (/^[0-9a-z]$/i.test(ch)) {
      cache.push(ch);
    } else {
      cache.push("%" + ("0" + i.toString(16).toUpperCase()).slice(-2));
    }
  }
  for (let i = 0; i < exclude.length; i++) {
    cache[exclude.charCodeAt(i)] = exclude[i];
  }
  return cache;
}
function encode(string, exclude, keepEscaped) {
  if (typeof exclude !== "string") {
    keepEscaped = exclude;
    exclude = encode.defaultChars;
  }
  if (typeof keepEscaped === "undefined") {
    keepEscaped = true;
  }
  const cache = getEncodeCache(exclude);
  let result = "";
  for (let i = 0, l = string.length; i < l; i++) {
    const code2 = string.charCodeAt(i);
    if (keepEscaped && code2 === 37 && i + 2 < l) {
      if (/^[0-9a-f]{2}$/i.test(string.slice(i + 1, i + 3))) {
        result += string.slice(i, i + 3);
        i += 2;
        continue;
      }
    }
    if (code2 < 128) {
      result += cache[code2];
      continue;
    }
    if (code2 >= 55296 && code2 <= 57343) {
      if (code2 >= 55296 && code2 <= 56319 && i + 1 < l) {
        const nextCode = string.charCodeAt(i + 1);
        if (nextCode >= 56320 && nextCode <= 57343) {
          result += encodeURIComponent(string[i] + string[i + 1]);
          i++;
          continue;
        }
      }
      result += "%EF%BF%BD";
      continue;
    }
    result += encodeURIComponent(string[i]);
  }
  return result;
}
encode.defaultChars = ";/?:@&=+$,-_.!~*'()#";
encode.componentChars = "-_.!~*'()";
var encode_default = encode;

// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/lib/format.mjs
function format(url) {
  let result = "";
  result += url.protocol || "";
  result += url.slashes ? "//" : "";
  result += url.auth ? url.auth + "@" : "";
  if (url.hostname && url.hostname.indexOf(":") !== -1) {
    result += "[" + url.hostname + "]";
  } else {
    result += url.hostname || "";
  }
  result += url.port ? ":" + url.port : "";
  result += url.pathname || "";
  result += url.search || "";
  result += url.hash || "";
  return result;
}

// node_modules/.pnpm/mdurl@2.1.0/node_modules/mdurl/lib/parse.mjs
function Url() {
  this.protocol = null;
  this.slashes = null;
  this.auth = null;
  this.port = null;
  this.hostname = null;
  this.hash = null;
  this.search = null;
  this.pathname = null;
}
var protocolPattern = /^([a-z0-9.+-]+:)/i;
var portPattern = /:[0-9]*$/;
var simplePathPattern = /^(\/\/?(?!\/)[^\?\s]*)(\?[^\s]*)?$/;
var delims = ["<", ">", '"', "`", " ", "\r", "\n", "	"];
var unwise = ["{", "}", "|", "\\", "^", "`"].concat(delims);
var autoEscape = ["'"].concat(unwise);
var nonHostChars = ["%", "/", "?", ";", "#"].concat(autoEscape);
var hostEndingChars = ["/", "?", "#"];
var hostnameMaxLen = 255;
var hostnamePartPattern = /^[+a-z0-9A-Z_-]{0,63}$/;
var hostnamePartStart = /^([+a-z0-9A-Z_-]{0,63})(.*)$/;
var hostlessProtocol = {
  javascript: true,
  "javascript:": true
};
var slashedProtocol = {
  http: true,
  https: true,
  ftp: true,
  gopher: true,
  file: true,
  "http:": true,
  "https:": true,
  "ftp:": true,
  "gopher:": true,
  "file:": true
};
function urlParse(url, slashesDenoteHost) {
  if (url && url instanceof Url)
    return url;
  const u = new Url();
  u.parse(url, slashesDenoteHost);
  return u;
}
Url.prototype.parse = function(url, slashesDenoteHost) {
  let lowerProto, hec, slashes;
  let rest = url;
  rest = rest.trim();
  if (!slashesDenoteHost && url.split("#").length === 1) {
    const simplePath = simplePathPattern.exec(rest);
    if (simplePath) {
      this.pathname = simplePath[1];
      if (simplePath[2]) {
        this.search = simplePath[2];
      }
      return this;
    }
  }
  let proto = protocolPattern.exec(rest);
  if (proto) {
    proto = proto[0];
    lowerProto = proto.toLowerCase();
    this.protocol = proto;
    rest = rest.substr(proto.length);
  }
  if (slashesDenoteHost || proto || rest.match(/^\/\/[^@\/]+@[^@\/]+/)) {
    slashes = rest.substr(0, 2) === "//";
    if (slashes && !(proto && hostlessProtocol[proto])) {
      rest = rest.substr(2);
      this.slashes = true;
    }
  }
  if (!hostlessProtocol[proto] && (slashes || proto && !slashedProtocol[proto])) {
    let hostEnd = -1;
    for (let i = 0; i < hostEndingChars.length; i++) {
      hec = rest.indexOf(hostEndingChars[i]);
      if (hec !== -1 && (hostEnd === -1 || hec < hostEnd)) {
        hostEnd = hec;
      }
    }
    let auth, atSign;
    if (hostEnd === -1) {
      atSign = rest.lastIndexOf("@");
    } else {
      atSign = rest.lastIndexOf("@", hostEnd);
    }
    if (atSign !== -1) {
      auth = rest.slice(0, atSign);
      rest = rest.slice(atSign + 1);
      this.auth = auth;
    }
    hostEnd = -1;
    for (let i = 0; i < nonHostChars.length; i++) {
      hec = rest.indexOf(nonHostChars[i]);
      if (hec !== -1 && (hostEnd === -1 || hec < hostEnd)) {
        hostEnd = hec;
      }
    }
    if (hostEnd === -1) {
      hostEnd = rest.length;
    }
    if (rest[hostEnd - 1] === ":") {
      hostEnd--;
    }
    const host = rest.slice(0, hostEnd);
    rest = rest.slice(hostEnd);
    this.parseHost(host);
    this.hostname = this.hostname || "";
    const ipv6Hostname = this.hostname[0] === "[" && this.hostname[this.hostname.length - 1] === "]";
    if (!ipv6Hostname) {
      const hostparts = this.hostname.split(/\./);
      for (let i = 0, l = hostparts.length; i < l; i++) {
        const part = hostparts[i];
        if (!part) {
          continue;
        }
        if (!part.match(hostnamePartPattern)) {
          let newpart = "";
          for (let j = 0, k = part.length; j < k; j++) {
            if (part.charCodeAt(j) > 127) {
              newpart += "x";
            } else {
              newpart += part[j];
            }
          }
          if (!newpart.match(hostnamePartPattern)) {
            const validParts = hostparts.slice(0, i);
            const notHost = hostparts.slice(i + 1);
            const bit = part.match(hostnamePartStart);
            if (bit) {
              validParts.push(bit[1]);
              notHost.unshift(bit[2]);
            }
            if (notHost.length) {
              rest = notHost.join(".") + rest;
            }
            this.hostname = validParts.join(".");
            break;
          }
        }
      }
    }
    if (this.hostname.length > hostnameMaxLen) {
      this.hostname = "";
    }
    if (ipv6Hostname) {
      this.hostname = this.hostname.substr(1, this.hostname.length - 2);
    }
  }
  const hash = rest.indexOf("#");
  if (hash !== -1) {
    this.hash = rest.substr(hash);
    rest = rest.slice(0, hash);
  }
  const qm = rest.indexOf("?");
  if (qm !== -1) {
    this.search = rest.substr(qm);
    rest = rest.slice(0, qm);
  }
  if (rest) {
    this.pathname = rest;
  }
  if (slashedProtocol[lowerProto] && this.hostname && !this.pathname) {
    this.pathname = "";
  }
  return this;
};
Url.prototype.parseHost = function(host) {
  let port = portPattern.exec(host);
  if (port) {
    port = port[0];
    if (port !== ":") {
      this.port = port.substr(1);
    }
    host = host.substr(0, host.length - port.length);
  }
  if (host) {
    this.hostname = host;
  }
};
var parse_default = urlParse;

// node_modules/.pnpm/uc.micro@2.1.0/node_modules/uc.micro/index.mjs
var uc_exports = {};
__export(uc_exports, {
  Any: () => regex_default,
  Cc: () => regex_default2,
  Cf: () => regex_default3,
  P: () => regex_default4,
  S: () => regex_default5,
  Z: () => regex_default6
});

// node_modules/.pnpm/uc.micro@2.1.0/node_modules/uc.micro/properties/Any/regex.mjs
var regex_default = /[\0-\uD7FF\uE000-\uFFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;

// node_modules/.pnpm/uc.micro@2.1.0/node_modules/uc.micro/categories/Cc/regex.mjs
var regex_default2 = /[\0-\x1F\x7F-\x9F]/;

// node_modules/.pnpm/uc.micro@2.1.0/node_modules/uc.micro/categories/Cf/regex.mjs
var regex_default3 = /[\xAD\u0600-\u0605\u061C\u06DD\u070F\u0890\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB]|\uD804[\uDCBD\uDCCD]|\uD80D[\uDC30-\uDC3F]|\uD82F[\uDCA0-\uDCA3]|\uD834[\uDD73-\uDD7A]|\uDB40[\uDC01\uDC20-\uDC7F]/;

// node_modules/.pnpm/uc.micro@2.1.0/node_modules/uc.micro/categories/P/regex.mjs
var regex_default4 = /[!-#%-\*,-\/:;\?@\[-\]_\{\}\xA1\xA7\xAB\xB6\xB7\xBB\xBF\u037E\u0387\u055A-\u055F\u0589\u058A\u05BE\u05C0\u05C3\u05C6\u05F3\u05F4\u0609\u060A\u060C\u060D\u061B\u061D-\u061F\u066A-\u066D\u06D4\u0700-\u070D\u07F7-\u07F9\u0830-\u083E\u085E\u0964\u0965\u0970\u09FD\u0A76\u0AF0\u0C77\u0C84\u0DF4\u0E4F\u0E5A\u0E5B\u0F04-\u0F12\u0F14\u0F3A-\u0F3D\u0F85\u0FD0-\u0FD4\u0FD9\u0FDA\u104A-\u104F\u10FB\u1360-\u1368\u1400\u166E\u169B\u169C\u16EB-\u16ED\u1735\u1736\u17D4-\u17D6\u17D8-\u17DA\u1800-\u180A\u1944\u1945\u1A1E\u1A1F\u1AA0-\u1AA6\u1AA8-\u1AAD\u1B5A-\u1B60\u1B7D\u1B7E\u1BFC-\u1BFF\u1C3B-\u1C3F\u1C7E\u1C7F\u1CC0-\u1CC7\u1CD3\u2010-\u2027\u2030-\u2043\u2045-\u2051\u2053-\u205E\u207D\u207E\u208D\u208E\u2308-\u230B\u2329\u232A\u2768-\u2775\u27C5\u27C6\u27E6-\u27EF\u2983-\u2998\u29D8-\u29DB\u29FC\u29FD\u2CF9-\u2CFC\u2CFE\u2CFF\u2D70\u2E00-\u2E2E\u2E30-\u2E4F\u2E52-\u2E5D\u3001-\u3003\u3008-\u3011\u3014-\u301F\u3030\u303D\u30A0\u30FB\uA4FE\uA4FF\uA60D-\uA60F\uA673\uA67E\uA6F2-\uA6F7\uA874-\uA877\uA8CE\uA8CF\uA8F8-\uA8FA\uA8FC\uA92E\uA92F\uA95F\uA9C1-\uA9CD\uA9DE\uA9DF\uAA5C-\uAA5F\uAADE\uAADF\uAAF0\uAAF1\uABEB\uFD3E\uFD3F\uFE10-\uFE19\uFE30-\uFE52\uFE54-\uFE61\uFE63\uFE68\uFE6A\uFE6B\uFF01-\uFF03\uFF05-\uFF0A\uFF0C-\uFF0F\uFF1A\uFF1B\uFF1F\uFF20\uFF3B-\uFF3D\uFF3F\uFF5B\uFF5D\uFF5F-\uFF65]|\uD800[\uDD00-\uDD02\uDF9F\uDFD0]|\uD801\uDD6F|\uD802[\uDC57\uDD1F\uDD3F\uDE50-\uDE58\uDE7F\uDEF0-\uDEF6\uDF39-\uDF3F\uDF99-\uDF9C]|\uD803[\uDEAD\uDF55-\uDF59\uDF86-\uDF89]|\uD804[\uDC47-\uDC4D\uDCBB\uDCBC\uDCBE-\uDCC1\uDD40-\uDD43\uDD74\uDD75\uDDC5-\uDDC8\uDDCD\uDDDB\uDDDD-\uDDDF\uDE38-\uDE3D\uDEA9]|\uD805[\uDC4B-\uDC4F\uDC5A\uDC5B\uDC5D\uDCC6\uDDC1-\uDDD7\uDE41-\uDE43\uDE60-\uDE6C\uDEB9\uDF3C-\uDF3E]|\uD806[\uDC3B\uDD44-\uDD46\uDDE2\uDE3F-\uDE46\uDE9A-\uDE9C\uDE9E-\uDEA2\uDF00-\uDF09]|\uD807[\uDC41-\uDC45\uDC70\uDC71\uDEF7\uDEF8\uDF43-\uDF4F\uDFFF]|\uD809[\uDC70-\uDC74]|\uD80B[\uDFF1\uDFF2]|\uD81A[\uDE6E\uDE6F\uDEF5\uDF37-\uDF3B\uDF44]|\uD81B[\uDE97-\uDE9A\uDFE2]|\uD82F\uDC9F|\uD836[\uDE87-\uDE8B]|\uD83A[\uDD5E\uDD5F]/;

// node_modules/.pnpm/uc.micro@2.1.0/node_modules/uc.micro/categories/S/regex.mjs
var regex_default5 = /[\$\+<->\^`\|~\xA2-\xA6\xA8\xA9\xAC\xAE-\xB1\xB4\xB8\xD7\xF7\u02C2-\u02C5\u02D2-\u02DF\u02E5-\u02EB\u02ED\u02EF-\u02FF\u0375\u0384\u0385\u03F6\u0482\u058D-\u058F\u0606-\u0608\u060B\u060E\u060F\u06DE\u06E9\u06FD\u06FE\u07F6\u07FE\u07FF\u0888\u09F2\u09F3\u09FA\u09FB\u0AF1\u0B70\u0BF3-\u0BFA\u0C7F\u0D4F\u0D79\u0E3F\u0F01-\u0F03\u0F13\u0F15-\u0F17\u0F1A-\u0F1F\u0F34\u0F36\u0F38\u0FBE-\u0FC5\u0FC7-\u0FCC\u0FCE\u0FCF\u0FD5-\u0FD8\u109E\u109F\u1390-\u1399\u166D\u17DB\u1940\u19DE-\u19FF\u1B61-\u1B6A\u1B74-\u1B7C\u1FBD\u1FBF-\u1FC1\u1FCD-\u1FCF\u1FDD-\u1FDF\u1FED-\u1FEF\u1FFD\u1FFE\u2044\u2052\u207A-\u207C\u208A-\u208C\u20A0-\u20C0\u2100\u2101\u2103-\u2106\u2108\u2109\u2114\u2116-\u2118\u211E-\u2123\u2125\u2127\u2129\u212E\u213A\u213B\u2140-\u2144\u214A-\u214D\u214F\u218A\u218B\u2190-\u2307\u230C-\u2328\u232B-\u2426\u2440-\u244A\u249C-\u24E9\u2500-\u2767\u2794-\u27C4\u27C7-\u27E5\u27F0-\u2982\u2999-\u29D7\u29DC-\u29FB\u29FE-\u2B73\u2B76-\u2B95\u2B97-\u2BFF\u2CE5-\u2CEA\u2E50\u2E51\u2E80-\u2E99\u2E9B-\u2EF3\u2F00-\u2FD5\u2FF0-\u2FFF\u3004\u3012\u3013\u3020\u3036\u3037\u303E\u303F\u309B\u309C\u3190\u3191\u3196-\u319F\u31C0-\u31E3\u31EF\u3200-\u321E\u322A-\u3247\u3250\u3260-\u327F\u328A-\u32B0\u32C0-\u33FF\u4DC0-\u4DFF\uA490-\uA4C6\uA700-\uA716\uA720\uA721\uA789\uA78A\uA828-\uA82B\uA836-\uA839\uAA77-\uAA79\uAB5B\uAB6A\uAB6B\uFB29\uFBB2-\uFBC2\uFD40-\uFD4F\uFDCF\uFDFC-\uFDFF\uFE62\uFE64-\uFE66\uFE69\uFF04\uFF0B\uFF1C-\uFF1E\uFF3E\uFF40\uFF5C\uFF5E\uFFE0-\uFFE6\uFFE8-\uFFEE\uFFFC\uFFFD]|\uD800[\uDD37-\uDD3F\uDD79-\uDD89\uDD8C-\uDD8E\uDD90-\uDD9C\uDDA0\uDDD0-\uDDFC]|\uD802[\uDC77\uDC78\uDEC8]|\uD805\uDF3F|\uD807[\uDFD5-\uDFF1]|\uD81A[\uDF3C-\uDF3F\uDF45]|\uD82F\uDC9C|\uD833[\uDF50-\uDFC3]|\uD834[\uDC00-\uDCF5\uDD00-\uDD26\uDD29-\uDD64\uDD6A-\uDD6C\uDD83\uDD84\uDD8C-\uDDA9\uDDAE-\uDDEA\uDE00-\uDE41\uDE45\uDF00-\uDF56]|\uD835[\uDEC1\uDEDB\uDEFB\uDF15\uDF35\uDF4F\uDF6F\uDF89\uDFA9\uDFC3]|\uD836[\uDC00-\uDDFF\uDE37-\uDE3A\uDE6D-\uDE74\uDE76-\uDE83\uDE85\uDE86]|\uD838[\uDD4F\uDEFF]|\uD83B[\uDCAC\uDCB0\uDD2E\uDEF0\uDEF1]|\uD83C[\uDC00-\uDC2B\uDC30-\uDC93\uDCA0-\uDCAE\uDCB1-\uDCBF\uDCC1-\uDCCF\uDCD1-\uDCF5\uDD0D-\uDDAD\uDDE6-\uDE02\uDE10-\uDE3B\uDE40-\uDE48\uDE50\uDE51\uDE60-\uDE65\uDF00-\uDFFF]|\uD83D[\uDC00-\uDED7\uDEDC-\uDEEC\uDEF0-\uDEFC\uDF00-\uDF76\uDF7B-\uDFD9\uDFE0-\uDFEB\uDFF0]|\uD83E[\uDC00-\uDC0B\uDC10-\uDC47\uDC50-\uDC59\uDC60-\uDC87\uDC90-\uDCAD\uDCB0\uDCB1\uDD00-\uDE53\uDE60-\uDE6D\uDE70-\uDE7C\uDE80-\uDE88\uDE90-\uDEBD\uDEBF-\uDEC5\uDECE-\uDEDB\uDEE0-\uDEE8\uDEF0-\uDEF8\uDF00-\uDF92\uDF94-\uDFCA]/;

// node_modules/.pnpm/uc.micro@2.1.0/node_modules/uc.micro/categories/Z/regex.mjs
var regex_default6 = /[ \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/;

// node_modules/.pnpm/entities@4.5.0/node_modules/entities/lib/esm/generated/decode-data-html.js
var decode_data_html_default = new Uint16Array(
  // prettier-ignore
  'ᵁ<Õıʊҝջאٵ۞ޢߖࠏ੊ઑඡ๭༉༦჊ረዡᐕᒝᓃᓟᔥ\0\0\0\0\0\0ᕫᛍᦍᰒᷝ὾⁠↰⊍⏀⏻⑂⠤⤒ⴈ⹈⿎〖㊺㘹㞬㣾㨨㩱㫠㬮ࠀEMabcfglmnoprstu\\bfms¦³¹ÈÏlig耻Æ䃆P耻&䀦cute耻Á䃁reve;䄂Āiyx}rc耻Â䃂;䐐r;쀀𝔄rave耻À䃀pha;䎑acr;䄀d;橓Āgp¡on;䄄f;쀀𝔸plyFunction;恡ing耻Å䃅Ācs¾Ãr;쀀𝒜ign;扔ilde耻Ã䃃ml耻Ä䃄ЀaceforsuåûþėĜĢħĪĀcrêòkslash;或Ŷöø;櫧ed;挆y;䐑ƀcrtąċĔause;戵noullis;愬a;䎒r;쀀𝔅pf;쀀𝔹eve;䋘còēmpeq;扎܀HOacdefhilorsuōőŖƀƞƢƵƷƺǜȕɳɸɾcy;䐧PY耻©䂩ƀcpyŝŢźute;䄆Ā;iŧŨ拒talDifferentialD;慅leys;愭ȀaeioƉƎƔƘron;䄌dil耻Ç䃇rc;䄈nint;戰ot;䄊ĀdnƧƭilla;䂸terDot;䂷òſi;䎧rcleȀDMPTǇǋǑǖot;抙inus;抖lus;投imes;抗oĀcsǢǸkwiseContourIntegral;戲eCurlyĀDQȃȏoubleQuote;思uote;怙ȀlnpuȞȨɇɕonĀ;eȥȦ户;橴ƀgitȯȶȺruent;扡nt;戯ourIntegral;戮ĀfrɌɎ;愂oduct;成nterClockwiseContourIntegral;戳oss;樯cr;쀀𝒞pĀ;Cʄʅ拓ap;才րDJSZacefiosʠʬʰʴʸˋ˗ˡ˦̳ҍĀ;oŹʥtrahd;椑cy;䐂cy;䐅cy;䐏ƀgrsʿ˄ˇger;怡r;憡hv;櫤Āayː˕ron;䄎;䐔lĀ;t˝˞戇a;䎔r;쀀𝔇Āaf˫̧Ācm˰̢riticalȀADGT̖̜̀̆cute;䂴oŴ̋̍;䋙bleAcute;䋝rave;䁠ilde;䋜ond;拄ferentialD;慆Ѱ̽\0\0\0͔͂\0Ѕf;쀀𝔻ƀ;DE͈͉͍䂨ot;惜qual;扐blèCDLRUVͣͲ΂ϏϢϸontourIntegraìȹoɴ͹\0\0ͻ»͉nArrow;懓Āeo·ΤftƀARTΐΖΡrrow;懐ightArrow;懔eåˊngĀLRΫτeftĀARγιrrow;柸ightArrow;柺ightArrow;柹ightĀATϘϞrrow;懒ee;抨pɁϩ\0\0ϯrrow;懑ownArrow;懕erticalBar;戥ǹABLRTaВЪаўѿͼrrowƀ;BUНОТ憓ar;椓pArrow;懵reve;䌑eft˒к\0ц\0ѐightVector;楐eeVector;楞ectorĀ;Bљњ憽ar;楖ightǔѧ\0ѱeeVector;楟ectorĀ;BѺѻ懁ar;楗eeĀ;A҆҇护rrow;憧ĀctҒҗr;쀀𝒟rok;䄐ࠀNTacdfglmopqstuxҽӀӄӋӞӢӧӮӵԡԯԶՒ՝ՠեG;䅊H耻Ð䃐cute耻É䃉ƀaiyӒӗӜron;䄚rc耻Ê䃊;䐭ot;䄖r;쀀𝔈rave耻È䃈ement;戈ĀapӺӾcr;䄒tyɓԆ\0\0ԒmallSquare;旻erySmallSquare;斫ĀgpԦԪon;䄘f;쀀𝔼silon;䎕uĀaiԼՉlĀ;TՂՃ橵ilde;扂librium;懌Āci՗՚r;愰m;橳a;䎗ml耻Ë䃋Āipժկsts;戃onentialE;慇ʀcfiosօֈ֍ֲ׌y;䐤r;쀀𝔉lledɓ֗\0\0֣mallSquare;旼erySmallSquare;斪Ͱֺ\0ֿ\0\0ׄf;쀀𝔽All;戀riertrf;愱cò׋؀JTabcdfgorstר׬ׯ׺؀ؒؖ؛؝أ٬ٲcy;䐃耻>䀾mmaĀ;d׷׸䎓;䏜reve;䄞ƀeiy؇،ؐdil;䄢rc;䄜;䐓ot;䄠r;쀀𝔊;拙pf;쀀𝔾eater̀EFGLSTصلَٖٛ٦qualĀ;Lؾؿ扥ess;招ullEqual;执reater;檢ess;扷lantEqual;橾ilde;扳cr;쀀𝒢;扫ЀAacfiosuڅڋږڛڞڪھۊRDcy;䐪Āctڐڔek;䋇;䁞irc;䄤r;愌lbertSpace;愋ǰگ\0ڲf;愍izontalLine;攀Āctۃۅòکrok;䄦mpńېۘownHumðįqual;扏܀EJOacdfgmnostuۺ۾܃܇܎ܚܞܡܨ݄ݸދޏޕcy;䐕lig;䄲cy;䐁cute耻Í䃍Āiyܓܘrc耻Î䃎;䐘ot;䄰r;愑rave耻Ì䃌ƀ;apܠܯܿĀcgܴܷr;䄪inaryI;慈lieóϝǴ݉\0ݢĀ;eݍݎ戬Āgrݓݘral;戫section;拂isibleĀCTݬݲomma;恣imes;恢ƀgptݿރވon;䄮f;쀀𝕀a;䎙cr;愐ilde;䄨ǫޚ\0ޞcy;䐆l耻Ï䃏ʀcfosuެ޷޼߂ߐĀiyޱ޵rc;䄴;䐙r;쀀𝔍pf;쀀𝕁ǣ߇\0ߌr;쀀𝒥rcy;䐈kcy;䐄΀HJacfosߤߨ߽߬߱ࠂࠈcy;䐥cy;䐌ppa;䎚Āey߶߻dil;䄶;䐚r;쀀𝔎pf;쀀𝕂cr;쀀𝒦րJTaceflmostࠥࠩࠬࡐࡣ঳সে্਷ੇcy;䐉耻<䀼ʀcmnpr࠷࠼ࡁࡄࡍute;䄹bda;䎛g;柪lacetrf;愒r;憞ƀaeyࡗ࡜ࡡron;䄽dil;䄻;䐛Āfsࡨ॰tԀACDFRTUVarࡾࢩࢱࣦ࣠ࣼयज़ΐ४Ānrࢃ࢏gleBracket;柨rowƀ;BR࢙࢚࢞憐ar;懤ightArrow;懆eiling;挈oǵࢷ\0ࣃbleBracket;柦nǔࣈ\0࣒eeVector;楡ectorĀ;Bࣛࣜ懃ar;楙loor;挊ightĀAV࣯ࣵrrow;憔ector;楎Āerँगeƀ;AVउऊऐ抣rrow;憤ector;楚iangleƀ;BEतथऩ抲ar;槏qual;抴pƀDTVषूौownVector;楑eeVector;楠ectorĀ;Bॖॗ憿ar;楘ectorĀ;B॥०憼ar;楒ightáΜs̀EFGLSTॾঋকঝঢভqualGreater;拚ullEqual;扦reater;扶ess;檡lantEqual;橽ilde;扲r;쀀𝔏Ā;eঽা拘ftarrow;懚idot;䄿ƀnpw৔ਖਛgȀLRlr৞৷ਂਐeftĀAR০৬rrow;柵ightArrow;柷ightArrow;柶eftĀarγਊightáοightáϊf;쀀𝕃erĀLRਢਬeftArrow;憙ightArrow;憘ƀchtਾੀੂòࡌ;憰rok;䅁;扪Ѐacefiosuਗ਼੝੠੷੼અઋ઎p;椅y;䐜Ādl੥੯iumSpace;恟lintrf;愳r;쀀𝔐nusPlus;戓pf;쀀𝕄cò੶;䎜ҀJacefostuણધભીଔଙඑ඗ඞcy;䐊cute;䅃ƀaey઴હાron;䅇dil;䅅;䐝ƀgswે૰଎ativeƀMTV૓૟૨ediumSpace;怋hiĀcn૦૘ë૙eryThiî૙tedĀGL૸ଆreaterGreateòٳessLesóੈLine;䀊r;쀀𝔑ȀBnptଢନଷ଺reak;恠BreakingSpace;䂠f;愕ڀ;CDEGHLNPRSTV୕ୖ୪୼஡௫ఄ౞಄ದ೘ൡඅ櫬Āou୛୤ngruent;扢pCap;扭oubleVerticalBar;戦ƀlqxஃஊ஛ement;戉ualĀ;Tஒஓ扠ilde;쀀≂̸ists;戄reater΀;EFGLSTஶஷ஽௉௓௘௥扯qual;扱ullEqual;쀀≧̸reater;쀀≫̸ess;批lantEqual;쀀⩾̸ilde;扵umpń௲௽ownHump;쀀≎̸qual;쀀≏̸eĀfsఊధtTriangleƀ;BEచఛడ拪ar;쀀⧏̸qual;括s̀;EGLSTవశ఼ౄోౘ扮qual;扰reater;扸ess;쀀≪̸lantEqual;쀀⩽̸ilde;扴estedĀGL౨౹reaterGreater;쀀⪢̸essLess;쀀⪡̸recedesƀ;ESಒಓಛ技qual;쀀⪯̸lantEqual;拠ĀeiಫಹverseElement;戌ghtTriangleƀ;BEೋೌ೒拫ar;쀀⧐̸qual;拭ĀquೝഌuareSuĀbp೨೹setĀ;E೰ೳ쀀⊏̸qual;拢ersetĀ;Eഃആ쀀⊐̸qual;拣ƀbcpഓതൎsetĀ;Eഛഞ쀀⊂⃒qual;抈ceedsȀ;ESTലള഻െ抁qual;쀀⪰̸lantEqual;拡ilde;쀀≿̸ersetĀ;E൘൛쀀⊃⃒qual;抉ildeȀ;EFT൮൯൵ൿ扁qual;扄ullEqual;扇ilde;扉erticalBar;戤cr;쀀𝒩ilde耻Ñ䃑;䎝܀Eacdfgmoprstuvලෂ෉෕ෛ෠෧෼ขภยา฿ไlig;䅒cute耻Ó䃓Āiy෎ීrc耻Ô䃔;䐞blac;䅐r;쀀𝔒rave耻Ò䃒ƀaei෮ෲ෶cr;䅌ga;䎩cron;䎟pf;쀀𝕆enCurlyĀDQฎบoubleQuote;怜uote;怘;橔Āclวฬr;쀀𝒪ash耻Ø䃘iŬื฼de耻Õ䃕es;樷ml耻Ö䃖erĀBP๋๠Āar๐๓r;怾acĀek๚๜;揞et;掴arenthesis;揜Ҁacfhilors๿ງຊຏຒດຝະ໼rtialD;戂y;䐟r;쀀𝔓i;䎦;䎠usMinus;䂱Āipຢອncareplanåڝf;愙Ȁ;eio຺ູ໠໤檻cedesȀ;EST່້໏໚扺qual;檯lantEqual;扼ilde;找me;怳Ādp໩໮uct;戏ortionĀ;aȥ໹l;戝Āci༁༆r;쀀𝒫;䎨ȀUfos༑༖༛༟OT耻"䀢r;쀀𝔔pf;愚cr;쀀𝒬؀BEacefhiorsu༾གྷཇའཱིྦྷྪྭ႖ႩႴႾarr;椐G耻®䂮ƀcnrཎནབute;䅔g;柫rĀ;tཛྷཝ憠l;椖ƀaeyཧཬཱron;䅘dil;䅖;䐠Ā;vླྀཹ愜erseĀEUྂྙĀlq྇ྎement;戋uilibrium;懋pEquilibrium;楯r»ཹo;䎡ghtЀACDFTUVa࿁࿫࿳ဢဨၛႇϘĀnr࿆࿒gleBracket;柩rowƀ;BL࿜࿝࿡憒ar;懥eftArrow;懄eiling;按oǵ࿹\0စbleBracket;柧nǔည\0နeeVector;楝ectorĀ;Bဝသ懂ar;楕loor;挋Āerိ၃eƀ;AVဵံြ抢rrow;憦ector;楛iangleƀ;BEၐၑၕ抳ar;槐qual;抵pƀDTVၣၮၸownVector;楏eeVector;楜ectorĀ;Bႂႃ憾ar;楔ectorĀ;B႑႒懀ar;楓Āpuႛ႞f;愝ndImplies;楰ightarrow;懛ĀchႹႼr;愛;憱leDelayed;槴ڀHOacfhimoqstuფჱჷჽᄙᄞᅑᅖᅡᅧᆵᆻᆿĀCcჩხHcy;䐩y;䐨FTcy;䐬cute;䅚ʀ;aeiyᄈᄉᄎᄓᄗ檼ron;䅠dil;䅞rc;䅜;䐡r;쀀𝔖ortȀDLRUᄪᄴᄾᅉownArrow»ОeftArrow»࢚ightArrow»࿝pArrow;憑gma;䎣allCircle;战pf;쀀𝕊ɲᅭ\0\0ᅰt;戚areȀ;ISUᅻᅼᆉᆯ斡ntersection;抓uĀbpᆏᆞsetĀ;Eᆗᆘ抏qual;抑ersetĀ;Eᆨᆩ抐qual;抒nion;抔cr;쀀𝒮ar;拆ȀbcmpᇈᇛሉላĀ;sᇍᇎ拐etĀ;Eᇍᇕqual;抆ĀchᇠህeedsȀ;ESTᇭᇮᇴᇿ扻qual;檰lantEqual;扽ilde;承Tháྌ;我ƀ;esሒሓሣ拑rsetĀ;Eሜም抃qual;抇et»ሓրHRSacfhiorsሾቄ቉ቕ቞ቱቶኟዂወዑORN耻Þ䃞ADE;愢ĀHc቎ቒcy;䐋y;䐦Ābuቚቜ;䀉;䎤ƀaeyብቪቯron;䅤dil;䅢;䐢r;쀀𝔗Āeiቻ኉ǲኀ\0ኇefore;戴a;䎘Ācn኎ኘkSpace;쀀  Space;怉ldeȀ;EFTካኬኲኼ戼qual;扃ullEqual;扅ilde;扈pf;쀀𝕋ipleDot;惛Āctዖዛr;쀀𝒯rok;䅦ૡዷጎጚጦ\0ጬጱ\0\0\0\0\0ጸጽ፷ᎅ\0᏿ᐄᐊᐐĀcrዻጁute耻Ú䃚rĀ;oጇገ憟cir;楉rǣጓ\0጖y;䐎ve;䅬Āiyጞጣrc耻Û䃛;䐣blac;䅰r;쀀𝔘rave耻Ù䃙acr;䅪Ādiፁ፩erĀBPፈ፝Āarፍፐr;䁟acĀekፗፙ;揟et;掵arenthesis;揝onĀ;P፰፱拃lus;抎Āgp፻፿on;䅲f;쀀𝕌ЀADETadps᎕ᎮᎸᏄϨᏒᏗᏳrrowƀ;BDᅐᎠᎤar;椒ownArrow;懅ownArrow;憕quilibrium;楮eeĀ;AᏋᏌ报rrow;憥ownáϳerĀLRᏞᏨeftArrow;憖ightArrow;憗iĀ;lᏹᏺ䏒on;䎥ing;䅮cr;쀀𝒰ilde;䅨ml耻Ü䃜ҀDbcdefosvᐧᐬᐰᐳᐾᒅᒊᒐᒖash;披ar;櫫y;䐒ashĀ;lᐻᐼ抩;櫦Āerᑃᑅ;拁ƀbtyᑌᑐᑺar;怖Ā;iᑏᑕcalȀBLSTᑡᑥᑪᑴar;戣ine;䁼eparator;杘ilde;所ThinSpace;怊r;쀀𝔙pf;쀀𝕍cr;쀀𝒱dash;抪ʀcefosᒧᒬᒱᒶᒼirc;䅴dge;拀r;쀀𝔚pf;쀀𝕎cr;쀀𝒲Ȁfiosᓋᓐᓒᓘr;쀀𝔛;䎞pf;쀀𝕏cr;쀀𝒳ҀAIUacfosuᓱᓵᓹᓽᔄᔏᔔᔚᔠcy;䐯cy;䐇cy;䐮cute耻Ý䃝Āiyᔉᔍrc;䅶;䐫r;쀀𝔜pf;쀀𝕐cr;쀀𝒴ml;䅸ЀHacdefosᔵᔹᔿᕋᕏᕝᕠᕤcy;䐖cute;䅹Āayᕄᕉron;䅽;䐗ot;䅻ǲᕔ\0ᕛoWidtè૙a;䎖r;愨pf;愤cr;쀀𝒵௡ᖃᖊᖐ\0ᖰᖶᖿ\0\0\0\0ᗆᗛᗫᙟ᙭\0ᚕ᚛ᚲᚹ\0ᚾcute耻á䃡reve;䄃̀;Ediuyᖜᖝᖡᖣᖨᖭ戾;쀀∾̳;房rc耻â䃢te肻´̆;䐰lig耻æ䃦Ā;r²ᖺ;쀀𝔞rave耻à䃠ĀepᗊᗖĀfpᗏᗔsym;愵èᗓha;䎱ĀapᗟcĀclᗤᗧr;䄁g;樿ɤᗰ\0\0ᘊʀ;adsvᗺᗻᗿᘁᘇ戧nd;橕;橜lope;橘;橚΀;elmrszᘘᘙᘛᘞᘿᙏᙙ戠;榤e»ᘙsdĀ;aᘥᘦ戡ѡᘰᘲᘴᘶᘸᘺᘼᘾ;榨;榩;榪;榫;榬;榭;榮;榯tĀ;vᙅᙆ戟bĀ;dᙌᙍ抾;榝Āptᙔᙗh;戢»¹arr;捼Āgpᙣᙧon;䄅f;쀀𝕒΀;Eaeiop዁ᙻᙽᚂᚄᚇᚊ;橰cir;橯;扊d;手s;䀧roxĀ;e዁ᚒñᚃing耻å䃥ƀctyᚡᚦᚨr;쀀𝒶;䀪mpĀ;e዁ᚯñʈilde耻ã䃣ml耻ä䃤Āciᛂᛈoninôɲnt;樑ࠀNabcdefiklnoprsu᛭ᛱᜰ᜼ᝃᝈ᝸᝽០៦ᠹᡐᜍ᤽᥈ᥰot;櫭Ācrᛶ᜞kȀcepsᜀᜅᜍᜓong;扌psilon;䏶rime;怵imĀ;e᜚᜛戽q;拍Ŷᜢᜦee;抽edĀ;gᜬᜭ挅e»ᜭrkĀ;t፜᜷brk;掶Āoyᜁᝁ;䐱quo;怞ʀcmprtᝓ᝛ᝡᝤᝨausĀ;eĊĉptyv;榰séᜌnoõēƀahwᝯ᝱ᝳ;䎲;愶een;扬r;쀀𝔟g΀costuvwឍឝឳេ៕៛៞ƀaiuបពរðݠrc;旯p»፱ƀdptឤឨឭot;樀lus;樁imes;樂ɱឹ\0\0ើcup;樆ar;昅riangleĀdu៍្own;施p;斳plus;樄eåᑄåᒭarow;植ƀako៭ᠦᠵĀcn៲ᠣkƀlst៺֫᠂ozenge;槫riangleȀ;dlr᠒᠓᠘᠝斴own;斾eft;旂ight;斸k;搣Ʊᠫ\0ᠳƲᠯ\0ᠱ;斒;斑4;斓ck;斈ĀeoᠾᡍĀ;qᡃᡆ쀀=⃥uiv;쀀≡⃥t;挐Ȁptwxᡙᡞᡧᡬf;쀀𝕓Ā;tᏋᡣom»Ꮜtie;拈؀DHUVbdhmptuvᢅᢖᢪᢻᣗᣛᣬ᣿ᤅᤊᤐᤡȀLRlrᢎᢐᢒᢔ;敗;敔;敖;敓ʀ;DUduᢡᢢᢤᢦᢨ敐;敦;敩;敤;敧ȀLRlrᢳᢵᢷᢹ;敝;敚;敜;教΀;HLRhlrᣊᣋᣍᣏᣑᣓᣕ救;敬;散;敠;敫;敢;敟ox;槉ȀLRlrᣤᣦᣨᣪ;敕;敒;攐;攌ʀ;DUduڽ᣷᣹᣻᣽;敥;敨;攬;攴inus;抟lus;択imes;抠ȀLRlrᤙᤛᤝ᤟;敛;敘;攘;攔΀;HLRhlrᤰᤱᤳᤵᤷ᤻᤹攂;敪;敡;敞;攼;攤;攜Āevģ᥂bar耻¦䂦Ȁceioᥑᥖᥚᥠr;쀀𝒷mi;恏mĀ;e᜚᜜lƀ;bhᥨᥩᥫ䁜;槅sub;柈Ŭᥴ᥾lĀ;e᥹᥺怢t»᥺pƀ;Eeįᦅᦇ;檮Ā;qۜۛೡᦧ\0᧨ᨑᨕᨲ\0ᨷᩐ\0\0᪴\0\0᫁\0\0ᬡᬮ᭍᭒\0᯽\0ᰌƀcpr᦭ᦲ᧝ute;䄇̀;abcdsᦿᧀᧄ᧊᧕᧙戩nd;橄rcup;橉Āau᧏᧒p;橋p;橇ot;橀;쀀∩︀Āeo᧢᧥t;恁îړȀaeiu᧰᧻ᨁᨅǰ᧵\0᧸s;橍on;䄍dil耻ç䃧rc;䄉psĀ;sᨌᨍ橌m;橐ot;䄋ƀdmnᨛᨠᨦil肻¸ƭptyv;榲t脀¢;eᨭᨮ䂢räƲr;쀀𝔠ƀceiᨽᩀᩍy;䑇ckĀ;mᩇᩈ朓ark»ᩈ;䏇r΀;Ecefms᩟᩠ᩢᩫ᪤᪪᪮旋;槃ƀ;elᩩᩪᩭ䋆q;扗eɡᩴ\0\0᪈rrowĀlr᩼᪁eft;憺ight;憻ʀRSacd᪒᪔᪖᪚᪟»ཇ;擈st;抛irc;抚ash;抝nint;樐id;櫯cir;槂ubsĀ;u᪻᪼晣it»᪼ˬ᫇᫔᫺\0ᬊonĀ;eᫍᫎ䀺Ā;qÇÆɭ᫙\0\0᫢aĀ;t᫞᫟䀬;䁀ƀ;fl᫨᫩᫫戁îᅠeĀmx᫱᫶ent»᫩eóɍǧ᫾\0ᬇĀ;dኻᬂot;橭nôɆƀfryᬐᬔᬗ;쀀𝕔oäɔ脀©;sŕᬝr;愗Āaoᬥᬩrr;憵ss;朗Ācuᬲᬷr;쀀𝒸Ābpᬼ᭄Ā;eᭁᭂ櫏;櫑Ā;eᭉᭊ櫐;櫒dot;拯΀delprvw᭠᭬᭷ᮂᮬᯔ᯹arrĀlr᭨᭪;椸;椵ɰ᭲\0\0᭵r;拞c;拟arrĀ;p᭿ᮀ憶;椽̀;bcdosᮏᮐᮖᮡᮥᮨ截rcap;橈Āauᮛᮞp;橆p;橊ot;抍r;橅;쀀∪︀Ȁalrv᮵ᮿᯞᯣrrĀ;mᮼᮽ憷;椼yƀevwᯇᯔᯘqɰᯎ\0\0ᯒreã᭳uã᭵ee;拎edge;拏en耻¤䂤earrowĀlrᯮ᯳eft»ᮀight»ᮽeäᯝĀciᰁᰇoninôǷnt;戱lcty;挭ঀAHabcdefhijlorstuwz᰸᰻᰿ᱝᱩᱵᲊᲞᲬᲷ᳻᳿ᴍᵻᶑᶫᶻ᷆᷍rò΁ar;楥Ȁglrs᱈ᱍ᱒᱔ger;怠eth;愸òᄳhĀ;vᱚᱛ怐»ऊūᱡᱧarow;椏aã̕Āayᱮᱳron;䄏;䐴ƀ;ao̲ᱼᲄĀgrʿᲁr;懊tseq;橷ƀglmᲑᲔᲘ耻°䂰ta;䎴ptyv;榱ĀirᲣᲨsht;楿;쀀𝔡arĀlrᲳᲵ»ࣜ»သʀaegsv᳂͸᳖᳜᳠mƀ;oș᳊᳔ndĀ;ș᳑uit;晦amma;䏝in;拲ƀ;io᳧᳨᳸䃷de脀÷;o᳧ᳰntimes;拇nø᳷cy;䑒cɯᴆ\0\0ᴊrn;挞op;挍ʀlptuwᴘᴝᴢᵉᵕlar;䀤f;쀀𝕕ʀ;emps̋ᴭᴷᴽᵂqĀ;d͒ᴳot;扑inus;戸lus;戔quare;抡blebarwedgåúnƀadhᄮᵝᵧownarrowóᲃarpoonĀlrᵲᵶefôᲴighôᲶŢᵿᶅkaro÷གɯᶊ\0\0ᶎrn;挟op;挌ƀcotᶘᶣᶦĀryᶝᶡ;쀀𝒹;䑕l;槶rok;䄑Ādrᶰᶴot;拱iĀ;fᶺ᠖斿Āah᷀᷃ròЩaòྦangle;榦Āci᷒ᷕy;䑟grarr;柿ऀDacdefglmnopqrstuxḁḉḙḸոḼṉṡṾấắẽỡἪἷὄ὎὚ĀDoḆᴴoôᲉĀcsḎḔute耻é䃩ter;橮ȀaioyḢḧḱḶron;䄛rĀ;cḭḮ扖耻ê䃪lon;払;䑍ot;䄗ĀDrṁṅot;扒;쀀𝔢ƀ;rsṐṑṗ檚ave耻è䃨Ā;dṜṝ檖ot;檘Ȁ;ilsṪṫṲṴ檙nters;揧;愓Ā;dṹṺ檕ot;檗ƀapsẅẉẗcr;䄓tyƀ;svẒẓẕ戅et»ẓpĀ1;ẝẤĳạả;怄;怅怃ĀgsẪẬ;䅋p;怂ĀgpẴẸon;䄙f;쀀𝕖ƀalsỄỎỒrĀ;sỊị拕l;槣us;橱iƀ;lvỚớở䎵on»ớ;䏵ȀcsuvỪỳἋἣĀioữḱrc»Ḯɩỹ\0\0ỻíՈantĀglἂἆtr»ṝess»Ṻƀaeiἒ἖Ἒls;䀽st;扟vĀ;DȵἠD;橸parsl;槥ĀDaἯἳot;打rr;楱ƀcdiἾὁỸr;愯oô͒ĀahὉὋ;䎷耻ð䃰Āmrὓὗl耻ë䃫o;悬ƀcipὡὤὧl;䀡sôծĀeoὬὴctatioîՙnentialåչৡᾒ\0ᾞ\0ᾡᾧ\0\0ῆῌ\0ΐ\0ῦῪ \0 ⁚llingdotseñṄy;䑄male;晀ƀilrᾭᾳ῁lig;耀ﬃɩᾹ\0\0᾽g;耀ﬀig;耀ﬄ;쀀𝔣lig;耀ﬁlig;쀀fjƀaltῙ῜ῡt;晭ig;耀ﬂns;斱of;䆒ǰ΅\0ῳf;쀀𝕗ĀakֿῷĀ;vῼ´拔;櫙artint;樍Āao‌⁕Ācs‑⁒α‚‰‸⁅⁈\0⁐β•‥‧‪‬\0‮耻½䂽;慓耻¼䂼;慕;慙;慛Ƴ‴\0‶;慔;慖ʴ‾⁁\0\0⁃耻¾䂾;慗;慜5;慘ƶ⁌\0⁎;慚;慝8;慞l;恄wn;挢cr;쀀𝒻ࢀEabcdefgijlnorstv₂₉₟₥₰₴⃰⃵⃺⃿℃ℒℸ̗ℾ⅒↞Ā;lٍ₇;檌ƀcmpₐₕ₝ute;䇵maĀ;dₜ᳚䎳;檆reve;䄟Āiy₪₮rc;䄝;䐳ot;䄡Ȁ;lqsؾق₽⃉ƀ;qsؾٌ⃄lanô٥Ȁ;cdl٥⃒⃥⃕c;檩otĀ;o⃜⃝檀Ā;l⃢⃣檂;檄Ā;e⃪⃭쀀⋛︀s;檔r;쀀𝔤Ā;gٳ؛mel;愷cy;䑓Ȁ;Eajٚℌℎℐ;檒;檥;檤ȀEaesℛℝ℩ℴ;扩pĀ;p℣ℤ檊rox»ℤĀ;q℮ℯ檈Ā;q℮ℛim;拧pf;쀀𝕘Āci⅃ⅆr;愊mƀ;el٫ⅎ⅐;檎;檐茀>;cdlqr׮ⅠⅪⅮⅳⅹĀciⅥⅧ;檧r;橺ot;拗Par;榕uest;橼ʀadelsↄⅪ←ٖ↛ǰ↉\0↎proø₞r;楸qĀlqؿ↖lesó₈ií٫Āen↣↭rtneqq;쀀≩︀Å↪ԀAabcefkosy⇄⇇⇱⇵⇺∘∝∯≨≽ròΠȀilmr⇐⇔⇗⇛rsðᒄf»․ilôکĀdr⇠⇤cy;䑊ƀ;cwࣴ⇫⇯ir;楈;憭ar;意irc;䄥ƀalr∁∎∓rtsĀ;u∉∊晥it»∊lip;怦con;抹r;쀀𝔥sĀew∣∩arow;椥arow;椦ʀamopr∺∾≃≞≣rr;懿tht;戻kĀlr≉≓eftarrow;憩ightarrow;憪f;쀀𝕙bar;怕ƀclt≯≴≸r;쀀𝒽asè⇴rok;䄧Ābp⊂⊇ull;恃hen»ᱛૡ⊣\0⊪\0⊸⋅⋎\0⋕⋳\0\0⋸⌢⍧⍢⍿\0⎆⎪⎴cute耻í䃭ƀ;iyݱ⊰⊵rc耻î䃮;䐸Ācx⊼⊿y;䐵cl耻¡䂡ĀfrΟ⋉;쀀𝔦rave耻ì䃬Ȁ;inoܾ⋝⋩⋮Āin⋢⋦nt;樌t;戭fin;槜ta;愩lig;䄳ƀaop⋾⌚⌝ƀcgt⌅⌈⌗r;䄫ƀelpܟ⌏⌓inåގarôܠh;䄱f;抷ed;䆵ʀ;cfotӴ⌬⌱⌽⍁are;愅inĀ;t⌸⌹戞ie;槝doô⌙ʀ;celpݗ⍌⍐⍛⍡al;抺Āgr⍕⍙eróᕣã⍍arhk;樗rod;樼Ȁcgpt⍯⍲⍶⍻y;䑑on;䄯f;쀀𝕚a;䎹uest耻¿䂿Āci⎊⎏r;쀀𝒾nʀ;EdsvӴ⎛⎝⎡ӳ;拹ot;拵Ā;v⎦⎧拴;拳Ā;iݷ⎮lde;䄩ǫ⎸\0⎼cy;䑖l耻ï䃯̀cfmosu⏌⏗⏜⏡⏧⏵Āiy⏑⏕rc;䄵;䐹r;쀀𝔧ath;䈷pf;쀀𝕛ǣ⏬\0⏱r;쀀𝒿rcy;䑘kcy;䑔Ѐacfghjos␋␖␢␧␭␱␵␻ppaĀ;v␓␔䎺;䏰Āey␛␠dil;䄷;䐺r;쀀𝔨reen;䄸cy;䑅cy;䑜pf;쀀𝕜cr;쀀𝓀஀ABEHabcdefghjlmnoprstuv⑰⒁⒆⒍⒑┎┽╚▀♎♞♥♹♽⚚⚲⛘❝❨➋⟀⠁⠒ƀart⑷⑺⑼rò৆òΕail;椛arr;椎Ā;gঔ⒋;檋ar;楢ॣ⒥\0⒪\0⒱\0\0\0\0\0⒵Ⓔ\0ⓆⓈⓍ\0⓹ute;䄺mptyv;榴raîࡌbda;䎻gƀ;dlࢎⓁⓃ;榑åࢎ;檅uo耻«䂫rЀ;bfhlpst࢙ⓞⓦⓩ⓫⓮⓱⓵Ā;f࢝ⓣs;椟s;椝ë≒p;憫l;椹im;楳l;憢ƀ;ae⓿─┄檫il;椙Ā;s┉┊檭;쀀⪭︀ƀabr┕┙┝rr;椌rk;杲Āak┢┬cĀek┨┪;䁻;䁛Āes┱┳;榋lĀdu┹┻;榏;榍Ȁaeuy╆╋╖╘ron;䄾Ādi═╔il;䄼ìࢰâ┩;䐻Ȁcqrs╣╦╭╽a;椶uoĀ;rนᝆĀdu╲╷har;楧shar;楋h;憲ʀ;fgqs▋▌উ◳◿扤tʀahlrt▘▤▷◂◨rrowĀ;t࢙□aé⓶arpoonĀdu▯▴own»њp»०eftarrows;懇ightƀahs◍◖◞rrowĀ;sࣴࢧarpoonó྘quigarro÷⇰hreetimes;拋ƀ;qs▋ও◺lanôবʀ;cdgsব☊☍☝☨c;檨otĀ;o☔☕橿Ā;r☚☛檁;檃Ā;e☢☥쀀⋚︀s;檓ʀadegs☳☹☽♉♋pproøⓆot;拖qĀgq♃♅ôউgtò⒌ôছiíলƀilr♕࣡♚sht;楼;쀀𝔩Ā;Eজ♣;檑š♩♶rĀdu▲♮Ā;l॥♳;楪lk;斄cy;䑙ʀ;achtੈ⚈⚋⚑⚖rò◁orneòᴈard;楫ri;旺Āio⚟⚤dot;䅀ustĀ;a⚬⚭掰che»⚭ȀEaes⚻⚽⛉⛔;扨pĀ;p⛃⛄檉rox»⛄Ā;q⛎⛏檇Ā;q⛎⚻im;拦Ѐabnoptwz⛩⛴⛷✚✯❁❇❐Ānr⛮⛱g;柬r;懽rëࣁgƀlmr⛿✍✔eftĀar০✇ightá৲apsto;柼ightá৽parrowĀlr✥✩efô⓭ight;憬ƀafl✶✹✽r;榅;쀀𝕝us;樭imes;樴š❋❏st;戗áፎƀ;ef❗❘᠀旊nge»❘arĀ;l❤❥䀨t;榓ʀachmt❳❶❼➅➇ròࢨorneòᶌarĀ;d྘➃;業;怎ri;抿̀achiqt➘➝ੀ➢➮➻quo;怹r;쀀𝓁mƀ;egল➪➬;檍;檏Ābu┪➳oĀ;rฟ➹;怚rok;䅂萀<;cdhilqrࠫ⟒☹⟜⟠⟥⟪⟰Āci⟗⟙;檦r;橹reå◲mes;拉arr;楶uest;橻ĀPi⟵⟹ar;榖ƀ;ef⠀भ᠛旃rĀdu⠇⠍shar;楊har;楦Āen⠗⠡rtneqq;쀀≨︀Å⠞܀Dacdefhilnopsu⡀⡅⢂⢎⢓⢠⢥⢨⣚⣢⣤ઃ⣳⤂Dot;戺Ȁclpr⡎⡒⡣⡽r耻¯䂯Āet⡗⡙;時Ā;e⡞⡟朠se»⡟Ā;sျ⡨toȀ;dluျ⡳⡷⡻owîҌefôएðᏑker;斮Āoy⢇⢌mma;権;䐼ash;怔asuredangle»ᘦr;쀀𝔪o;愧ƀcdn⢯⢴⣉ro耻µ䂵Ȁ;acdᑤ⢽⣀⣄sôᚧir;櫰ot肻·Ƶusƀ;bd⣒ᤃ⣓戒Ā;uᴼ⣘;横ţ⣞⣡p;櫛ò−ðઁĀdp⣩⣮els;抧f;쀀𝕞Āct⣸⣽r;쀀𝓂pos»ᖝƀ;lm⤉⤊⤍䎼timap;抸ఀGLRVabcdefghijlmoprstuvw⥂⥓⥾⦉⦘⧚⧩⨕⨚⩘⩝⪃⪕⪤⪨⬄⬇⭄⭿⮮ⰴⱧⱼ⳩Āgt⥇⥋;쀀⋙̸Ā;v⥐௏쀀≫⃒ƀelt⥚⥲⥶ftĀar⥡⥧rrow;懍ightarrow;懎;쀀⋘̸Ā;v⥻ే쀀≪⃒ightarrow;懏ĀDd⦎⦓ash;抯ash;抮ʀbcnpt⦣⦧⦬⦱⧌la»˞ute;䅄g;쀀∠⃒ʀ;Eiop඄⦼⧀⧅⧈;쀀⩰̸d;쀀≋̸s;䅉roø඄urĀ;a⧓⧔普lĀ;s⧓ସǳ⧟\0⧣p肻 ଷmpĀ;e௹ఀʀaeouy⧴⧾⨃⨐⨓ǰ⧹\0⧻;橃on;䅈dil;䅆ngĀ;dൾ⨊ot;쀀⩭̸p;橂;䐽ash;怓΀;Aadqsxஒ⨩⨭⨻⩁⩅⩐rr;懗rĀhr⨳⨶k;椤Ā;oᏲᏰot;쀀≐̸uiöୣĀei⩊⩎ar;椨í஘istĀ;s஠டr;쀀𝔫ȀEest௅⩦⩹⩼ƀ;qs஼⩭௡ƀ;qs஼௅⩴lanô௢ií௪Ā;rஶ⪁»ஷƀAap⪊⪍⪑rò⥱rr;憮ar;櫲ƀ;svྍ⪜ྌĀ;d⪡⪢拼;拺cy;䑚΀AEadest⪷⪺⪾⫂⫅⫶⫹rò⥦;쀀≦̸rr;憚r;急Ȁ;fqs఻⫎⫣⫯tĀar⫔⫙rro÷⫁ightarro÷⪐ƀ;qs఻⪺⫪lanôౕĀ;sౕ⫴»శiíౝĀ;rవ⫾iĀ;eచథiäඐĀpt⬌⬑f;쀀𝕟膀¬;in⬙⬚⬶䂬nȀ;Edvஉ⬤⬨⬮;쀀⋹̸ot;쀀⋵̸ǡஉ⬳⬵;拷;拶iĀ;vಸ⬼ǡಸ⭁⭃;拾;拽ƀaor⭋⭣⭩rȀ;ast୻⭕⭚⭟lleì୻l;쀀⫽⃥;쀀∂̸lint;樔ƀ;ceಒ⭰⭳uåಥĀ;cಘ⭸Ā;eಒ⭽ñಘȀAait⮈⮋⮝⮧rò⦈rrƀ;cw⮔⮕⮙憛;쀀⤳̸;쀀↝̸ghtarrow»⮕riĀ;eೋೖ΀chimpqu⮽⯍⯙⬄୸⯤⯯Ȁ;cerല⯆ഷ⯉uå൅;쀀𝓃ortɭ⬅\0\0⯖ará⭖mĀ;e൮⯟Ā;q൴൳suĀbp⯫⯭å೸åഋƀbcp⯶ⰑⰙȀ;Ees⯿ⰀഢⰄ抄;쀀⫅̸etĀ;eഛⰋqĀ;qണⰀcĀ;eലⰗñസȀ;EesⰢⰣൟⰧ抅;쀀⫆̸etĀ;e൘ⰮqĀ;qൠⰣȀgilrⰽⰿⱅⱇìௗlde耻ñ䃱çృiangleĀlrⱒⱜeftĀ;eచⱚñదightĀ;eೋⱥñ೗Ā;mⱬⱭ䎽ƀ;esⱴⱵⱹ䀣ro;愖p;怇ҀDHadgilrsⲏⲔⲙⲞⲣⲰⲶⳓⳣash;抭arr;椄p;쀀≍⃒ash;抬ĀetⲨⲬ;쀀≥⃒;쀀>⃒nfin;槞ƀAetⲽⳁⳅrr;椂;쀀≤⃒Ā;rⳊⳍ쀀<⃒ie;쀀⊴⃒ĀAtⳘⳜrr;椃rie;쀀⊵⃒im;쀀∼⃒ƀAan⳰⳴ⴂrr;懖rĀhr⳺⳽k;椣Ā;oᏧᏥear;椧ቓ᪕\0\0\0\0\0\0\0\0\0\0\0\0\0ⴭ\0ⴸⵈⵠⵥ⵲ⶄᬇ\0\0ⶍⶫ\0ⷈⷎ\0ⷜ⸙⸫⸾⹃Ācsⴱ᪗ute耻ó䃳ĀiyⴼⵅrĀ;c᪞ⵂ耻ô䃴;䐾ʀabios᪠ⵒⵗǈⵚlac;䅑v;樸old;榼lig;䅓Ācr⵩⵭ir;榿;쀀𝔬ͯ⵹\0\0⵼\0ⶂn;䋛ave耻ò䃲;槁Ābmⶈ෴ar;榵Ȁacitⶕ⶘ⶥⶨrò᪀Āir⶝ⶠr;榾oss;榻nå๒;槀ƀaeiⶱⶵⶹcr;䅍ga;䏉ƀcdnⷀⷅǍron;䎿;榶pf;쀀𝕠ƀaelⷔ⷗ǒr;榷rp;榹΀;adiosvⷪⷫⷮ⸈⸍⸐⸖戨rò᪆Ȁ;efmⷷⷸ⸂⸅橝rĀ;oⷾⷿ愴f»ⷿ耻ª䂪耻º䂺gof;抶r;橖lope;橗;橛ƀclo⸟⸡⸧ò⸁ash耻ø䃸l;折iŬⸯ⸴de耻õ䃵esĀ;aǛ⸺s;樶ml耻ö䃶bar;挽ૡ⹞\0⹽\0⺀⺝\0⺢⺹\0\0⻋ຜ\0⼓\0\0⼫⾼\0⿈rȀ;astЃ⹧⹲຅脀¶;l⹭⹮䂶leìЃɩ⹸\0\0⹻m;櫳;櫽y;䐿rʀcimpt⺋⺏⺓ᡥ⺗nt;䀥od;䀮il;怰enk;怱r;쀀𝔭ƀimo⺨⺰⺴Ā;v⺭⺮䏆;䏕maô੶ne;明ƀ;tv⺿⻀⻈䏀chfork»´;䏖Āau⻏⻟nĀck⻕⻝kĀ;h⇴⻛;愎ö⇴sҀ;abcdemst⻳⻴ᤈ⻹⻽⼄⼆⼊⼎䀫cir;樣ir;樢Āouᵀ⼂;樥;橲n肻±ຝim;樦wo;樧ƀipu⼙⼠⼥ntint;樕f;쀀𝕡nd耻£䂣Ԁ;Eaceinosu່⼿⽁⽄⽇⾁⾉⾒⽾⾶;檳p;檷uå໙Ā;c໎⽌̀;acens່⽙⽟⽦⽨⽾pproø⽃urlyeñ໙ñ໎ƀaes⽯⽶⽺pprox;檹qq;檵im;拨iíໟmeĀ;s⾈ຮ怲ƀEas⽸⾐⽺ð⽵ƀdfp໬⾙⾯ƀals⾠⾥⾪lar;挮ine;挒urf;挓Ā;t໻⾴ï໻rel;抰Āci⿀⿅r;쀀𝓅;䏈ncsp;怈̀fiopsu⿚⋢⿟⿥⿫⿱r;쀀𝔮pf;쀀𝕢rime;恗cr;쀀𝓆ƀaeo⿸〉〓tĀei⿾々rnionóڰnt;樖stĀ;e【】䀿ñἙô༔઀ABHabcdefhilmnoprstux぀けさすムㄎㄫㅇㅢㅲㆎ㈆㈕㈤㈩㉘㉮㉲㊐㊰㊷ƀartぇおがròႳòϝail;検aròᱥar;楤΀cdenqrtとふへみわゔヌĀeuねぱ;쀀∽̱te;䅕iãᅮmptyv;榳gȀ;del࿑らるろ;榒;榥å࿑uo耻»䂻rր;abcfhlpstw࿜ガクシスゼゾダッデナp;極Ā;f࿠ゴs;椠;椳s;椞ë≝ð✮l;楅im;楴l;憣;憝Āaiパフil;椚oĀ;nホボ戶aló༞ƀabrョリヮrò៥rk;杳ĀakンヽcĀekヹ・;䁽;䁝Āes㄂㄄;榌lĀduㄊㄌ;榎;榐Ȁaeuyㄗㄜㄧㄩron;䅙Ādiㄡㄥil;䅗ì࿲âヺ;䑀Ȁclqsㄴㄷㄽㅄa;椷dhar;楩uoĀ;rȎȍh;憳ƀacgㅎㅟངlȀ;ipsླྀㅘㅛႜnåႻarôྩt;断ƀilrㅩဣㅮsht;楽;쀀𝔯ĀaoㅷㆆrĀduㅽㅿ»ѻĀ;l႑ㆄ;楬Ā;vㆋㆌ䏁;䏱ƀgns㆕ㇹㇼht̀ahlrstㆤㆰ㇂㇘㇤㇮rrowĀ;t࿜ㆭaéトarpoonĀduㆻㆿowîㅾp»႒eftĀah㇊㇐rrowó࿪arpoonóՑightarrows;應quigarro÷ニhreetimes;拌g;䋚ingdotseñἲƀahm㈍㈐㈓rò࿪aòՑ;怏oustĀ;a㈞㈟掱che»㈟mid;櫮Ȁabpt㈲㈽㉀㉒Ānr㈷㈺g;柭r;懾rëဃƀafl㉇㉊㉎r;榆;쀀𝕣us;樮imes;樵Āap㉝㉧rĀ;g㉣㉤䀩t;榔olint;樒arò㇣Ȁachq㉻㊀Ⴜ㊅quo;怺r;쀀𝓇Ābu・㊊oĀ;rȔȓƀhir㊗㊛㊠reåㇸmes;拊iȀ;efl㊪ၙᠡ㊫方tri;槎luhar;楨;愞ൡ㋕㋛㋟㌬㌸㍱\0㍺㎤\0\0㏬㏰\0㐨㑈㑚㒭㒱㓊㓱\0㘖\0\0㘳cute;䅛quï➺Ԁ;Eaceinpsyᇭ㋳㋵㋿㌂㌋㌏㌟㌦㌩;檴ǰ㋺\0㋼;檸on;䅡uåᇾĀ;dᇳ㌇il;䅟rc;䅝ƀEas㌖㌘㌛;檶p;檺im;择olint;樓iíሄ;䑁otƀ;be㌴ᵇ㌵担;橦΀Aacmstx㍆㍊㍗㍛㍞㍣㍭rr;懘rĀhr㍐㍒ë∨Ā;oਸ਼਴t耻§䂧i;䀻war;椩mĀin㍩ðnuóñt;朶rĀ;o㍶⁕쀀𝔰Ȁacoy㎂㎆㎑㎠rp;景Āhy㎋㎏cy;䑉;䑈rtɭ㎙\0\0㎜iäᑤaraì⹯耻­䂭Āgm㎨㎴maƀ;fv㎱㎲㎲䏃;䏂Ѐ;deglnprካ㏅㏉㏎㏖㏞㏡㏦ot;橪Ā;q኱ኰĀ;E㏓㏔檞;檠Ā;E㏛㏜檝;檟e;扆lus;樤arr;楲aròᄽȀaeit㏸㐈㐏㐗Āls㏽㐄lsetmé㍪hp;樳parsl;槤Ādlᑣ㐔e;挣Ā;e㐜㐝檪Ā;s㐢㐣檬;쀀⪬︀ƀflp㐮㐳㑂tcy;䑌Ā;b㐸㐹䀯Ā;a㐾㐿槄r;挿f;쀀𝕤aĀdr㑍ЂesĀ;u㑔㑕晠it»㑕ƀcsu㑠㑹㒟Āau㑥㑯pĀ;sᆈ㑫;쀀⊓︀pĀ;sᆴ㑵;쀀⊔︀uĀbp㑿㒏ƀ;esᆗᆜ㒆etĀ;eᆗ㒍ñᆝƀ;esᆨᆭ㒖etĀ;eᆨ㒝ñᆮƀ;afᅻ㒦ְrť㒫ֱ»ᅼaròᅈȀcemt㒹㒾㓂㓅r;쀀𝓈tmîñiì㐕aræᆾĀar㓎㓕rĀ;f㓔ឿ昆Āan㓚㓭ightĀep㓣㓪psiloîỠhé⺯s»⡒ʀbcmnp㓻㕞ሉ㖋㖎Ҁ;Edemnprs㔎㔏㔑㔕㔞㔣㔬㔱㔶抂;櫅ot;檽Ā;dᇚ㔚ot;櫃ult;櫁ĀEe㔨㔪;櫋;把lus;檿arr;楹ƀeiu㔽㕒㕕tƀ;en㔎㕅㕋qĀ;qᇚ㔏eqĀ;q㔫㔨m;櫇Ābp㕚㕜;櫕;櫓c̀;acensᇭ㕬㕲㕹㕻㌦pproø㋺urlyeñᇾñᇳƀaes㖂㖈㌛pproø㌚qñ㌗g;晪ڀ123;Edehlmnps㖩㖬㖯ሜ㖲㖴㗀㗉㗕㗚㗟㗨㗭耻¹䂹耻²䂲耻³䂳;櫆Āos㖹㖼t;檾ub;櫘Ā;dሢ㗅ot;櫄sĀou㗏㗒l;柉b;櫗arr;楻ult;櫂ĀEe㗤㗦;櫌;抋lus;櫀ƀeiu㗴㘉㘌tƀ;enሜ㗼㘂qĀ;qሢ㖲eqĀ;q㗧㗤m;櫈Ābp㘑㘓;櫔;櫖ƀAan㘜㘠㘭rr;懙rĀhr㘦㘨ë∮Ā;oਫ਩war;椪lig耻ß䃟௡㙑㙝㙠ዎ㙳㙹\0㙾㛂\0\0\0\0\0㛛㜃\0㜉㝬\0\0\0㞇ɲ㙖\0\0㙛get;挖;䏄rë๟ƀaey㙦㙫㙰ron;䅥dil;䅣;䑂lrec;挕r;쀀𝔱Ȁeiko㚆㚝㚵㚼ǲ㚋\0㚑eĀ4fኄኁaƀ;sv㚘㚙㚛䎸ym;䏑Ācn㚢㚲kĀas㚨㚮pproø዁im»ኬsðኞĀas㚺㚮ð዁rn耻þ䃾Ǭ̟㛆⋧es膀×;bd㛏㛐㛘䃗Ā;aᤏ㛕r;樱;樰ƀeps㛡㛣㜀á⩍Ȁ;bcf҆㛬㛰㛴ot;挶ir;櫱Ā;o㛹㛼쀀𝕥rk;櫚á㍢rime;怴ƀaip㜏㜒㝤dåቈ΀adempst㜡㝍㝀㝑㝗㝜㝟ngleʀ;dlqr㜰㜱㜶㝀㝂斵own»ᶻeftĀ;e⠀㜾ñम;扜ightĀ;e㊪㝋ñၚot;旬inus;樺lus;樹b;槍ime;樻ezium;揢ƀcht㝲㝽㞁Āry㝷㝻;쀀𝓉;䑆cy;䑛rok;䅧Āio㞋㞎xô᝷headĀlr㞗㞠eftarro÷ࡏightarrow»ཝऀAHabcdfghlmoprstuw㟐㟓㟗㟤㟰㟼㠎㠜㠣㠴㡑㡝㡫㢩㣌㣒㣪㣶ròϭar;楣Ācr㟜㟢ute耻ú䃺òᅐrǣ㟪\0㟭y;䑞ve;䅭Āiy㟵㟺rc耻û䃻;䑃ƀabh㠃㠆㠋ròᎭlac;䅱aòᏃĀir㠓㠘sht;楾;쀀𝔲rave耻ù䃹š㠧㠱rĀlr㠬㠮»ॗ»ႃlk;斀Āct㠹㡍ɯ㠿\0\0㡊rnĀ;e㡅㡆挜r»㡆op;挏ri;旸Āal㡖㡚cr;䅫肻¨͉Āgp㡢㡦on;䅳f;쀀𝕦̀adhlsuᅋ㡸㡽፲㢑㢠ownáᎳarpoonĀlr㢈㢌efô㠭ighô㠯iƀ;hl㢙㢚㢜䏅»ᏺon»㢚parrows;懈ƀcit㢰㣄㣈ɯ㢶\0\0㣁rnĀ;e㢼㢽挝r»㢽op;挎ng;䅯ri;旹cr;쀀𝓊ƀdir㣙㣝㣢ot;拰lde;䅩iĀ;f㜰㣨»᠓Āam㣯㣲rò㢨l耻ü䃼angle;榧ހABDacdeflnoprsz㤜㤟㤩㤭㦵㦸㦽㧟㧤㧨㧳㧹㧽㨁㨠ròϷarĀ;v㤦㤧櫨;櫩asèϡĀnr㤲㤷grt;榜΀eknprst㓣㥆㥋㥒㥝㥤㦖appá␕othinçẖƀhir㓫⻈㥙opô⾵Ā;hᎷ㥢ïㆍĀiu㥩㥭gmá㎳Ābp㥲㦄setneqĀ;q㥽㦀쀀⊊︀;쀀⫋︀setneqĀ;q㦏㦒쀀⊋︀;쀀⫌︀Āhr㦛㦟etá㚜iangleĀlr㦪㦯eft»थight»ၑy;䐲ash»ံƀelr㧄㧒㧗ƀ;beⷪ㧋㧏ar;抻q;扚lip;拮Ābt㧜ᑨaòᑩr;쀀𝔳tré㦮suĀbp㧯㧱»ജ»൙pf;쀀𝕧roð໻tré㦴Ācu㨆㨋r;쀀𝓋Ābp㨐㨘nĀEe㦀㨖»㥾nĀEe㦒㨞»㦐igzag;榚΀cefoprs㨶㨻㩖㩛㩔㩡㩪irc;䅵Ādi㩀㩑Ābg㩅㩉ar;機eĀ;qᗺ㩏;扙erp;愘r;쀀𝔴pf;쀀𝕨Ā;eᑹ㩦atèᑹcr;쀀𝓌ૣណ㪇\0㪋\0㪐㪛\0\0㪝㪨㪫㪯\0\0㫃㫎\0㫘ៜ៟tré៑r;쀀𝔵ĀAa㪔㪗ròσrò৶;䎾ĀAa㪡㪤ròθrò৫að✓is;拻ƀdptឤ㪵㪾Āfl㪺ឩ;쀀𝕩imåឲĀAa㫇㫊ròώròਁĀcq㫒ីr;쀀𝓍Āpt៖㫜ré។Ѐacefiosu㫰㫽㬈㬌㬑㬕㬛㬡cĀuy㫶㫻te耻ý䃽;䑏Āiy㬂㬆rc;䅷;䑋n耻¥䂥r;쀀𝔶cy;䑗pf;쀀𝕪cr;쀀𝓎Ācm㬦㬩y;䑎l耻ÿ䃿Ԁacdefhiosw㭂㭈㭔㭘㭤㭩㭭㭴㭺㮀cute;䅺Āay㭍㭒ron;䅾;䐷ot;䅼Āet㭝㭡træᕟa;䎶r;쀀𝔷cy;䐶grarr;懝pf;쀀𝕫cr;쀀𝓏Ājn㮅㮇;怍j;怌'.split("").map((c) => c.charCodeAt(0))
);

// node_modules/.pnpm/entities@4.5.0/node_modules/entities/lib/esm/generated/decode-data-xml.js
var decode_data_xml_default = new Uint16Array(
  // prettier-ignore
  "Ȁaglq	\x1Bɭ\0\0p;䀦os;䀧t;䀾t;䀼uot;䀢".split("").map((c) => c.charCodeAt(0))
);

// node_modules/.pnpm/entities@4.5.0/node_modules/entities/lib/esm/decode_codepoint.js
var _a;
var decodeMap = /* @__PURE__ */ new Map([
  [0, 65533],
  // C1 Unicode control character reference replacements
  [128, 8364],
  [130, 8218],
  [131, 402],
  [132, 8222],
  [133, 8230],
  [134, 8224],
  [135, 8225],
  [136, 710],
  [137, 8240],
  [138, 352],
  [139, 8249],
  [140, 338],
  [142, 381],
  [145, 8216],
  [146, 8217],
  [147, 8220],
  [148, 8221],
  [149, 8226],
  [150, 8211],
  [151, 8212],
  [152, 732],
  [153, 8482],
  [154, 353],
  [155, 8250],
  [156, 339],
  [158, 382],
  [159, 376]
]);
var fromCodePoint = (
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition, node/no-unsupported-features/es-builtins
  (_a = String.fromCodePoint) !== null && _a !== void 0 ? _a : function(codePoint) {
    let output = "";
    if (codePoint > 65535) {
      codePoint -= 65536;
      output += String.fromCharCode(codePoint >>> 10 & 1023 | 55296);
      codePoint = 56320 | codePoint & 1023;
    }
    output += String.fromCharCode(codePoint);
    return output;
  }
);
function replaceCodePoint(codePoint) {
  var _a2;
  if (codePoint >= 55296 && codePoint <= 57343 || codePoint > 1114111) {
    return 65533;
  }
  return (_a2 = decodeMap.get(codePoint)) !== null && _a2 !== void 0 ? _a2 : codePoint;
}

// node_modules/.pnpm/entities@4.5.0/node_modules/entities/lib/esm/decode.js
var CharCodes;
(function(CharCodes2) {
  CharCodes2[CharCodes2["NUM"] = 35] = "NUM";
  CharCodes2[CharCodes2["SEMI"] = 59] = "SEMI";
  CharCodes2[CharCodes2["EQUALS"] = 61] = "EQUALS";
  CharCodes2[CharCodes2["ZERO"] = 48] = "ZERO";
  CharCodes2[CharCodes2["NINE"] = 57] = "NINE";
  CharCodes2[CharCodes2["LOWER_A"] = 97] = "LOWER_A";
  CharCodes2[CharCodes2["LOWER_F"] = 102] = "LOWER_F";
  CharCodes2[CharCodes2["LOWER_X"] = 120] = "LOWER_X";
  CharCodes2[CharCodes2["LOWER_Z"] = 122] = "LOWER_Z";
  CharCodes2[CharCodes2["UPPER_A"] = 65] = "UPPER_A";
  CharCodes2[CharCodes2["UPPER_F"] = 70] = "UPPER_F";
  CharCodes2[CharCodes2["UPPER_Z"] = 90] = "UPPER_Z";
})(CharCodes || (CharCodes = {}));
var TO_LOWER_BIT = 32;
var BinTrieFlags;
(function(BinTrieFlags2) {
  BinTrieFlags2[BinTrieFlags2["VALUE_LENGTH"] = 49152] = "VALUE_LENGTH";
  BinTrieFlags2[BinTrieFlags2["BRANCH_LENGTH"] = 16256] = "BRANCH_LENGTH";
  BinTrieFlags2[BinTrieFlags2["JUMP_TABLE"] = 127] = "JUMP_TABLE";
})(BinTrieFlags || (BinTrieFlags = {}));
function isNumber(code2) {
  return code2 >= CharCodes.ZERO && code2 <= CharCodes.NINE;
}
function isHexadecimalCharacter(code2) {
  return code2 >= CharCodes.UPPER_A && code2 <= CharCodes.UPPER_F || code2 >= CharCodes.LOWER_A && code2 <= CharCodes.LOWER_F;
}
function isAsciiAlphaNumeric(code2) {
  return code2 >= CharCodes.UPPER_A && code2 <= CharCodes.UPPER_Z || code2 >= CharCodes.LOWER_A && code2 <= CharCodes.LOWER_Z || isNumber(code2);
}
function isEntityInAttributeInvalidEnd(code2) {
  return code2 === CharCodes.EQUALS || isAsciiAlphaNumeric(code2);
}
var EntityDecoderState;
(function(EntityDecoderState2) {
  EntityDecoderState2[EntityDecoderState2["EntityStart"] = 0] = "EntityStart";
  EntityDecoderState2[EntityDecoderState2["NumericStart"] = 1] = "NumericStart";
  EntityDecoderState2[EntityDecoderState2["NumericDecimal"] = 2] = "NumericDecimal";
  EntityDecoderState2[EntityDecoderState2["NumericHex"] = 3] = "NumericHex";
  EntityDecoderState2[EntityDecoderState2["NamedEntity"] = 4] = "NamedEntity";
})(EntityDecoderState || (EntityDecoderState = {}));
var DecodingMode;
(function(DecodingMode2) {
  DecodingMode2[DecodingMode2["Legacy"] = 0] = "Legacy";
  DecodingMode2[DecodingMode2["Strict"] = 1] = "Strict";
  DecodingMode2[DecodingMode2["Attribute"] = 2] = "Attribute";
})(DecodingMode || (DecodingMode = {}));
var EntityDecoder = class {
  constructor(decodeTree, emitCodePoint, errors2) {
    this.decodeTree = decodeTree;
    this.emitCodePoint = emitCodePoint;
    this.errors = errors2;
    this.state = EntityDecoderState.EntityStart;
    this.consumed = 1;
    this.result = 0;
    this.treeIndex = 0;
    this.excess = 1;
    this.decodeMode = DecodingMode.Strict;
  }
  /** Resets the instance to make it reusable. */
  startEntity(decodeMode) {
    this.decodeMode = decodeMode;
    this.state = EntityDecoderState.EntityStart;
    this.result = 0;
    this.treeIndex = 0;
    this.excess = 1;
    this.consumed = 1;
  }
  /**
   * Write an entity to the decoder. This can be called multiple times with partial entities.
   * If the entity is incomplete, the decoder will return -1.
   *
   * Mirrors the implementation of `getDecoder`, but with the ability to stop decoding if the
   * entity is incomplete, and resume when the next string is written.
   *
   * @param string The string containing the entity (or a continuation of the entity).
   * @param offset The offset at which the entity begins. Should be 0 if this is not the first call.
   * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
   */
  write(str, offset) {
    switch (this.state) {
      case EntityDecoderState.EntityStart: {
        if (str.charCodeAt(offset) === CharCodes.NUM) {
          this.state = EntityDecoderState.NumericStart;
          this.consumed += 1;
          return this.stateNumericStart(str, offset + 1);
        }
        this.state = EntityDecoderState.NamedEntity;
        return this.stateNamedEntity(str, offset);
      }
      case EntityDecoderState.NumericStart: {
        return this.stateNumericStart(str, offset);
      }
      case EntityDecoderState.NumericDecimal: {
        return this.stateNumericDecimal(str, offset);
      }
      case EntityDecoderState.NumericHex: {
        return this.stateNumericHex(str, offset);
      }
      case EntityDecoderState.NamedEntity: {
        return this.stateNamedEntity(str, offset);
      }
    }
  }
  /**
   * Switches between the numeric decimal and hexadecimal states.
   *
   * Equivalent to the `Numeric character reference state` in the HTML spec.
   *
   * @param str The string containing the entity (or a continuation of the entity).
   * @param offset The current offset.
   * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
   */
  stateNumericStart(str, offset) {
    if (offset >= str.length) {
      return -1;
    }
    if ((str.charCodeAt(offset) | TO_LOWER_BIT) === CharCodes.LOWER_X) {
      this.state = EntityDecoderState.NumericHex;
      this.consumed += 1;
      return this.stateNumericHex(str, offset + 1);
    }
    this.state = EntityDecoderState.NumericDecimal;
    return this.stateNumericDecimal(str, offset);
  }
  addToNumericResult(str, start, end, base2) {
    if (start !== end) {
      const digitCount = end - start;
      this.result = this.result * Math.pow(base2, digitCount) + parseInt(str.substr(start, digitCount), base2);
      this.consumed += digitCount;
    }
  }
  /**
   * Parses a hexadecimal numeric entity.
   *
   * Equivalent to the `Hexademical character reference state` in the HTML spec.
   *
   * @param str The string containing the entity (or a continuation of the entity).
   * @param offset The current offset.
   * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
   */
  stateNumericHex(str, offset) {
    const startIdx = offset;
    while (offset < str.length) {
      const char = str.charCodeAt(offset);
      if (isNumber(char) || isHexadecimalCharacter(char)) {
        offset += 1;
      } else {
        this.addToNumericResult(str, startIdx, offset, 16);
        return this.emitNumericEntity(char, 3);
      }
    }
    this.addToNumericResult(str, startIdx, offset, 16);
    return -1;
  }
  /**
   * Parses a decimal numeric entity.
   *
   * Equivalent to the `Decimal character reference state` in the HTML spec.
   *
   * @param str The string containing the entity (or a continuation of the entity).
   * @param offset The current offset.
   * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
   */
  stateNumericDecimal(str, offset) {
    const startIdx = offset;
    while (offset < str.length) {
      const char = str.charCodeAt(offset);
      if (isNumber(char)) {
        offset += 1;
      } else {
        this.addToNumericResult(str, startIdx, offset, 10);
        return this.emitNumericEntity(char, 2);
      }
    }
    this.addToNumericResult(str, startIdx, offset, 10);
    return -1;
  }
  /**
   * Validate and emit a numeric entity.
   *
   * Implements the logic from the `Hexademical character reference start
   * state` and `Numeric character reference end state` in the HTML spec.
   *
   * @param lastCp The last code point of the entity. Used to see if the
   *               entity was terminated with a semicolon.
   * @param expectedLength The minimum number of characters that should be
   *                       consumed. Used to validate that at least one digit
   *                       was consumed.
   * @returns The number of characters that were consumed.
   */
  emitNumericEntity(lastCp, expectedLength) {
    var _a2;
    if (this.consumed <= expectedLength) {
      (_a2 = this.errors) === null || _a2 === void 0 ? void 0 : _a2.absenceOfDigitsInNumericCharacterReference(this.consumed);
      return 0;
    }
    if (lastCp === CharCodes.SEMI) {
      this.consumed += 1;
    } else if (this.decodeMode === DecodingMode.Strict) {
      return 0;
    }
    this.emitCodePoint(replaceCodePoint(this.result), this.consumed);
    if (this.errors) {
      if (lastCp !== CharCodes.SEMI) {
        this.errors.missingSemicolonAfterCharacterReference();
      }
      this.errors.validateNumericCharacterReference(this.result);
    }
    return this.consumed;
  }
  /**
   * Parses a named entity.
   *
   * Equivalent to the `Named character reference state` in the HTML spec.
   *
   * @param str The string containing the entity (or a continuation of the entity).
   * @param offset The current offset.
   * @returns The number of characters that were consumed, or -1 if the entity is incomplete.
   */
  stateNamedEntity(str, offset) {
    const { decodeTree } = this;
    let current = decodeTree[this.treeIndex];
    let valueLength = (current & BinTrieFlags.VALUE_LENGTH) >> 14;
    for (; offset < str.length; offset++, this.excess++) {
      const char = str.charCodeAt(offset);
      this.treeIndex = determineBranch(decodeTree, current, this.treeIndex + Math.max(1, valueLength), char);
      if (this.treeIndex < 0) {
        return this.result === 0 || // If we are parsing an attribute
        this.decodeMode === DecodingMode.Attribute && // We shouldn't have consumed any characters after the entity,
        (valueLength === 0 || // And there should be no invalid characters.
        isEntityInAttributeInvalidEnd(char)) ? 0 : this.emitNotTerminatedNamedEntity();
      }
      current = decodeTree[this.treeIndex];
      valueLength = (current & BinTrieFlags.VALUE_LENGTH) >> 14;
      if (valueLength !== 0) {
        if (char === CharCodes.SEMI) {
          return this.emitNamedEntityData(this.treeIndex, valueLength, this.consumed + this.excess);
        }
        if (this.decodeMode !== DecodingMode.Strict) {
          this.result = this.treeIndex;
          this.consumed += this.excess;
          this.excess = 0;
        }
      }
    }
    return -1;
  }
  /**
   * Emit a named entity that was not terminated with a semicolon.
   *
   * @returns The number of characters consumed.
   */
  emitNotTerminatedNamedEntity() {
    var _a2;
    const { result, decodeTree } = this;
    const valueLength = (decodeTree[result] & BinTrieFlags.VALUE_LENGTH) >> 14;
    this.emitNamedEntityData(result, valueLength, this.consumed);
    (_a2 = this.errors) === null || _a2 === void 0 ? void 0 : _a2.missingSemicolonAfterCharacterReference();
    return this.consumed;
  }
  /**
   * Emit a named entity.
   *
   * @param result The index of the entity in the decode tree.
   * @param valueLength The number of bytes in the entity.
   * @param consumed The number of characters consumed.
   *
   * @returns The number of characters consumed.
   */
  emitNamedEntityData(result, valueLength, consumed) {
    const { decodeTree } = this;
    this.emitCodePoint(valueLength === 1 ? decodeTree[result] & ~BinTrieFlags.VALUE_LENGTH : decodeTree[result + 1], consumed);
    if (valueLength === 3) {
      this.emitCodePoint(decodeTree[result + 2], consumed);
    }
    return consumed;
  }
  /**
   * Signal to the parser that the end of the input was reached.
   *
   * Remaining data will be emitted and relevant errors will be produced.
   *
   * @returns The number of characters consumed.
   */
  end() {
    var _a2;
    switch (this.state) {
      case EntityDecoderState.NamedEntity: {
        return this.result !== 0 && (this.decodeMode !== DecodingMode.Attribute || this.result === this.treeIndex) ? this.emitNotTerminatedNamedEntity() : 0;
      }
      case EntityDecoderState.NumericDecimal: {
        return this.emitNumericEntity(0, 2);
      }
      case EntityDecoderState.NumericHex: {
        return this.emitNumericEntity(0, 3);
      }
      case EntityDecoderState.NumericStart: {
        (_a2 = this.errors) === null || _a2 === void 0 ? void 0 : _a2.absenceOfDigitsInNumericCharacterReference(this.consumed);
        return 0;
      }
      case EntityDecoderState.EntityStart: {
        return 0;
      }
    }
  }
};
function getDecoder(decodeTree) {
  let ret = "";
  const decoder = new EntityDecoder(decodeTree, (str) => ret += fromCodePoint(str));
  return function decodeWithTrie(str, decodeMode) {
    let lastIndex = 0;
    let offset = 0;
    while ((offset = str.indexOf("&", offset)) >= 0) {
      ret += str.slice(lastIndex, offset);
      decoder.startEntity(decodeMode);
      const len = decoder.write(
        str,
        // Skip the "&"
        offset + 1
      );
      if (len < 0) {
        lastIndex = offset + decoder.end();
        break;
      }
      lastIndex = offset + len;
      offset = len === 0 ? lastIndex + 1 : lastIndex;
    }
    const result = ret + str.slice(lastIndex);
    ret = "";
    return result;
  };
}
function determineBranch(decodeTree, current, nodeIdx, char) {
  const branchCount = (current & BinTrieFlags.BRANCH_LENGTH) >> 7;
  const jumpOffset = current & BinTrieFlags.JUMP_TABLE;
  if (branchCount === 0) {
    return jumpOffset !== 0 && char === jumpOffset ? nodeIdx : -1;
  }
  if (jumpOffset) {
    const value = char - jumpOffset;
    return value < 0 || value >= branchCount ? -1 : decodeTree[nodeIdx + value] - 1;
  }
  let lo = nodeIdx;
  let hi = lo + branchCount - 1;
  while (lo <= hi) {
    const mid = lo + hi >>> 1;
    const midVal = decodeTree[mid];
    if (midVal < char) {
      lo = mid + 1;
    } else if (midVal > char) {
      hi = mid - 1;
    } else {
      return decodeTree[mid + branchCount];
    }
  }
  return -1;
}
var htmlDecoder = getDecoder(decode_data_html_default);
var xmlDecoder = getDecoder(decode_data_xml_default);
function decodeHTML(str, mode = DecodingMode.Legacy) {
  return htmlDecoder(str, mode);
}
function decodeHTMLStrict(str) {
  return htmlDecoder(str, DecodingMode.Strict);
}

// node_modules/.pnpm/entities@4.5.0/node_modules/entities/lib/esm/generated/encode-html.js
function restoreDiff(arr) {
  for (let i = 1; i < arr.length; i++) {
    arr[i][0] += arr[i - 1][0] + 1;
  }
  return arr;
}
var encode_html_default = new Map(/* @__PURE__ */ restoreDiff([[9, "&Tab;"], [0, "&NewLine;"], [22, "&excl;"], [0, "&quot;"], [0, "&num;"], [0, "&dollar;"], [0, "&percnt;"], [0, "&amp;"], [0, "&apos;"], [0, "&lpar;"], [0, "&rpar;"], [0, "&ast;"], [0, "&plus;"], [0, "&comma;"], [1, "&period;"], [0, "&sol;"], [10, "&colon;"], [0, "&semi;"], [0, { v: "&lt;", n: 8402, o: "&nvlt;" }], [0, { v: "&equals;", n: 8421, o: "&bne;" }], [0, { v: "&gt;", n: 8402, o: "&nvgt;" }], [0, "&quest;"], [0, "&commat;"], [26, "&lbrack;"], [0, "&bsol;"], [0, "&rbrack;"], [0, "&Hat;"], [0, "&lowbar;"], [0, "&DiacriticalGrave;"], [5, { n: 106, o: "&fjlig;" }], [20, "&lbrace;"], [0, "&verbar;"], [0, "&rbrace;"], [34, "&nbsp;"], [0, "&iexcl;"], [0, "&cent;"], [0, "&pound;"], [0, "&curren;"], [0, "&yen;"], [0, "&brvbar;"], [0, "&sect;"], [0, "&die;"], [0, "&copy;"], [0, "&ordf;"], [0, "&laquo;"], [0, "&not;"], [0, "&shy;"], [0, "&circledR;"], [0, "&macr;"], [0, "&deg;"], [0, "&PlusMinus;"], [0, "&sup2;"], [0, "&sup3;"], [0, "&acute;"], [0, "&micro;"], [0, "&para;"], [0, "&centerdot;"], [0, "&cedil;"], [0, "&sup1;"], [0, "&ordm;"], [0, "&raquo;"], [0, "&frac14;"], [0, "&frac12;"], [0, "&frac34;"], [0, "&iquest;"], [0, "&Agrave;"], [0, "&Aacute;"], [0, "&Acirc;"], [0, "&Atilde;"], [0, "&Auml;"], [0, "&angst;"], [0, "&AElig;"], [0, "&Ccedil;"], [0, "&Egrave;"], [0, "&Eacute;"], [0, "&Ecirc;"], [0, "&Euml;"], [0, "&Igrave;"], [0, "&Iacute;"], [0, "&Icirc;"], [0, "&Iuml;"], [0, "&ETH;"], [0, "&Ntilde;"], [0, "&Ograve;"], [0, "&Oacute;"], [0, "&Ocirc;"], [0, "&Otilde;"], [0, "&Ouml;"], [0, "&times;"], [0, "&Oslash;"], [0, "&Ugrave;"], [0, "&Uacute;"], [0, "&Ucirc;"], [0, "&Uuml;"], [0, "&Yacute;"], [0, "&THORN;"], [0, "&szlig;"], [0, "&agrave;"], [0, "&aacute;"], [0, "&acirc;"], [0, "&atilde;"], [0, "&auml;"], [0, "&aring;"], [0, "&aelig;"], [0, "&ccedil;"], [0, "&egrave;"], [0, "&eacute;"], [0, "&ecirc;"], [0, "&euml;"], [0, "&igrave;"], [0, "&iacute;"], [0, "&icirc;"], [0, "&iuml;"], [0, "&eth;"], [0, "&ntilde;"], [0, "&ograve;"], [0, "&oacute;"], [0, "&ocirc;"], [0, "&otilde;"], [0, "&ouml;"], [0, "&div;"], [0, "&oslash;"], [0, "&ugrave;"], [0, "&uacute;"], [0, "&ucirc;"], [0, "&uuml;"], [0, "&yacute;"], [0, "&thorn;"], [0, "&yuml;"], [0, "&Amacr;"], [0, "&amacr;"], [0, "&Abreve;"], [0, "&abreve;"], [0, "&Aogon;"], [0, "&aogon;"], [0, "&Cacute;"], [0, "&cacute;"], [0, "&Ccirc;"], [0, "&ccirc;"], [0, "&Cdot;"], [0, "&cdot;"], [0, "&Ccaron;"], [0, "&ccaron;"], [0, "&Dcaron;"], [0, "&dcaron;"], [0, "&Dstrok;"], [0, "&dstrok;"], [0, "&Emacr;"], [0, "&emacr;"], [2, "&Edot;"], [0, "&edot;"], [0, "&Eogon;"], [0, "&eogon;"], [0, "&Ecaron;"], [0, "&ecaron;"], [0, "&Gcirc;"], [0, "&gcirc;"], [0, "&Gbreve;"], [0, "&gbreve;"], [0, "&Gdot;"], [0, "&gdot;"], [0, "&Gcedil;"], [1, "&Hcirc;"], [0, "&hcirc;"], [0, "&Hstrok;"], [0, "&hstrok;"], [0, "&Itilde;"], [0, "&itilde;"], [0, "&Imacr;"], [0, "&imacr;"], [2, "&Iogon;"], [0, "&iogon;"], [0, "&Idot;"], [0, "&imath;"], [0, "&IJlig;"], [0, "&ijlig;"], [0, "&Jcirc;"], [0, "&jcirc;"], [0, "&Kcedil;"], [0, "&kcedil;"], [0, "&kgreen;"], [0, "&Lacute;"], [0, "&lacute;"], [0, "&Lcedil;"], [0, "&lcedil;"], [0, "&Lcaron;"], [0, "&lcaron;"], [0, "&Lmidot;"], [0, "&lmidot;"], [0, "&Lstrok;"], [0, "&lstrok;"], [0, "&Nacute;"], [0, "&nacute;"], [0, "&Ncedil;"], [0, "&ncedil;"], [0, "&Ncaron;"], [0, "&ncaron;"], [0, "&napos;"], [0, "&ENG;"], [0, "&eng;"], [0, "&Omacr;"], [0, "&omacr;"], [2, "&Odblac;"], [0, "&odblac;"], [0, "&OElig;"], [0, "&oelig;"], [0, "&Racute;"], [0, "&racute;"], [0, "&Rcedil;"], [0, "&rcedil;"], [0, "&Rcaron;"], [0, "&rcaron;"], [0, "&Sacute;"], [0, "&sacute;"], [0, "&Scirc;"], [0, "&scirc;"], [0, "&Scedil;"], [0, "&scedil;"], [0, "&Scaron;"], [0, "&scaron;"], [0, "&Tcedil;"], [0, "&tcedil;"], [0, "&Tcaron;"], [0, "&tcaron;"], [0, "&Tstrok;"], [0, "&tstrok;"], [0, "&Utilde;"], [0, "&utilde;"], [0, "&Umacr;"], [0, "&umacr;"], [0, "&Ubreve;"], [0, "&ubreve;"], [0, "&Uring;"], [0, "&uring;"], [0, "&Udblac;"], [0, "&udblac;"], [0, "&Uogon;"], [0, "&uogon;"], [0, "&Wcirc;"], [0, "&wcirc;"], [0, "&Ycirc;"], [0, "&ycirc;"], [0, "&Yuml;"], [0, "&Zacute;"], [0, "&zacute;"], [0, "&Zdot;"], [0, "&zdot;"], [0, "&Zcaron;"], [0, "&zcaron;"], [19, "&fnof;"], [34, "&imped;"], [63, "&gacute;"], [65, "&jmath;"], [142, "&circ;"], [0, "&caron;"], [16, "&breve;"], [0, "&DiacriticalDot;"], [0, "&ring;"], [0, "&ogon;"], [0, "&DiacriticalTilde;"], [0, "&dblac;"], [51, "&DownBreve;"], [127, "&Alpha;"], [0, "&Beta;"], [0, "&Gamma;"], [0, "&Delta;"], [0, "&Epsilon;"], [0, "&Zeta;"], [0, "&Eta;"], [0, "&Theta;"], [0, "&Iota;"], [0, "&Kappa;"], [0, "&Lambda;"], [0, "&Mu;"], [0, "&Nu;"], [0, "&Xi;"], [0, "&Omicron;"], [0, "&Pi;"], [0, "&Rho;"], [1, "&Sigma;"], [0, "&Tau;"], [0, "&Upsilon;"], [0, "&Phi;"], [0, "&Chi;"], [0, "&Psi;"], [0, "&ohm;"], [7, "&alpha;"], [0, "&beta;"], [0, "&gamma;"], [0, "&delta;"], [0, "&epsi;"], [0, "&zeta;"], [0, "&eta;"], [0, "&theta;"], [0, "&iota;"], [0, "&kappa;"], [0, "&lambda;"], [0, "&mu;"], [0, "&nu;"], [0, "&xi;"], [0, "&omicron;"], [0, "&pi;"], [0, "&rho;"], [0, "&sigmaf;"], [0, "&sigma;"], [0, "&tau;"], [0, "&upsi;"], [0, "&phi;"], [0, "&chi;"], [0, "&psi;"], [0, "&omega;"], [7, "&thetasym;"], [0, "&Upsi;"], [2, "&phiv;"], [0, "&piv;"], [5, "&Gammad;"], [0, "&digamma;"], [18, "&kappav;"], [0, "&rhov;"], [3, "&epsiv;"], [0, "&backepsilon;"], [10, "&IOcy;"], [0, "&DJcy;"], [0, "&GJcy;"], [0, "&Jukcy;"], [0, "&DScy;"], [0, "&Iukcy;"], [0, "&YIcy;"], [0, "&Jsercy;"], [0, "&LJcy;"], [0, "&NJcy;"], [0, "&TSHcy;"], [0, "&KJcy;"], [1, "&Ubrcy;"], [0, "&DZcy;"], [0, "&Acy;"], [0, "&Bcy;"], [0, "&Vcy;"], [0, "&Gcy;"], [0, "&Dcy;"], [0, "&IEcy;"], [0, "&ZHcy;"], [0, "&Zcy;"], [0, "&Icy;"], [0, "&Jcy;"], [0, "&Kcy;"], [0, "&Lcy;"], [0, "&Mcy;"], [0, "&Ncy;"], [0, "&Ocy;"], [0, "&Pcy;"], [0, "&Rcy;"], [0, "&Scy;"], [0, "&Tcy;"], [0, "&Ucy;"], [0, "&Fcy;"], [0, "&KHcy;"], [0, "&TScy;"], [0, "&CHcy;"], [0, "&SHcy;"], [0, "&SHCHcy;"], [0, "&HARDcy;"], [0, "&Ycy;"], [0, "&SOFTcy;"], [0, "&Ecy;"], [0, "&YUcy;"], [0, "&YAcy;"], [0, "&acy;"], [0, "&bcy;"], [0, "&vcy;"], [0, "&gcy;"], [0, "&dcy;"], [0, "&iecy;"], [0, "&zhcy;"], [0, "&zcy;"], [0, "&icy;"], [0, "&jcy;"], [0, "&kcy;"], [0, "&lcy;"], [0, "&mcy;"], [0, "&ncy;"], [0, "&ocy;"], [0, "&pcy;"], [0, "&rcy;"], [0, "&scy;"], [0, "&tcy;"], [0, "&ucy;"], [0, "&fcy;"], [0, "&khcy;"], [0, "&tscy;"], [0, "&chcy;"], [0, "&shcy;"], [0, "&shchcy;"], [0, "&hardcy;"], [0, "&ycy;"], [0, "&softcy;"], [0, "&ecy;"], [0, "&yucy;"], [0, "&yacy;"], [1, "&iocy;"], [0, "&djcy;"], [0, "&gjcy;"], [0, "&jukcy;"], [0, "&dscy;"], [0, "&iukcy;"], [0, "&yicy;"], [0, "&jsercy;"], [0, "&ljcy;"], [0, "&njcy;"], [0, "&tshcy;"], [0, "&kjcy;"], [1, "&ubrcy;"], [0, "&dzcy;"], [7074, "&ensp;"], [0, "&emsp;"], [0, "&emsp13;"], [0, "&emsp14;"], [1, "&numsp;"], [0, "&puncsp;"], [0, "&ThinSpace;"], [0, "&hairsp;"], [0, "&NegativeMediumSpace;"], [0, "&zwnj;"], [0, "&zwj;"], [0, "&lrm;"], [0, "&rlm;"], [0, "&dash;"], [2, "&ndash;"], [0, "&mdash;"], [0, "&horbar;"], [0, "&Verbar;"], [1, "&lsquo;"], [0, "&CloseCurlyQuote;"], [0, "&lsquor;"], [1, "&ldquo;"], [0, "&CloseCurlyDoubleQuote;"], [0, "&bdquo;"], [1, "&dagger;"], [0, "&Dagger;"], [0, "&bull;"], [2, "&nldr;"], [0, "&hellip;"], [9, "&permil;"], [0, "&pertenk;"], [0, "&prime;"], [0, "&Prime;"], [0, "&tprime;"], [0, "&backprime;"], [3, "&lsaquo;"], [0, "&rsaquo;"], [3, "&oline;"], [2, "&caret;"], [1, "&hybull;"], [0, "&frasl;"], [10, "&bsemi;"], [7, "&qprime;"], [7, { v: "&MediumSpace;", n: 8202, o: "&ThickSpace;" }], [0, "&NoBreak;"], [0, "&af;"], [0, "&InvisibleTimes;"], [0, "&ic;"], [72, "&euro;"], [46, "&tdot;"], [0, "&DotDot;"], [37, "&complexes;"], [2, "&incare;"], [4, "&gscr;"], [0, "&hamilt;"], [0, "&Hfr;"], [0, "&Hopf;"], [0, "&planckh;"], [0, "&hbar;"], [0, "&imagline;"], [0, "&Ifr;"], [0, "&lagran;"], [0, "&ell;"], [1, "&naturals;"], [0, "&numero;"], [0, "&copysr;"], [0, "&weierp;"], [0, "&Popf;"], [0, "&Qopf;"], [0, "&realine;"], [0, "&real;"], [0, "&reals;"], [0, "&rx;"], [3, "&trade;"], [1, "&integers;"], [2, "&mho;"], [0, "&zeetrf;"], [0, "&iiota;"], [2, "&bernou;"], [0, "&Cayleys;"], [1, "&escr;"], [0, "&Escr;"], [0, "&Fouriertrf;"], [1, "&Mellintrf;"], [0, "&order;"], [0, "&alefsym;"], [0, "&beth;"], [0, "&gimel;"], [0, "&daleth;"], [12, "&CapitalDifferentialD;"], [0, "&dd;"], [0, "&ee;"], [0, "&ii;"], [10, "&frac13;"], [0, "&frac23;"], [0, "&frac15;"], [0, "&frac25;"], [0, "&frac35;"], [0, "&frac45;"], [0, "&frac16;"], [0, "&frac56;"], [0, "&frac18;"], [0, "&frac38;"], [0, "&frac58;"], [0, "&frac78;"], [49, "&larr;"], [0, "&ShortUpArrow;"], [0, "&rarr;"], [0, "&darr;"], [0, "&harr;"], [0, "&updownarrow;"], [0, "&nwarr;"], [0, "&nearr;"], [0, "&LowerRightArrow;"], [0, "&LowerLeftArrow;"], [0, "&nlarr;"], [0, "&nrarr;"], [1, { v: "&rarrw;", n: 824, o: "&nrarrw;" }], [0, "&Larr;"], [0, "&Uarr;"], [0, "&Rarr;"], [0, "&Darr;"], [0, "&larrtl;"], [0, "&rarrtl;"], [0, "&LeftTeeArrow;"], [0, "&mapstoup;"], [0, "&map;"], [0, "&DownTeeArrow;"], [1, "&hookleftarrow;"], [0, "&hookrightarrow;"], [0, "&larrlp;"], [0, "&looparrowright;"], [0, "&harrw;"], [0, "&nharr;"], [1, "&lsh;"], [0, "&rsh;"], [0, "&ldsh;"], [0, "&rdsh;"], [1, "&crarr;"], [0, "&cularr;"], [0, "&curarr;"], [2, "&circlearrowleft;"], [0, "&circlearrowright;"], [0, "&leftharpoonup;"], [0, "&DownLeftVector;"], [0, "&RightUpVector;"], [0, "&LeftUpVector;"], [0, "&rharu;"], [0, "&DownRightVector;"], [0, "&dharr;"], [0, "&dharl;"], [0, "&RightArrowLeftArrow;"], [0, "&udarr;"], [0, "&LeftArrowRightArrow;"], [0, "&leftleftarrows;"], [0, "&upuparrows;"], [0, "&rightrightarrows;"], [0, "&ddarr;"], [0, "&leftrightharpoons;"], [0, "&Equilibrium;"], [0, "&nlArr;"], [0, "&nhArr;"], [0, "&nrArr;"], [0, "&DoubleLeftArrow;"], [0, "&DoubleUpArrow;"], [0, "&DoubleRightArrow;"], [0, "&dArr;"], [0, "&DoubleLeftRightArrow;"], [0, "&DoubleUpDownArrow;"], [0, "&nwArr;"], [0, "&neArr;"], [0, "&seArr;"], [0, "&swArr;"], [0, "&lAarr;"], [0, "&rAarr;"], [1, "&zigrarr;"], [6, "&larrb;"], [0, "&rarrb;"], [15, "&DownArrowUpArrow;"], [7, "&loarr;"], [0, "&roarr;"], [0, "&hoarr;"], [0, "&forall;"], [0, "&comp;"], [0, { v: "&part;", n: 824, o: "&npart;" }], [0, "&exist;"], [0, "&nexist;"], [0, "&empty;"], [1, "&Del;"], [0, "&Element;"], [0, "&NotElement;"], [1, "&ni;"], [0, "&notni;"], [2, "&prod;"], [0, "&coprod;"], [0, "&sum;"], [0, "&minus;"], [0, "&MinusPlus;"], [0, "&dotplus;"], [1, "&Backslash;"], [0, "&lowast;"], [0, "&compfn;"], [1, "&radic;"], [2, "&prop;"], [0, "&infin;"], [0, "&angrt;"], [0, { v: "&ang;", n: 8402, o: "&nang;" }], [0, "&angmsd;"], [0, "&angsph;"], [0, "&mid;"], [0, "&nmid;"], [0, "&DoubleVerticalBar;"], [0, "&NotDoubleVerticalBar;"], [0, "&and;"], [0, "&or;"], [0, { v: "&cap;", n: 65024, o: "&caps;" }], [0, { v: "&cup;", n: 65024, o: "&cups;" }], [0, "&int;"], [0, "&Int;"], [0, "&iiint;"], [0, "&conint;"], [0, "&Conint;"], [0, "&Cconint;"], [0, "&cwint;"], [0, "&ClockwiseContourIntegral;"], [0, "&awconint;"], [0, "&there4;"], [0, "&becaus;"], [0, "&ratio;"], [0, "&Colon;"], [0, "&dotminus;"], [1, "&mDDot;"], [0, "&homtht;"], [0, { v: "&sim;", n: 8402, o: "&nvsim;" }], [0, { v: "&backsim;", n: 817, o: "&race;" }], [0, { v: "&ac;", n: 819, o: "&acE;" }], [0, "&acd;"], [0, "&VerticalTilde;"], [0, "&NotTilde;"], [0, { v: "&eqsim;", n: 824, o: "&nesim;" }], [0, "&sime;"], [0, "&NotTildeEqual;"], [0, "&cong;"], [0, "&simne;"], [0, "&ncong;"], [0, "&ap;"], [0, "&nap;"], [0, "&ape;"], [0, { v: "&apid;", n: 824, o: "&napid;" }], [0, "&backcong;"], [0, { v: "&asympeq;", n: 8402, o: "&nvap;" }], [0, { v: "&bump;", n: 824, o: "&nbump;" }], [0, { v: "&bumpe;", n: 824, o: "&nbumpe;" }], [0, { v: "&doteq;", n: 824, o: "&nedot;" }], [0, "&doteqdot;"], [0, "&efDot;"], [0, "&erDot;"], [0, "&Assign;"], [0, "&ecolon;"], [0, "&ecir;"], [0, "&circeq;"], [1, "&wedgeq;"], [0, "&veeeq;"], [1, "&triangleq;"], [2, "&equest;"], [0, "&ne;"], [0, { v: "&Congruent;", n: 8421, o: "&bnequiv;" }], [0, "&nequiv;"], [1, { v: "&le;", n: 8402, o: "&nvle;" }], [0, { v: "&ge;", n: 8402, o: "&nvge;" }], [0, { v: "&lE;", n: 824, o: "&nlE;" }], [0, { v: "&gE;", n: 824, o: "&ngE;" }], [0, { v: "&lnE;", n: 65024, o: "&lvertneqq;" }], [0, { v: "&gnE;", n: 65024, o: "&gvertneqq;" }], [0, { v: "&ll;", n: new Map(/* @__PURE__ */ restoreDiff([[824, "&nLtv;"], [7577, "&nLt;"]])) }], [0, { v: "&gg;", n: new Map(/* @__PURE__ */ restoreDiff([[824, "&nGtv;"], [7577, "&nGt;"]])) }], [0, "&between;"], [0, "&NotCupCap;"], [0, "&nless;"], [0, "&ngt;"], [0, "&nle;"], [0, "&nge;"], [0, "&lesssim;"], [0, "&GreaterTilde;"], [0, "&nlsim;"], [0, "&ngsim;"], [0, "&LessGreater;"], [0, "&gl;"], [0, "&NotLessGreater;"], [0, "&NotGreaterLess;"], [0, "&pr;"], [0, "&sc;"], [0, "&prcue;"], [0, "&sccue;"], [0, "&PrecedesTilde;"], [0, { v: "&scsim;", n: 824, o: "&NotSucceedsTilde;" }], [0, "&NotPrecedes;"], [0, "&NotSucceeds;"], [0, { v: "&sub;", n: 8402, o: "&NotSubset;" }], [0, { v: "&sup;", n: 8402, o: "&NotSuperset;" }], [0, "&nsub;"], [0, "&nsup;"], [0, "&sube;"], [0, "&supe;"], [0, "&NotSubsetEqual;"], [0, "&NotSupersetEqual;"], [0, { v: "&subne;", n: 65024, o: "&varsubsetneq;" }], [0, { v: "&supne;", n: 65024, o: "&varsupsetneq;" }], [1, "&cupdot;"], [0, "&UnionPlus;"], [0, { v: "&sqsub;", n: 824, o: "&NotSquareSubset;" }], [0, { v: "&sqsup;", n: 824, o: "&NotSquareSuperset;" }], [0, "&sqsube;"], [0, "&sqsupe;"], [0, { v: "&sqcap;", n: 65024, o: "&sqcaps;" }], [0, { v: "&sqcup;", n: 65024, o: "&sqcups;" }], [0, "&CirclePlus;"], [0, "&CircleMinus;"], [0, "&CircleTimes;"], [0, "&osol;"], [0, "&CircleDot;"], [0, "&circledcirc;"], [0, "&circledast;"], [1, "&circleddash;"], [0, "&boxplus;"], [0, "&boxminus;"], [0, "&boxtimes;"], [0, "&dotsquare;"], [0, "&RightTee;"], [0, "&dashv;"], [0, "&DownTee;"], [0, "&bot;"], [1, "&models;"], [0, "&DoubleRightTee;"], [0, "&Vdash;"], [0, "&Vvdash;"], [0, "&VDash;"], [0, "&nvdash;"], [0, "&nvDash;"], [0, "&nVdash;"], [0, "&nVDash;"], [0, "&prurel;"], [1, "&LeftTriangle;"], [0, "&RightTriangle;"], [0, { v: "&LeftTriangleEqual;", n: 8402, o: "&nvltrie;" }], [0, { v: "&RightTriangleEqual;", n: 8402, o: "&nvrtrie;" }], [0, "&origof;"], [0, "&imof;"], [0, "&multimap;"], [0, "&hercon;"], [0, "&intcal;"], [0, "&veebar;"], [1, "&barvee;"], [0, "&angrtvb;"], [0, "&lrtri;"], [0, "&bigwedge;"], [0, "&bigvee;"], [0, "&bigcap;"], [0, "&bigcup;"], [0, "&diam;"], [0, "&sdot;"], [0, "&sstarf;"], [0, "&divideontimes;"], [0, "&bowtie;"], [0, "&ltimes;"], [0, "&rtimes;"], [0, "&leftthreetimes;"], [0, "&rightthreetimes;"], [0, "&backsimeq;"], [0, "&curlyvee;"], [0, "&curlywedge;"], [0, "&Sub;"], [0, "&Sup;"], [0, "&Cap;"], [0, "&Cup;"], [0, "&fork;"], [0, "&epar;"], [0, "&lessdot;"], [0, "&gtdot;"], [0, { v: "&Ll;", n: 824, o: "&nLl;" }], [0, { v: "&Gg;", n: 824, o: "&nGg;" }], [0, { v: "&leg;", n: 65024, o: "&lesg;" }], [0, { v: "&gel;", n: 65024, o: "&gesl;" }], [2, "&cuepr;"], [0, "&cuesc;"], [0, "&NotPrecedesSlantEqual;"], [0, "&NotSucceedsSlantEqual;"], [0, "&NotSquareSubsetEqual;"], [0, "&NotSquareSupersetEqual;"], [2, "&lnsim;"], [0, "&gnsim;"], [0, "&precnsim;"], [0, "&scnsim;"], [0, "&nltri;"], [0, "&NotRightTriangle;"], [0, "&nltrie;"], [0, "&NotRightTriangleEqual;"], [0, "&vellip;"], [0, "&ctdot;"], [0, "&utdot;"], [0, "&dtdot;"], [0, "&disin;"], [0, "&isinsv;"], [0, "&isins;"], [0, { v: "&isindot;", n: 824, o: "&notindot;" }], [0, "&notinvc;"], [0, "&notinvb;"], [1, { v: "&isinE;", n: 824, o: "&notinE;" }], [0, "&nisd;"], [0, "&xnis;"], [0, "&nis;"], [0, "&notnivc;"], [0, "&notnivb;"], [6, "&barwed;"], [0, "&Barwed;"], [1, "&lceil;"], [0, "&rceil;"], [0, "&LeftFloor;"], [0, "&rfloor;"], [0, "&drcrop;"], [0, "&dlcrop;"], [0, "&urcrop;"], [0, "&ulcrop;"], [0, "&bnot;"], [1, "&profline;"], [0, "&profsurf;"], [1, "&telrec;"], [0, "&target;"], [5, "&ulcorn;"], [0, "&urcorn;"], [0, "&dlcorn;"], [0, "&drcorn;"], [2, "&frown;"], [0, "&smile;"], [9, "&cylcty;"], [0, "&profalar;"], [7, "&topbot;"], [6, "&ovbar;"], [1, "&solbar;"], [60, "&angzarr;"], [51, "&lmoustache;"], [0, "&rmoustache;"], [2, "&OverBracket;"], [0, "&bbrk;"], [0, "&bbrktbrk;"], [37, "&OverParenthesis;"], [0, "&UnderParenthesis;"], [0, "&OverBrace;"], [0, "&UnderBrace;"], [2, "&trpezium;"], [4, "&elinters;"], [59, "&blank;"], [164, "&circledS;"], [55, "&boxh;"], [1, "&boxv;"], [9, "&boxdr;"], [3, "&boxdl;"], [3, "&boxur;"], [3, "&boxul;"], [3, "&boxvr;"], [7, "&boxvl;"], [7, "&boxhd;"], [7, "&boxhu;"], [7, "&boxvh;"], [19, "&boxH;"], [0, "&boxV;"], [0, "&boxdR;"], [0, "&boxDr;"], [0, "&boxDR;"], [0, "&boxdL;"], [0, "&boxDl;"], [0, "&boxDL;"], [0, "&boxuR;"], [0, "&boxUr;"], [0, "&boxUR;"], [0, "&boxuL;"], [0, "&boxUl;"], [0, "&boxUL;"], [0, "&boxvR;"], [0, "&boxVr;"], [0, "&boxVR;"], [0, "&boxvL;"], [0, "&boxVl;"], [0, "&boxVL;"], [0, "&boxHd;"], [0, "&boxhD;"], [0, "&boxHD;"], [0, "&boxHu;"], [0, "&boxhU;"], [0, "&boxHU;"], [0, "&boxvH;"], [0, "&boxVh;"], [0, "&boxVH;"], [19, "&uhblk;"], [3, "&lhblk;"], [3, "&block;"], [8, "&blk14;"], [0, "&blk12;"], [0, "&blk34;"], [13, "&square;"], [8, "&blacksquare;"], [0, "&EmptyVerySmallSquare;"], [1, "&rect;"], [0, "&marker;"], [2, "&fltns;"], [1, "&bigtriangleup;"], [0, "&blacktriangle;"], [0, "&triangle;"], [2, "&blacktriangleright;"], [0, "&rtri;"], [3, "&bigtriangledown;"], [0, "&blacktriangledown;"], [0, "&dtri;"], [2, "&blacktriangleleft;"], [0, "&ltri;"], [6, "&loz;"], [0, "&cir;"], [32, "&tridot;"], [2, "&bigcirc;"], [8, "&ultri;"], [0, "&urtri;"], [0, "&lltri;"], [0, "&EmptySmallSquare;"], [0, "&FilledSmallSquare;"], [8, "&bigstar;"], [0, "&star;"], [7, "&phone;"], [49, "&female;"], [1, "&male;"], [29, "&spades;"], [2, "&clubs;"], [1, "&hearts;"], [0, "&diamondsuit;"], [3, "&sung;"], [2, "&flat;"], [0, "&natural;"], [0, "&sharp;"], [163, "&check;"], [3, "&cross;"], [8, "&malt;"], [21, "&sext;"], [33, "&VerticalSeparator;"], [25, "&lbbrk;"], [0, "&rbbrk;"], [84, "&bsolhsub;"], [0, "&suphsol;"], [28, "&LeftDoubleBracket;"], [0, "&RightDoubleBracket;"], [0, "&lang;"], [0, "&rang;"], [0, "&Lang;"], [0, "&Rang;"], [0, "&loang;"], [0, "&roang;"], [7, "&longleftarrow;"], [0, "&longrightarrow;"], [0, "&longleftrightarrow;"], [0, "&DoubleLongLeftArrow;"], [0, "&DoubleLongRightArrow;"], [0, "&DoubleLongLeftRightArrow;"], [1, "&longmapsto;"], [2, "&dzigrarr;"], [258, "&nvlArr;"], [0, "&nvrArr;"], [0, "&nvHarr;"], [0, "&Map;"], [6, "&lbarr;"], [0, "&bkarow;"], [0, "&lBarr;"], [0, "&dbkarow;"], [0, "&drbkarow;"], [0, "&DDotrahd;"], [0, "&UpArrowBar;"], [0, "&DownArrowBar;"], [2, "&Rarrtl;"], [2, "&latail;"], [0, "&ratail;"], [0, "&lAtail;"], [0, "&rAtail;"], [0, "&larrfs;"], [0, "&rarrfs;"], [0, "&larrbfs;"], [0, "&rarrbfs;"], [2, "&nwarhk;"], [0, "&nearhk;"], [0, "&hksearow;"], [0, "&hkswarow;"], [0, "&nwnear;"], [0, "&nesear;"], [0, "&seswar;"], [0, "&swnwar;"], [8, { v: "&rarrc;", n: 824, o: "&nrarrc;" }], [1, "&cudarrr;"], [0, "&ldca;"], [0, "&rdca;"], [0, "&cudarrl;"], [0, "&larrpl;"], [2, "&curarrm;"], [0, "&cularrp;"], [7, "&rarrpl;"], [2, "&harrcir;"], [0, "&Uarrocir;"], [0, "&lurdshar;"], [0, "&ldrushar;"], [2, "&LeftRightVector;"], [0, "&RightUpDownVector;"], [0, "&DownLeftRightVector;"], [0, "&LeftUpDownVector;"], [0, "&LeftVectorBar;"], [0, "&RightVectorBar;"], [0, "&RightUpVectorBar;"], [0, "&RightDownVectorBar;"], [0, "&DownLeftVectorBar;"], [0, "&DownRightVectorBar;"], [0, "&LeftUpVectorBar;"], [0, "&LeftDownVectorBar;"], [0, "&LeftTeeVector;"], [0, "&RightTeeVector;"], [0, "&RightUpTeeVector;"], [0, "&RightDownTeeVector;"], [0, "&DownLeftTeeVector;"], [0, "&DownRightTeeVector;"], [0, "&LeftUpTeeVector;"], [0, "&LeftDownTeeVector;"], [0, "&lHar;"], [0, "&uHar;"], [0, "&rHar;"], [0, "&dHar;"], [0, "&luruhar;"], [0, "&ldrdhar;"], [0, "&ruluhar;"], [0, "&rdldhar;"], [0, "&lharul;"], [0, "&llhard;"], [0, "&rharul;"], [0, "&lrhard;"], [0, "&udhar;"], [0, "&duhar;"], [0, "&RoundImplies;"], [0, "&erarr;"], [0, "&simrarr;"], [0, "&larrsim;"], [0, "&rarrsim;"], [0, "&rarrap;"], [0, "&ltlarr;"], [1, "&gtrarr;"], [0, "&subrarr;"], [1, "&suplarr;"], [0, "&lfisht;"], [0, "&rfisht;"], [0, "&ufisht;"], [0, "&dfisht;"], [5, "&lopar;"], [0, "&ropar;"], [4, "&lbrke;"], [0, "&rbrke;"], [0, "&lbrkslu;"], [0, "&rbrksld;"], [0, "&lbrksld;"], [0, "&rbrkslu;"], [0, "&langd;"], [0, "&rangd;"], [0, "&lparlt;"], [0, "&rpargt;"], [0, "&gtlPar;"], [0, "&ltrPar;"], [3, "&vzigzag;"], [1, "&vangrt;"], [0, "&angrtvbd;"], [6, "&ange;"], [0, "&range;"], [0, "&dwangle;"], [0, "&uwangle;"], [0, "&angmsdaa;"], [0, "&angmsdab;"], [0, "&angmsdac;"], [0, "&angmsdad;"], [0, "&angmsdae;"], [0, "&angmsdaf;"], [0, "&angmsdag;"], [0, "&angmsdah;"], [0, "&bemptyv;"], [0, "&demptyv;"], [0, "&cemptyv;"], [0, "&raemptyv;"], [0, "&laemptyv;"], [0, "&ohbar;"], [0, "&omid;"], [0, "&opar;"], [1, "&operp;"], [1, "&olcross;"], [0, "&odsold;"], [1, "&olcir;"], [0, "&ofcir;"], [0, "&olt;"], [0, "&ogt;"], [0, "&cirscir;"], [0, "&cirE;"], [0, "&solb;"], [0, "&bsolb;"], [3, "&boxbox;"], [3, "&trisb;"], [0, "&rtriltri;"], [0, { v: "&LeftTriangleBar;", n: 824, o: "&NotLeftTriangleBar;" }], [0, { v: "&RightTriangleBar;", n: 824, o: "&NotRightTriangleBar;" }], [11, "&iinfin;"], [0, "&infintie;"], [0, "&nvinfin;"], [4, "&eparsl;"], [0, "&smeparsl;"], [0, "&eqvparsl;"], [5, "&blacklozenge;"], [8, "&RuleDelayed;"], [1, "&dsol;"], [9, "&bigodot;"], [0, "&bigoplus;"], [0, "&bigotimes;"], [1, "&biguplus;"], [1, "&bigsqcup;"], [5, "&iiiint;"], [0, "&fpartint;"], [2, "&cirfnint;"], [0, "&awint;"], [0, "&rppolint;"], [0, "&scpolint;"], [0, "&npolint;"], [0, "&pointint;"], [0, "&quatint;"], [0, "&intlarhk;"], [10, "&pluscir;"], [0, "&plusacir;"], [0, "&simplus;"], [0, "&plusdu;"], [0, "&plussim;"], [0, "&plustwo;"], [1, "&mcomma;"], [0, "&minusdu;"], [2, "&loplus;"], [0, "&roplus;"], [0, "&Cross;"], [0, "&timesd;"], [0, "&timesbar;"], [1, "&smashp;"], [0, "&lotimes;"], [0, "&rotimes;"], [0, "&otimesas;"], [0, "&Otimes;"], [0, "&odiv;"], [0, "&triplus;"], [0, "&triminus;"], [0, "&tritime;"], [0, "&intprod;"], [2, "&amalg;"], [0, "&capdot;"], [1, "&ncup;"], [0, "&ncap;"], [0, "&capand;"], [0, "&cupor;"], [0, "&cupcap;"], [0, "&capcup;"], [0, "&cupbrcap;"], [0, "&capbrcup;"], [0, "&cupcup;"], [0, "&capcap;"], [0, "&ccups;"], [0, "&ccaps;"], [2, "&ccupssm;"], [2, "&And;"], [0, "&Or;"], [0, "&andand;"], [0, "&oror;"], [0, "&orslope;"], [0, "&andslope;"], [1, "&andv;"], [0, "&orv;"], [0, "&andd;"], [0, "&ord;"], [1, "&wedbar;"], [6, "&sdote;"], [3, "&simdot;"], [2, { v: "&congdot;", n: 824, o: "&ncongdot;" }], [0, "&easter;"], [0, "&apacir;"], [0, { v: "&apE;", n: 824, o: "&napE;" }], [0, "&eplus;"], [0, "&pluse;"], [0, "&Esim;"], [0, "&Colone;"], [0, "&Equal;"], [1, "&ddotseq;"], [0, "&equivDD;"], [0, "&ltcir;"], [0, "&gtcir;"], [0, "&ltquest;"], [0, "&gtquest;"], [0, { v: "&leqslant;", n: 824, o: "&nleqslant;" }], [0, { v: "&geqslant;", n: 824, o: "&ngeqslant;" }], [0, "&lesdot;"], [0, "&gesdot;"], [0, "&lesdoto;"], [0, "&gesdoto;"], [0, "&lesdotor;"], [0, "&gesdotol;"], [0, "&lap;"], [0, "&gap;"], [0, "&lne;"], [0, "&gne;"], [0, "&lnap;"], [0, "&gnap;"], [0, "&lEg;"], [0, "&gEl;"], [0, "&lsime;"], [0, "&gsime;"], [0, "&lsimg;"], [0, "&gsiml;"], [0, "&lgE;"], [0, "&glE;"], [0, "&lesges;"], [0, "&gesles;"], [0, "&els;"], [0, "&egs;"], [0, "&elsdot;"], [0, "&egsdot;"], [0, "&el;"], [0, "&eg;"], [2, "&siml;"], [0, "&simg;"], [0, "&simlE;"], [0, "&simgE;"], [0, { v: "&LessLess;", n: 824, o: "&NotNestedLessLess;" }], [0, { v: "&GreaterGreater;", n: 824, o: "&NotNestedGreaterGreater;" }], [1, "&glj;"], [0, "&gla;"], [0, "&ltcc;"], [0, "&gtcc;"], [0, "&lescc;"], [0, "&gescc;"], [0, "&smt;"], [0, "&lat;"], [0, { v: "&smte;", n: 65024, o: "&smtes;" }], [0, { v: "&late;", n: 65024, o: "&lates;" }], [0, "&bumpE;"], [0, { v: "&PrecedesEqual;", n: 824, o: "&NotPrecedesEqual;" }], [0, { v: "&sce;", n: 824, o: "&NotSucceedsEqual;" }], [2, "&prE;"], [0, "&scE;"], [0, "&precneqq;"], [0, "&scnE;"], [0, "&prap;"], [0, "&scap;"], [0, "&precnapprox;"], [0, "&scnap;"], [0, "&Pr;"], [0, "&Sc;"], [0, "&subdot;"], [0, "&supdot;"], [0, "&subplus;"], [0, "&supplus;"], [0, "&submult;"], [0, "&supmult;"], [0, "&subedot;"], [0, "&supedot;"], [0, { v: "&subE;", n: 824, o: "&nsubE;" }], [0, { v: "&supE;", n: 824, o: "&nsupE;" }], [0, "&subsim;"], [0, "&supsim;"], [2, { v: "&subnE;", n: 65024, o: "&varsubsetneqq;" }], [0, { v: "&supnE;", n: 65024, o: "&varsupsetneqq;" }], [2, "&csub;"], [0, "&csup;"], [0, "&csube;"], [0, "&csupe;"], [0, "&subsup;"], [0, "&supsub;"], [0, "&subsub;"], [0, "&supsup;"], [0, "&suphsub;"], [0, "&supdsub;"], [0, "&forkv;"], [0, "&topfork;"], [0, "&mlcp;"], [8, "&Dashv;"], [1, "&Vdashl;"], [0, "&Barv;"], [0, "&vBar;"], [0, "&vBarv;"], [1, "&Vbar;"], [0, "&Not;"], [0, "&bNot;"], [0, "&rnmid;"], [0, "&cirmid;"], [0, "&midcir;"], [0, "&topcir;"], [0, "&nhpar;"], [0, "&parsim;"], [9, { v: "&parsl;", n: 8421, o: "&nparsl;" }], [44343, { n: new Map(/* @__PURE__ */ restoreDiff([[56476, "&Ascr;"], [1, "&Cscr;"], [0, "&Dscr;"], [2, "&Gscr;"], [2, "&Jscr;"], [0, "&Kscr;"], [2, "&Nscr;"], [0, "&Oscr;"], [0, "&Pscr;"], [0, "&Qscr;"], [1, "&Sscr;"], [0, "&Tscr;"], [0, "&Uscr;"], [0, "&Vscr;"], [0, "&Wscr;"], [0, "&Xscr;"], [0, "&Yscr;"], [0, "&Zscr;"], [0, "&ascr;"], [0, "&bscr;"], [0, "&cscr;"], [0, "&dscr;"], [1, "&fscr;"], [1, "&hscr;"], [0, "&iscr;"], [0, "&jscr;"], [0, "&kscr;"], [0, "&lscr;"], [0, "&mscr;"], [0, "&nscr;"], [1, "&pscr;"], [0, "&qscr;"], [0, "&rscr;"], [0, "&sscr;"], [0, "&tscr;"], [0, "&uscr;"], [0, "&vscr;"], [0, "&wscr;"], [0, "&xscr;"], [0, "&yscr;"], [0, "&zscr;"], [52, "&Afr;"], [0, "&Bfr;"], [1, "&Dfr;"], [0, "&Efr;"], [0, "&Ffr;"], [0, "&Gfr;"], [2, "&Jfr;"], [0, "&Kfr;"], [0, "&Lfr;"], [0, "&Mfr;"], [0, "&Nfr;"], [0, "&Ofr;"], [0, "&Pfr;"], [0, "&Qfr;"], [1, "&Sfr;"], [0, "&Tfr;"], [0, "&Ufr;"], [0, "&Vfr;"], [0, "&Wfr;"], [0, "&Xfr;"], [0, "&Yfr;"], [1, "&afr;"], [0, "&bfr;"], [0, "&cfr;"], [0, "&dfr;"], [0, "&efr;"], [0, "&ffr;"], [0, "&gfr;"], [0, "&hfr;"], [0, "&ifr;"], [0, "&jfr;"], [0, "&kfr;"], [0, "&lfr;"], [0, "&mfr;"], [0, "&nfr;"], [0, "&ofr;"], [0, "&pfr;"], [0, "&qfr;"], [0, "&rfr;"], [0, "&sfr;"], [0, "&tfr;"], [0, "&ufr;"], [0, "&vfr;"], [0, "&wfr;"], [0, "&xfr;"], [0, "&yfr;"], [0, "&zfr;"], [0, "&Aopf;"], [0, "&Bopf;"], [1, "&Dopf;"], [0, "&Eopf;"], [0, "&Fopf;"], [0, "&Gopf;"], [1, "&Iopf;"], [0, "&Jopf;"], [0, "&Kopf;"], [0, "&Lopf;"], [0, "&Mopf;"], [1, "&Oopf;"], [3, "&Sopf;"], [0, "&Topf;"], [0, "&Uopf;"], [0, "&Vopf;"], [0, "&Wopf;"], [0, "&Xopf;"], [0, "&Yopf;"], [1, "&aopf;"], [0, "&bopf;"], [0, "&copf;"], [0, "&dopf;"], [0, "&eopf;"], [0, "&fopf;"], [0, "&gopf;"], [0, "&hopf;"], [0, "&iopf;"], [0, "&jopf;"], [0, "&kopf;"], [0, "&lopf;"], [0, "&mopf;"], [0, "&nopf;"], [0, "&oopf;"], [0, "&popf;"], [0, "&qopf;"], [0, "&ropf;"], [0, "&sopf;"], [0, "&topf;"], [0, "&uopf;"], [0, "&vopf;"], [0, "&wopf;"], [0, "&xopf;"], [0, "&yopf;"], [0, "&zopf;"]])) }], [8906, "&fflig;"], [0, "&filig;"], [0, "&fllig;"], [0, "&ffilig;"], [0, "&ffllig;"]]));

// node_modules/.pnpm/entities@4.5.0/node_modules/entities/lib/esm/escape.js
var xmlCodeMap = /* @__PURE__ */ new Map([
  [34, "&quot;"],
  [38, "&amp;"],
  [39, "&apos;"],
  [60, "&lt;"],
  [62, "&gt;"]
]);
var getCodePoint = (
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  String.prototype.codePointAt != null ? (str, index) => str.codePointAt(index) : (
    // http://mathiasbynens.be/notes/javascript-encoding#surrogate-formulae
    (c, index) => (c.charCodeAt(index) & 64512) === 55296 ? (c.charCodeAt(index) - 55296) * 1024 + c.charCodeAt(index + 1) - 56320 + 65536 : c.charCodeAt(index)
  )
);
function getEscaper(regex, map2) {
  return function escape3(data) {
    let match2;
    let lastIdx = 0;
    let result = "";
    while (match2 = regex.exec(data)) {
      if (lastIdx !== match2.index) {
        result += data.substring(lastIdx, match2.index);
      }
      result += map2.get(match2[0].charCodeAt(0));
      lastIdx = match2.index + 1;
    }
    return result + data.substring(lastIdx);
  };
}
var escapeUTF8 = getEscaper(/[&<>'"]/g, xmlCodeMap);
var escapeAttribute = getEscaper(/["&\u00A0]/g, /* @__PURE__ */ new Map([
  [34, "&quot;"],
  [38, "&amp;"],
  [160, "&nbsp;"]
]));
var escapeText = getEscaper(/[&<>\u00A0]/g, /* @__PURE__ */ new Map([
  [38, "&amp;"],
  [60, "&lt;"],
  [62, "&gt;"],
  [160, "&nbsp;"]
]));

// node_modules/.pnpm/entities@4.5.0/node_modules/entities/lib/esm/index.js
var EntityLevel;
(function(EntityLevel2) {
  EntityLevel2[EntityLevel2["XML"] = 0] = "XML";
  EntityLevel2[EntityLevel2["HTML"] = 1] = "HTML";
})(EntityLevel || (EntityLevel = {}));
var EncodingMode;
(function(EncodingMode2) {
  EncodingMode2[EncodingMode2["UTF8"] = 0] = "UTF8";
  EncodingMode2[EncodingMode2["ASCII"] = 1] = "ASCII";
  EncodingMode2[EncodingMode2["Extensive"] = 2] = "Extensive";
  EncodingMode2[EncodingMode2["Attribute"] = 3] = "Attribute";
  EncodingMode2[EncodingMode2["Text"] = 4] = "Text";
})(EncodingMode || (EncodingMode = {}));

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/common/utils.mjs
function _class(obj) {
  return Object.prototype.toString.call(obj);
}
function isString(obj) {
  return _class(obj) === "[object String]";
}
var _hasOwnProperty = Object.prototype.hasOwnProperty;
function has(object, key) {
  return _hasOwnProperty.call(object, key);
}
function assign(obj) {
  const sources = Array.prototype.slice.call(arguments, 1);
  sources.forEach(function(source) {
    if (!source) {
      return;
    }
    if (typeof source !== "object") {
      throw new TypeError(source + "must be object");
    }
    Object.keys(source).forEach(function(key) {
      obj[key] = source[key];
    });
  });
  return obj;
}
function arrayReplaceAt(src, pos, newElements) {
  return [].concat(src.slice(0, pos), newElements, src.slice(pos + 1));
}
function isValidEntityCode(c) {
  if (c >= 55296 && c <= 57343) {
    return false;
  }
  if (c >= 64976 && c <= 65007) {
    return false;
  }
  if ((c & 65535) === 65535 || (c & 65535) === 65534) {
    return false;
  }
  if (c >= 0 && c <= 8) {
    return false;
  }
  if (c === 11) {
    return false;
  }
  if (c >= 14 && c <= 31) {
    return false;
  }
  if (c >= 127 && c <= 159) {
    return false;
  }
  if (c > 1114111) {
    return false;
  }
  return true;
}
function fromCodePoint2(c) {
  if (c > 65535) {
    c -= 65536;
    const surrogate1 = 55296 + (c >> 10);
    const surrogate2 = 56320 + (c & 1023);
    return String.fromCharCode(surrogate1, surrogate2);
  }
  return String.fromCharCode(c);
}
var UNESCAPE_MD_RE = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g;
var ENTITY_RE = /&([a-z#][a-z0-9]{1,31});/gi;
var UNESCAPE_ALL_RE = new RegExp(UNESCAPE_MD_RE.source + "|" + ENTITY_RE.source, "gi");
var DIGITAL_ENTITY_TEST_RE = /^#((?:x[a-f0-9]{1,8}|[0-9]{1,8}))$/i;
function replaceEntityPattern(match2, name) {
  if (name.charCodeAt(0) === 35 && DIGITAL_ENTITY_TEST_RE.test(name)) {
    const code2 = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    if (isValidEntityCode(code2)) {
      return fromCodePoint2(code2);
    }
    return match2;
  }
  const decoded = decodeHTML(match2);
  if (decoded !== match2) {
    return decoded;
  }
  return match2;
}
function unescapeMd(str) {
  if (str.indexOf("\\") < 0) {
    return str;
  }
  return str.replace(UNESCAPE_MD_RE, "$1");
}
function unescapeAll(str) {
  if (str.indexOf("\\") < 0 && str.indexOf("&") < 0) {
    return str;
  }
  return str.replace(UNESCAPE_ALL_RE, function(match2, escaped, entity2) {
    if (escaped) {
      return escaped;
    }
    return replaceEntityPattern(match2, entity2);
  });
}
var HTML_ESCAPE_TEST_RE = /[&<>"]/;
var HTML_ESCAPE_REPLACE_RE = /[&<>"]/g;
var HTML_REPLACEMENTS = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
};
function replaceUnsafeChar(ch) {
  return HTML_REPLACEMENTS[ch];
}
function escapeHtml2(str) {
  if (HTML_ESCAPE_TEST_RE.test(str)) {
    return str.replace(HTML_ESCAPE_REPLACE_RE, replaceUnsafeChar);
  }
  return str;
}
var REGEXP_ESCAPE_RE = /[.?*+^$[\]\\(){}|-]/g;
function escapeRE(str) {
  return str.replace(REGEXP_ESCAPE_RE, "\\$&");
}
function isSpace(code2) {
  switch (code2) {
    case 9:
    case 32:
      return true;
  }
  return false;
}
function isWhiteSpace(code2) {
  if (code2 >= 8192 && code2 <= 8202) {
    return true;
  }
  switch (code2) {
    case 9:
    case 10:
    case 11:
    case 12:
    case 13:
    case 32:
    case 160:
    case 5760:
    case 8239:
    case 8287:
    case 12288:
      return true;
  }
  return false;
}
function isPunctChar(ch) {
  return regex_default4.test(ch) || regex_default5.test(ch);
}
function isPunctCharCode(code2) {
  return isPunctChar(fromCodePoint2(code2));
}
function isMdAsciiPunct(ch) {
  switch (ch) {
    case 33:
    case 34:
    case 35:
    case 36:
    case 37:
    case 38:
    case 39:
    case 40:
    case 41:
    case 42:
    case 43:
    case 44:
    case 45:
    case 46:
    case 47:
    case 58:
    case 59:
    case 60:
    case 61:
    case 62:
    case 63:
    case 64:
    case 91:
    case 92:
    case 93:
    case 94:
    case 95:
    case 96:
    case 123:
    case 124:
    case 125:
    case 126:
      return true;
    default:
      return false;
  }
}
function normalizeReference(str) {
  str = str.trim().replace(/\s+/g, " ");
  if ("ẞ".toLowerCase() === "Ṿ") {
    str = str.replace(/ẞ/g, "ß");
  }
  return str.toLowerCase().toUpperCase();
}
function isAsciiTrimmable(c) {
  return c === 32 || c === 9 || c === 10 || c === 13;
}
function asciiTrim(str) {
  let start = 0;
  for (; start < str.length; start++) {
    if (!isAsciiTrimmable(str.charCodeAt(start))) {
      break;
    }
  }
  let end = str.length - 1;
  for (; end >= start; end--) {
    if (!isAsciiTrimmable(str.charCodeAt(end))) {
      break;
    }
  }
  return str.slice(start, end + 1);
}
var lib = { mdurl: mdurl_exports, ucmicro: uc_exports };

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/helpers/index.mjs
var helpers_exports = {};
__export(helpers_exports, {
  parseLinkDestination: () => parseLinkDestination,
  parseLinkLabel: () => parseLinkLabel,
  parseLinkTitle: () => parseLinkTitle
});

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/helpers/parse_link_label.mjs
function parseLinkLabel(state, start, disableNested) {
  let level, found, marker, prevPos;
  const max = state.posMax;
  const oldPos = state.pos;
  state.pos = start + 1;
  level = 1;
  while (state.pos < max) {
    marker = state.src.charCodeAt(state.pos);
    if (marker === 93) {
      level--;
      if (level === 0) {
        found = true;
        break;
      }
    }
    prevPos = state.pos;
    state.md.inline.skipToken(state);
    if (marker === 91) {
      if (prevPos === state.pos - 1) {
        level++;
      } else if (disableNested) {
        state.pos = oldPos;
        return -1;
      }
    }
  }
  let labelEnd = -1;
  if (found) {
    labelEnd = state.pos;
  }
  state.pos = oldPos;
  return labelEnd;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/helpers/parse_link_destination.mjs
function parseLinkDestination(str, start, max) {
  let code2;
  let pos = start;
  const result = {
    ok: false,
    pos: 0,
    str: ""
  };
  if (str.charCodeAt(pos) === 60) {
    pos++;
    while (pos < max) {
      code2 = str.charCodeAt(pos);
      if (code2 === 10) {
        return result;
      }
      if (code2 === 60) {
        return result;
      }
      if (code2 === 62) {
        result.pos = pos + 1;
        result.str = unescapeAll(str.slice(start + 1, pos));
        result.ok = true;
        return result;
      }
      if (code2 === 92 && pos + 1 < max) {
        pos += 2;
        continue;
      }
      pos++;
    }
    return result;
  }
  let level = 0;
  while (pos < max) {
    code2 = str.charCodeAt(pos);
    if (code2 === 32) {
      break;
    }
    if (code2 < 32 || code2 === 127) {
      break;
    }
    if (code2 === 92 && pos + 1 < max) {
      if (str.charCodeAt(pos + 1) === 32) {
        pos++;
        continue;
      }
      pos += 2;
      continue;
    }
    if (code2 === 40) {
      level++;
      if (level > 32) {
        return result;
      }
    }
    if (code2 === 41) {
      if (level === 0) {
        break;
      }
      level--;
    }
    pos++;
  }
  if (start === pos) {
    return result;
  }
  if (level !== 0) {
    return result;
  }
  result.str = unescapeAll(str.slice(start, pos));
  result.pos = pos;
  result.ok = true;
  return result;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/helpers/parse_link_title.mjs
function parseLinkTitle(str, start, max, prev_state) {
  let code2;
  let pos = start;
  const state = {
    // if `true`, this is a valid link title
    ok: false,
    // if `true`, this link can be continued on the next line
    can_continue: false,
    // if `ok`, it's the position of the first character after the closing marker
    pos: 0,
    // if `ok`, it's the unescaped title
    str: "",
    // expected closing marker character code
    marker: 0
  };
  if (prev_state) {
    state.str = prev_state.str;
    state.marker = prev_state.marker;
  } else {
    if (pos >= max) {
      return state;
    }
    let marker = str.charCodeAt(pos);
    if (marker !== 34 && marker !== 39 && marker !== 40) {
      return state;
    }
    start++;
    pos++;
    if (marker === 40) {
      marker = 41;
    }
    state.marker = marker;
  }
  while (pos < max) {
    code2 = str.charCodeAt(pos);
    if (code2 === state.marker) {
      state.pos = pos + 1;
      state.str += unescapeAll(str.slice(start, pos));
      state.ok = true;
      return state;
    } else if (code2 === 40 && state.marker === 41) {
      return state;
    } else if (code2 === 92 && pos + 1 < max) {
      pos++;
    }
    pos++;
  }
  state.can_continue = true;
  state.str += unescapeAll(str.slice(start, pos));
  return state;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/renderer.mjs
var default_rules = {};
default_rules.code_inline = function(tokens, idx, options, env, slf) {
  const token = tokens[idx];
  return "<code" + slf.renderAttrs(token) + ">" + escapeHtml2(token.content) + "</code>";
};
default_rules.code_block = function(tokens, idx, options, env, slf) {
  const token = tokens[idx];
  return "<pre" + slf.renderAttrs(token) + "><code>" + escapeHtml2(tokens[idx].content) + "</code></pre>\n";
};
default_rules.fence = function(tokens, idx, options, env, slf) {
  const token = tokens[idx];
  const info = token.info ? unescapeAll(token.info).trim() : "";
  let langName = "";
  let langAttrs = "";
  if (info) {
    const arr = info.split(/(\s+)/g);
    langName = arr[0];
    langAttrs = arr.slice(2).join("");
  }
  let highlighted;
  if (options.highlight) {
    highlighted = options.highlight(token.content, langName, langAttrs) || escapeHtml2(token.content);
  } else {
    highlighted = escapeHtml2(token.content);
  }
  if (highlighted.indexOf("<pre") === 0) {
    return highlighted + "\n";
  }
  if (info) {
    const i = token.attrIndex("class");
    const tmpAttrs = token.attrs ? token.attrs.slice() : [];
    if (i < 0) {
      tmpAttrs.push(["class", options.langPrefix + langName]);
    } else {
      tmpAttrs[i] = tmpAttrs[i].slice();
      tmpAttrs[i][1] += " " + options.langPrefix + langName;
    }
    const tmpToken = {
      attrs: tmpAttrs
    };
    return `<pre><code${slf.renderAttrs(tmpToken)}>${highlighted}</code></pre>
`;
  }
  return `<pre><code${slf.renderAttrs(token)}>${highlighted}</code></pre>
`;
};
default_rules.image = function(tokens, idx, options, env, slf) {
  const token = tokens[idx];
  token.attrs[token.attrIndex("alt")][1] = slf.renderInlineAsText(token.children, options, env);
  return slf.renderToken(tokens, idx, options);
};
default_rules.hardbreak = function(tokens, idx, options) {
  return options.xhtmlOut ? "<br />\n" : "<br>\n";
};
default_rules.softbreak = function(tokens, idx, options) {
  return options.breaks ? options.xhtmlOut ? "<br />\n" : "<br>\n" : "\n";
};
default_rules.text = function(tokens, idx) {
  return escapeHtml2(tokens[idx].content);
};
default_rules.html_block = function(tokens, idx) {
  return tokens[idx].content;
};
default_rules.html_inline = function(tokens, idx) {
  return tokens[idx].content;
};
function Renderer() {
  this.rules = assign({}, default_rules);
}
Renderer.prototype.renderAttrs = function renderAttrs(token) {
  let i, l, result;
  if (!token.attrs) {
    return "";
  }
  result = "";
  for (i = 0, l = token.attrs.length; i < l; i++) {
    result += " " + escapeHtml2(token.attrs[i][0]) + '="' + escapeHtml2(token.attrs[i][1]) + '"';
  }
  return result;
};
Renderer.prototype.renderToken = function renderToken(tokens, idx, options) {
  const token = tokens[idx];
  let result = "";
  if (token.hidden) {
    return "";
  }
  if (token.block && token.nesting !== -1 && idx && tokens[idx - 1].hidden) {
    result += "\n";
  }
  result += (token.nesting === -1 ? "</" : "<") + token.tag;
  result += this.renderAttrs(token);
  if (token.nesting === 0 && options.xhtmlOut) {
    result += " /";
  }
  let needLf = false;
  if (token.block) {
    needLf = true;
    if (token.nesting === 1) {
      if (idx + 1 < tokens.length) {
        const nextToken = tokens[idx + 1];
        if (nextToken.type === "inline" || nextToken.hidden) {
          needLf = false;
        } else if (nextToken.nesting === -1 && nextToken.tag === token.tag) {
          needLf = false;
        }
      }
    }
  }
  result += needLf ? ">\n" : ">";
  return result;
};
Renderer.prototype.renderInline = function(tokens, options, env) {
  let result = "";
  const rules = this.rules;
  for (let i = 0, len = tokens.length; i < len; i++) {
    const type = tokens[i].type;
    if (typeof rules[type] !== "undefined") {
      result += rules[type](tokens, i, options, env, this);
    } else {
      result += this.renderToken(tokens, i, options);
    }
  }
  return result;
};
Renderer.prototype.renderInlineAsText = function(tokens, options, env) {
  let result = "";
  for (let i = 0, len = tokens.length; i < len; i++) {
    switch (tokens[i].type) {
      case "text":
        result += tokens[i].content;
        break;
      case "image":
        result += this.renderInlineAsText(tokens[i].children, options, env);
        break;
      case "html_inline":
      case "html_block":
        result += tokens[i].content;
        break;
      case "softbreak":
      case "hardbreak":
        result += "\n";
        break;
      default:
    }
  }
  return result;
};
Renderer.prototype.render = function(tokens, options, env) {
  let result = "";
  const rules = this.rules;
  for (let i = 0, len = tokens.length; i < len; i++) {
    const type = tokens[i].type;
    if (type === "inline") {
      result += this.renderInline(tokens[i].children, options, env);
    } else if (typeof rules[type] !== "undefined") {
      result += rules[type](tokens, i, options, env, this);
    } else {
      result += this.renderToken(tokens, i, options, env);
    }
  }
  return result;
};
var renderer_default = Renderer;

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/ruler.mjs
function Ruler() {
  this.__rules__ = [];
  this.__cache__ = null;
}
Ruler.prototype.__find__ = function(name) {
  for (let i = 0; i < this.__rules__.length; i++) {
    if (this.__rules__[i].name === name) {
      return i;
    }
  }
  return -1;
};
Ruler.prototype.__compile__ = function() {
  const self = this;
  const chains = [""];
  self.__rules__.forEach(function(rule) {
    if (!rule.enabled) {
      return;
    }
    rule.alt.forEach(function(altName) {
      if (chains.indexOf(altName) < 0) {
        chains.push(altName);
      }
    });
  });
  self.__cache__ = {};
  chains.forEach(function(chain) {
    self.__cache__[chain] = [];
    self.__rules__.forEach(function(rule) {
      if (!rule.enabled) {
        return;
      }
      if (chain && rule.alt.indexOf(chain) < 0) {
        return;
      }
      self.__cache__[chain].push(rule.fn);
    });
  });
};
Ruler.prototype.at = function(name, fn, options) {
  const index = this.__find__(name);
  const opt = options || {};
  if (index === -1) {
    throw new Error("Parser rule not found: " + name);
  }
  this.__rules__[index].fn = fn;
  this.__rules__[index].alt = opt.alt || [];
  this.__cache__ = null;
};
Ruler.prototype.before = function(beforeName, ruleName, fn, options) {
  const index = this.__find__(beforeName);
  const opt = options || {};
  if (index === -1) {
    throw new Error("Parser rule not found: " + beforeName);
  }
  this.__rules__.splice(index, 0, {
    name: ruleName,
    enabled: true,
    fn,
    alt: opt.alt || []
  });
  this.__cache__ = null;
};
Ruler.prototype.after = function(afterName, ruleName, fn, options) {
  const index = this.__find__(afterName);
  const opt = options || {};
  if (index === -1) {
    throw new Error("Parser rule not found: " + afterName);
  }
  this.__rules__.splice(index + 1, 0, {
    name: ruleName,
    enabled: true,
    fn,
    alt: opt.alt || []
  });
  this.__cache__ = null;
};
Ruler.prototype.push = function(ruleName, fn, options) {
  const opt = options || {};
  this.__rules__.push({
    name: ruleName,
    enabled: true,
    fn,
    alt: opt.alt || []
  });
  this.__cache__ = null;
};
Ruler.prototype.enable = function(list2, ignoreInvalid) {
  if (!Array.isArray(list2)) {
    list2 = [list2];
  }
  const result = [];
  list2.forEach(function(name) {
    const idx = this.__find__(name);
    if (idx < 0) {
      if (ignoreInvalid) {
        return;
      }
      throw new Error("Rules manager: invalid rule name " + name);
    }
    this.__rules__[idx].enabled = true;
    result.push(name);
  }, this);
  this.__cache__ = null;
  return result;
};
Ruler.prototype.enableOnly = function(list2, ignoreInvalid) {
  if (!Array.isArray(list2)) {
    list2 = [list2];
  }
  this.__rules__.forEach(function(rule) {
    rule.enabled = false;
  });
  this.enable(list2, ignoreInvalid);
};
Ruler.prototype.disable = function(list2, ignoreInvalid) {
  if (!Array.isArray(list2)) {
    list2 = [list2];
  }
  const result = [];
  list2.forEach(function(name) {
    const idx = this.__find__(name);
    if (idx < 0) {
      if (ignoreInvalid) {
        return;
      }
      throw new Error("Rules manager: invalid rule name " + name);
    }
    this.__rules__[idx].enabled = false;
    result.push(name);
  }, this);
  this.__cache__ = null;
  return result;
};
Ruler.prototype.getRules = function(chainName) {
  if (this.__cache__ === null) {
    this.__compile__();
  }
  return this.__cache__[chainName] || [];
};
var ruler_default = Ruler;

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/token.mjs
function Token(type, tag, nesting) {
  this.type = type;
  this.tag = tag;
  this.attrs = null;
  this.map = null;
  this.nesting = nesting;
  this.level = 0;
  this.children = null;
  this.content = "";
  this.markup = "";
  this.info = "";
  this.meta = null;
  this.block = false;
  this.hidden = false;
}
Token.prototype.attrIndex = function attrIndex(name) {
  if (!this.attrs) {
    return -1;
  }
  const attrs = this.attrs;
  for (let i = 0, len = attrs.length; i < len; i++) {
    if (attrs[i][0] === name) {
      return i;
    }
  }
  return -1;
};
Token.prototype.attrPush = function attrPush(attrData) {
  if (this.attrs) {
    this.attrs.push(attrData);
  } else {
    this.attrs = [attrData];
  }
};
Token.prototype.attrSet = function attrSet(name, value) {
  const idx = this.attrIndex(name);
  const attrData = [name, value];
  if (idx < 0) {
    this.attrPush(attrData);
  } else {
    this.attrs[idx] = attrData;
  }
};
Token.prototype.attrGet = function attrGet(name) {
  const idx = this.attrIndex(name);
  let value = null;
  if (idx >= 0) {
    value = this.attrs[idx][1];
  }
  return value;
};
Token.prototype.attrJoin = function attrJoin(name, value) {
  const idx = this.attrIndex(name);
  if (idx < 0) {
    this.attrPush([name, value]);
  } else {
    this.attrs[idx][1] = this.attrs[idx][1] + " " + value;
  }
};
var token_default = Token;

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_core/state_core.mjs
function StateCore(src, md, env) {
  this.src = src;
  this.env = env;
  this.tokens = [];
  this.inlineMode = false;
  this.md = md;
}
StateCore.prototype.Token = token_default;
var state_core_default = StateCore;

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_core/normalize.mjs
var NEWLINES_RE = /\r\n?|\n/g;
var NULL_RE = /\0/g;
function normalize(state) {
  let str;
  str = state.src.replace(NEWLINES_RE, "\n");
  str = str.replace(NULL_RE, "�");
  state.src = str;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_core/block.mjs
function block(state) {
  let token;
  if (state.inlineMode) {
    token = new state.Token("inline", "", 0);
    token.content = state.src;
    token.map = [0, 1];
    token.children = [];
    state.tokens.push(token);
  } else {
    state.md.block.parse(state.src, state.md, state.env, state.tokens);
  }
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_core/inline.mjs
function inline(state) {
  const tokens = state.tokens;
  for (let i = 0, l = tokens.length; i < l; i++) {
    const tok = tokens[i];
    if (tok.type === "inline") {
      state.md.inline.parse(tok.content, state.md, state.env, tok.children);
    }
  }
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_core/linkify.mjs
function isLinkOpen(str) {
  return /^<a[>\s]/i.test(str);
}
function isLinkClose(str) {
  return /^<\/a\s*>/i.test(str);
}
function linkify(state) {
  const blockTokens = state.tokens;
  if (!state.md.options.linkify) {
    return;
  }
  for (let j = 0, l = blockTokens.length; j < l; j++) {
    if (blockTokens[j].type !== "inline" || !state.md.linkify.pretest(blockTokens[j].content)) {
      continue;
    }
    const tokens = blockTokens[j].children;
    const replacements = [];
    let htmlLinkLevel = 0;
    for (let i = tokens.length - 1; i >= 0; i--) {
      const currentToken = tokens[i];
      if (currentToken.type === "link_close") {
        i--;
        while (tokens[i].level !== currentToken.level && tokens[i].type !== "link_open") {
          i--;
        }
        continue;
      }
      if (currentToken.type === "html_inline") {
        if (isLinkOpen(currentToken.content) && htmlLinkLevel > 0) {
          htmlLinkLevel--;
        }
        if (isLinkClose(currentToken.content)) {
          htmlLinkLevel++;
        }
      }
      if (htmlLinkLevel > 0) {
        continue;
      }
      if (currentToken.type === "text" && state.md.linkify.test(currentToken.content)) {
        const text2 = currentToken.content;
        let links = state.md.linkify.match(text2);
        const nodes = [];
        let level = currentToken.level;
        let lastPos = 0;
        if (links.length > 0 && links[0].index === 0 && i > 0 && tokens[i - 1].type === "text_special") {
          links = links.slice(1);
        }
        for (let ln = 0; ln < links.length; ln++) {
          const url = links[ln].url;
          const fullUrl = state.md.normalizeLink(url);
          if (!state.md.validateLink(fullUrl)) {
            continue;
          }
          let urlText = links[ln].text;
          if (!links[ln].schema) {
            urlText = state.md.normalizeLinkText("http://" + urlText).replace(/^http:\/\//, "");
          } else if (links[ln].schema === "mailto:" && !/^mailto:/i.test(urlText)) {
            urlText = state.md.normalizeLinkText("mailto:" + urlText).replace(/^mailto:/, "");
          } else {
            urlText = state.md.normalizeLinkText(urlText);
          }
          const pos = links[ln].index;
          if (pos > lastPos) {
            const token = new state.Token("text", "", 0);
            token.content = text2.slice(lastPos, pos);
            token.level = level;
            nodes.push(token);
          }
          const token_o = new state.Token("link_open", "a", 1);
          token_o.attrs = [["href", fullUrl]];
          token_o.level = level++;
          token_o.markup = "linkify";
          token_o.info = "auto";
          nodes.push(token_o);
          const token_t = new state.Token("text", "", 0);
          token_t.content = urlText;
          token_t.level = level;
          nodes.push(token_t);
          const token_c = new state.Token("link_close", "a", -1);
          token_c.level = --level;
          token_c.markup = "linkify";
          token_c.info = "auto";
          nodes.push(token_c);
          lastPos = links[ln].lastIndex;
        }
        if (lastPos < text2.length) {
          const token = new state.Token("text", "", 0);
          token.content = text2.slice(lastPos);
          token.level = level;
          nodes.push(token);
        }
        replacements.push({ index: i, nodes });
      }
    }
    if (replacements.length > 0) {
      let newTokensLength = tokens.length;
      for (const replacement of replacements) {
        newTokensLength += replacement.nodes.length - 1;
      }
      const newTokens = new Array(newTokensLength);
      let replacementIndex = 0;
      let newTokenIndex = 0;
      replacements.reverse();
      for (let i = 0; i < tokens.length; i++) {
        const replacement = replacements[replacementIndex];
        if ((replacement == null ? void 0 : replacement.index) === i) {
          for (const node of replacement.nodes) {
            newTokens[newTokenIndex++] = node;
          }
          replacementIndex++;
        } else {
          newTokens[newTokenIndex++] = tokens[i];
        }
      }
      blockTokens[j].children = newTokens;
    }
  }
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_core/replacements.mjs
var RARE_RE = /\+-|\.\.|\?\?\?\?|!!!!|,,|--/;
var SCOPED_ABBR_TEST_RE = /\((c|tm|r)\)/i;
var SCOPED_ABBR_RE = /\((c|tm|r)\)/ig;
var SCOPED_ABBR = {
  c: "©",
  r: "®",
  tm: "™"
};
function replaceFn(match2, name) {
  return SCOPED_ABBR[name.toLowerCase()];
}
function replace_scoped(inlineTokens) {
  let inside_autolink = 0;
  for (let i = inlineTokens.length - 1; i >= 0; i--) {
    const token = inlineTokens[i];
    if (token.type === "text" && !inside_autolink) {
      token.content = token.content.replace(SCOPED_ABBR_RE, replaceFn);
    }
    if (token.type === "link_open" && token.info === "auto") {
      inside_autolink--;
    }
    if (token.type === "link_close" && token.info === "auto") {
      inside_autolink++;
    }
  }
}
function replace_rare(inlineTokens) {
  let inside_autolink = 0;
  for (let i = inlineTokens.length - 1; i >= 0; i--) {
    const token = inlineTokens[i];
    if (token.type === "text" && !inside_autolink) {
      if (RARE_RE.test(token.content)) {
        token.content = token.content.replace(/\+-/g, "±").replace(/\.{2,}/g, "…").replace(/([?!])…/g, "$1..").replace(/([?!]){4,}/g, "$1$1$1").replace(/,{2,}/g, ",").replace(/(^|[^-])---(?=[^-]|$)/mg, "$1—").replace(/(^|\s)--(?=\s|$)/mg, "$1–").replace(/(^|[^-\s])--(?=[^-\s]|$)/mg, "$1–");
      }
    }
    if (token.type === "link_open" && token.info === "auto") {
      inside_autolink--;
    }
    if (token.type === "link_close" && token.info === "auto") {
      inside_autolink++;
    }
  }
}
function replace(state) {
  let blkIdx;
  if (!state.md.options.typographer) {
    return;
  }
  for (blkIdx = state.tokens.length - 1; blkIdx >= 0; blkIdx--) {
    if (state.tokens[blkIdx].type !== "inline") {
      continue;
    }
    if (SCOPED_ABBR_TEST_RE.test(state.tokens[blkIdx].content)) {
      replace_scoped(state.tokens[blkIdx].children);
    }
    if (RARE_RE.test(state.tokens[blkIdx].content)) {
      replace_rare(state.tokens[blkIdx].children);
    }
  }
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_core/smartquotes.mjs
var QUOTE_TEST_RE = /['"]/;
var QUOTE_RE = /['"]/g;
var APOSTROPHE = "’";
var MAX_OPENERS = 1e3;
function truncateStack(stack, heads, length) {
  while (stack.length > length) {
    const item = stack.pop();
    if (item.isSingleQuote) {
      heads.single = item.prevSameQuoteIdx;
    } else {
      heads.double = item.prevSameQuoteIdx;
    }
  }
}
function addReplacement(replacements, tokenIdx, pos, ch) {
  if (!replacements[tokenIdx]) {
    replacements[tokenIdx] = [];
  }
  replacements[tokenIdx].push({ pos, ch });
}
function applyReplacements(str, replacements) {
  let result = "";
  let lastPos = 0;
  replacements.sort((a, b) => a.pos - b.pos);
  for (let i = 0; i < replacements.length; i++) {
    const replacement = replacements[i];
    result += str.slice(lastPos, replacement.pos) + replacement.ch;
    lastPos = replacement.pos + 1;
  }
  return result + str.slice(lastPos);
}
function process_inlines(tokens, state) {
  let j;
  const stack = [];
  const heads = { single: -1, double: -1 };
  const replacements = {};
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const thisLevel = tokens[i].level;
    for (j = stack.length - 1; j >= 0; j--) {
      if (stack[j].level <= thisLevel) {
        break;
      }
    }
    truncateStack(stack, heads, j + 1);
    if (token.type !== "text") {
      continue;
    }
    const text2 = token.content;
    let pos = 0;
    const max = text2.length;
    OUTER:
      while (pos < max) {
        QUOTE_RE.lastIndex = pos;
        const t = QUOTE_RE.exec(text2);
        if (!t) {
          break;
        }
        let canOpen = true;
        let canClose = true;
        pos = t.index + 1;
        const isSingle = t[0] === "'";
        let lastChar = 32;
        if (t.index - 1 >= 0) {
          lastChar = text2.charCodeAt(t.index - 1);
        } else {
          for (j = i - 1; j >= 0; j--) {
            if (tokens[j].type === "softbreak" || tokens[j].type === "hardbreak")
              break;
            if (!tokens[j].content)
              continue;
            lastChar = tokens[j].content.charCodeAt(tokens[j].content.length - 1);
            break;
          }
        }
        let nextChar = 32;
        if (pos < max) {
          nextChar = text2.charCodeAt(pos);
        } else {
          for (j = i + 1; j < tokens.length; j++) {
            if (tokens[j].type === "softbreak" || tokens[j].type === "hardbreak")
              break;
            if (!tokens[j].content)
              continue;
            nextChar = tokens[j].content.charCodeAt(0);
            break;
          }
        }
        const isLastPunctChar = isMdAsciiPunct(lastChar) || isPunctCharCode(lastChar);
        const isNextPunctChar = isMdAsciiPunct(nextChar) || isPunctCharCode(nextChar);
        const isLastWhiteSpace = isWhiteSpace(lastChar);
        const isNextWhiteSpace = isWhiteSpace(nextChar);
        if (isNextWhiteSpace) {
          canOpen = false;
        } else if (isNextPunctChar) {
          if (!(isLastWhiteSpace || isLastPunctChar)) {
            canOpen = false;
          }
        }
        if (isLastWhiteSpace) {
          canClose = false;
        } else if (isLastPunctChar) {
          if (!(isNextWhiteSpace || isNextPunctChar)) {
            canClose = false;
          }
        }
        if (nextChar === 34 && t[0] === '"') {
          if (lastChar >= 48 && lastChar <= 57) {
            canClose = canOpen = false;
          }
        }
        if (canOpen && canClose) {
          canOpen = isLastPunctChar;
          canClose = isNextPunctChar;
        }
        if (!canOpen && !canClose) {
          if (isSingle) {
            addReplacement(replacements, i, t.index, APOSTROPHE);
          }
          continue;
        }
        if (canClose) {
          j = isSingle ? heads.single : heads.double;
          if (j >= 0 && stack[j].level === thisLevel) {
            const item = stack[j];
            let openQuote;
            let closeQuote;
            if (isSingle) {
              openQuote = state.md.options.quotes[2];
              closeQuote = state.md.options.quotes[3];
            } else {
              openQuote = state.md.options.quotes[0];
              closeQuote = state.md.options.quotes[1];
            }
            addReplacement(replacements, i, t.index, closeQuote);
            addReplacement(replacements, item.tokenIdx, item.contentPos, openQuote);
            truncateStack(stack, heads, j);
            continue OUTER;
          }
        }
        if (canOpen) {
          if (stack.length >= MAX_OPENERS) {
            return;
          }
          stack.push({
            tokenIdx: i,
            contentPos: t.index,
            isSingleQuote: isSingle,
            level: thisLevel,
            // stack index of the previous opener of the same quote type, -1 if none
            prevSameQuoteIdx: isSingle ? heads.single : heads.double
          });
          if (isSingle) {
            heads.single = stack.length - 1;
          } else {
            heads.double = stack.length - 1;
          }
        } else if (canClose && isSingle) {
          addReplacement(replacements, i, t.index, APOSTROPHE);
        }
      }
  }
  Object.keys(replacements).forEach(function(tokenIdx) {
    tokens[tokenIdx].content = applyReplacements(tokens[tokenIdx].content, replacements[tokenIdx]);
  });
}
function smartquotes(state) {
  if (!state.md.options.typographer) {
    return;
  }
  for (let blkIdx = state.tokens.length - 1; blkIdx >= 0; blkIdx--) {
    if (state.tokens[blkIdx].type !== "inline" || !QUOTE_TEST_RE.test(state.tokens[blkIdx].content)) {
      continue;
    }
    process_inlines(state.tokens[blkIdx].children, state);
  }
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_core/text_join.mjs
function text_join(state) {
  let curr, last;
  const blockTokens = state.tokens;
  const l = blockTokens.length;
  for (let j = 0; j < l; j++) {
    if (blockTokens[j].type !== "inline")
      continue;
    const tokens = blockTokens[j].children;
    const max = tokens.length;
    for (curr = 0; curr < max; curr++) {
      if (tokens[curr].type === "text_special") {
        tokens[curr].type = "text";
      }
    }
    for (curr = last = 0; curr < max; curr++) {
      if (tokens[curr].type === "text" && curr + 1 < max && tokens[curr + 1].type === "text") {
        tokens[curr + 1].content = tokens[curr].content + tokens[curr + 1].content;
      } else {
        if (curr !== last) {
          tokens[last] = tokens[curr];
        }
        last++;
      }
    }
    if (curr !== last) {
      tokens.length = last;
    }
  }
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/parser_core.mjs
var _rules = [
  ["normalize", normalize],
  ["block", block],
  ["inline", inline],
  ["linkify", linkify],
  ["replacements", replace],
  ["smartquotes", smartquotes],
  // `text_join` finds `text_special` tokens (for escape sequences)
  // and joins them with the rest of the text
  ["text_join", text_join]
];
function Core() {
  this.ruler = new ruler_default();
  for (let i = 0; i < _rules.length; i++) {
    this.ruler.push(_rules[i][0], _rules[i][1]);
  }
}
Core.prototype.process = function(state) {
  const rules = this.ruler.getRules("");
  for (let i = 0, l = rules.length; i < l; i++) {
    rules[i](state);
  }
};
Core.prototype.State = state_core_default;
var parser_core_default = Core;

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/state_block.mjs
function StateBlock(src, md, env, tokens) {
  this.src = src;
  this.md = md;
  this.env = env;
  this.tokens = tokens;
  this.bMarks = [];
  this.eMarks = [];
  this.tShift = [];
  this.sCount = [];
  this.bsCount = [];
  this.blkIndent = 0;
  this.line = 0;
  this.lineMax = 0;
  this.tight = false;
  this.ddIndent = -1;
  this.listIndent = -1;
  this.parentType = "root";
  this.level = 0;
  const s = this.src;
  for (let start = 0, pos = 0, indent = 0, offset = 0, len = s.length, indent_found = false; pos < len; pos++) {
    const ch = s.charCodeAt(pos);
    if (!indent_found) {
      if (isSpace(ch)) {
        indent++;
        if (ch === 9) {
          offset += 4 - offset % 4;
        } else {
          offset++;
        }
        continue;
      } else {
        indent_found = true;
      }
    }
    if (ch === 10 || pos === len - 1) {
      if (ch !== 10) {
        pos++;
      }
      this.bMarks.push(start);
      this.eMarks.push(pos);
      this.tShift.push(indent);
      this.sCount.push(offset);
      this.bsCount.push(0);
      indent_found = false;
      indent = 0;
      offset = 0;
      start = pos + 1;
    }
  }
  this.bMarks.push(s.length);
  this.eMarks.push(s.length);
  this.tShift.push(0);
  this.sCount.push(0);
  this.bsCount.push(0);
  this.lineMax = this.bMarks.length - 1;
}
StateBlock.prototype.push = function(type, tag, nesting) {
  const token = new token_default(type, tag, nesting);
  token.block = true;
  if (nesting < 0)
    this.level--;
  token.level = this.level;
  if (nesting > 0)
    this.level++;
  this.tokens.push(token);
  return token;
};
StateBlock.prototype.isEmpty = function isEmpty(line) {
  return this.bMarks[line] + this.tShift[line] >= this.eMarks[line];
};
StateBlock.prototype.skipEmptyLines = function skipEmptyLines(from) {
  for (let max = this.lineMax; from < max; from++) {
    if (this.bMarks[from] + this.tShift[from] < this.eMarks[from]) {
      break;
    }
  }
  return from;
};
StateBlock.prototype.skipSpaces = function skipSpaces(pos) {
  for (let max = this.src.length; pos < max; pos++) {
    const ch = this.src.charCodeAt(pos);
    if (!isSpace(ch)) {
      break;
    }
  }
  return pos;
};
StateBlock.prototype.skipSpacesBack = function skipSpacesBack(pos, min) {
  if (pos <= min) {
    return pos;
  }
  while (pos > min) {
    if (!isSpace(this.src.charCodeAt(--pos))) {
      return pos + 1;
    }
  }
  return pos;
};
StateBlock.prototype.skipChars = function skipChars(pos, code2) {
  for (let max = this.src.length; pos < max; pos++) {
    if (this.src.charCodeAt(pos) !== code2) {
      break;
    }
  }
  return pos;
};
StateBlock.prototype.skipCharsBack = function skipCharsBack(pos, code2, min) {
  if (pos <= min) {
    return pos;
  }
  while (pos > min) {
    if (code2 !== this.src.charCodeAt(--pos)) {
      return pos + 1;
    }
  }
  return pos;
};
StateBlock.prototype.getLines = function getLines(begin, end, indent, keepLastLF) {
  if (begin >= end) {
    return "";
  }
  const queue = new Array(end - begin);
  for (let i = 0, line = begin; line < end; line++, i++) {
    let lineIndent = 0;
    const lineStart = this.bMarks[line];
    let first = lineStart;
    let last;
    if (line + 1 < end || keepLastLF) {
      last = this.eMarks[line] + 1;
    } else {
      last = this.eMarks[line];
    }
    while (first < last && lineIndent < indent) {
      const ch = this.src.charCodeAt(first);
      if (isSpace(ch)) {
        if (ch === 9) {
          lineIndent += 4 - (lineIndent + this.bsCount[line]) % 4;
        } else {
          lineIndent++;
        }
      } else if (first - lineStart < this.tShift[line]) {
        lineIndent++;
      } else {
        break;
      }
      first++;
    }
    if (lineIndent > indent) {
      queue[i] = new Array(lineIndent - indent + 1).join(" ") + this.src.slice(first, last);
    } else {
      queue[i] = this.src.slice(first, last);
    }
  }
  return queue.join("");
};
StateBlock.prototype.Token = token_default;
var state_block_default = StateBlock;

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/table.mjs
var MAX_AUTOCOMPLETED_CELLS = 65536;
function getLine(state, line) {
  const pos = state.bMarks[line] + state.tShift[line];
  const max = state.eMarks[line];
  return state.src.slice(pos, max);
}
function escapedSplit(str) {
  const result = [];
  const max = str.length;
  let pos = 0;
  let ch = str.charCodeAt(pos);
  let isEscaped = false;
  let lastPos = 0;
  let current = "";
  while (pos < max) {
    if (ch === 124) {
      if (!isEscaped) {
        result.push(current + str.substring(lastPos, pos));
        current = "";
        lastPos = pos + 1;
      } else {
        current += str.substring(lastPos, pos - 1);
        lastPos = pos;
      }
    }
    isEscaped = ch === 92;
    pos++;
    ch = str.charCodeAt(pos);
  }
  result.push(current + str.substring(lastPos));
  return result;
}
function table(state, startLine, endLine, silent) {
  if (startLine + 2 > endLine) {
    return false;
  }
  let nextLine = startLine + 1;
  if (state.sCount[nextLine] < state.blkIndent) {
    return false;
  }
  if (state.sCount[nextLine] - state.blkIndent >= 4) {
    return false;
  }
  let pos = state.bMarks[nextLine] + state.tShift[nextLine];
  if (pos >= state.eMarks[nextLine]) {
    return false;
  }
  const firstCh = state.src.charCodeAt(pos++);
  if (firstCh !== 124 && firstCh !== 45 && firstCh !== 58) {
    return false;
  }
  if (pos >= state.eMarks[nextLine]) {
    return false;
  }
  const secondCh = state.src.charCodeAt(pos++);
  if (secondCh !== 124 && secondCh !== 45 && secondCh !== 58 && !isSpace(secondCh)) {
    return false;
  }
  if (firstCh === 45 && isSpace(secondCh)) {
    return false;
  }
  while (pos < state.eMarks[nextLine]) {
    const ch = state.src.charCodeAt(pos);
    if (ch !== 124 && ch !== 45 && ch !== 58 && !isSpace(ch)) {
      return false;
    }
    pos++;
  }
  let lineText2 = getLine(state, startLine + 1);
  let columns = lineText2.split("|");
  const aligns = [];
  for (let i = 0; i < columns.length; i++) {
    const t = columns[i].trim();
    if (!t) {
      if (i === 0 || i === columns.length - 1) {
        continue;
      } else {
        return false;
      }
    }
    if (!/^:?-+:?$/.test(t)) {
      return false;
    }
    if (t.charCodeAt(t.length - 1) === 58) {
      aligns.push(t.charCodeAt(0) === 58 ? "center" : "right");
    } else if (t.charCodeAt(0) === 58) {
      aligns.push("left");
    } else {
      aligns.push("");
    }
  }
  lineText2 = getLine(state, startLine).trim();
  if (lineText2.indexOf("|") === -1) {
    return false;
  }
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  columns = escapedSplit(lineText2);
  if (columns.length && columns[0] === "")
    columns.shift();
  if (columns.length && columns[columns.length - 1] === "")
    columns.pop();
  const columnCount = columns.length;
  if (columnCount === 0 || columnCount !== aligns.length) {
    return false;
  }
  if (silent) {
    return true;
  }
  const oldParentType = state.parentType;
  state.parentType = "table";
  const terminatorRules = state.md.block.ruler.getRules("blockquote");
  const token_to = state.push("table_open", "table", 1);
  const tableLines = [startLine, 0];
  token_to.map = tableLines;
  const token_tho = state.push("thead_open", "thead", 1);
  token_tho.map = [startLine, startLine + 1];
  const token_htro = state.push("tr_open", "tr", 1);
  token_htro.map = [startLine, startLine + 1];
  for (let i = 0; i < columns.length; i++) {
    const token_ho = state.push("th_open", "th", 1);
    if (aligns[i]) {
      token_ho.attrs = [["style", "text-align:" + aligns[i]]];
    }
    const token_il = state.push("inline", "", 0);
    token_il.content = columns[i].trim();
    token_il.children = [];
    state.push("th_close", "th", -1);
  }
  state.push("tr_close", "tr", -1);
  state.push("thead_close", "thead", -1);
  let tbodyLines;
  let autocompletedCells = 0;
  for (nextLine = startLine + 2; nextLine < endLine; nextLine++) {
    if (state.sCount[nextLine] < state.blkIndent) {
      break;
    }
    let terminate = false;
    for (let i = 0, l = terminatorRules.length; i < l; i++) {
      if (terminatorRules[i](state, nextLine, endLine, true)) {
        terminate = true;
        break;
      }
    }
    if (terminate) {
      break;
    }
    lineText2 = getLine(state, nextLine).trim();
    if (!lineText2) {
      break;
    }
    if (state.sCount[nextLine] - state.blkIndent >= 4) {
      break;
    }
    columns = escapedSplit(lineText2);
    if (columns.length && columns[0] === "")
      columns.shift();
    if (columns.length && columns[columns.length - 1] === "")
      columns.pop();
    autocompletedCells += columnCount - columns.length;
    if (autocompletedCells > MAX_AUTOCOMPLETED_CELLS) {
      break;
    }
    if (nextLine === startLine + 2) {
      const token_tbo = state.push("tbody_open", "tbody", 1);
      token_tbo.map = tbodyLines = [startLine + 2, 0];
    }
    const token_tro = state.push("tr_open", "tr", 1);
    token_tro.map = [nextLine, nextLine + 1];
    for (let i = 0; i < columnCount; i++) {
      const token_tdo = state.push("td_open", "td", 1);
      if (aligns[i]) {
        token_tdo.attrs = [["style", "text-align:" + aligns[i]]];
      }
      const token_il = state.push("inline", "", 0);
      token_il.content = columns[i] ? columns[i].trim() : "";
      token_il.children = [];
      state.push("td_close", "td", -1);
    }
    state.push("tr_close", "tr", -1);
  }
  if (tbodyLines) {
    state.push("tbody_close", "tbody", -1);
    tbodyLines[1] = nextLine;
  }
  state.push("table_close", "table", -1);
  tableLines[1] = nextLine;
  state.parentType = oldParentType;
  state.line = nextLine;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/code.mjs
function code(state, startLine, endLine) {
  if (state.sCount[startLine] - state.blkIndent < 4) {
    return false;
  }
  let nextLine = startLine + 1;
  let last = nextLine;
  while (nextLine < endLine) {
    if (state.isEmpty(nextLine)) {
      nextLine++;
      continue;
    }
    if (state.sCount[nextLine] - state.blkIndent >= 4) {
      nextLine++;
      last = nextLine;
      continue;
    }
    break;
  }
  state.line = last;
  const token = state.push("code_block", "code", 0);
  token.content = state.getLines(startLine, last, 4 + state.blkIndent, false) + "\n";
  token.map = [startLine, state.line];
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/fence.mjs
function fence(state, startLine, endLine, silent) {
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let max = state.eMarks[startLine];
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  if (pos + 3 > max) {
    return false;
  }
  const marker = state.src.charCodeAt(pos);
  if (marker !== 126 && marker !== 96) {
    return false;
  }
  let mem = pos;
  pos = state.skipChars(pos, marker);
  let len = pos - mem;
  if (len < 3) {
    return false;
  }
  const markup = state.src.slice(mem, pos);
  const params = state.src.slice(pos, max);
  if (marker === 96) {
    if (params.indexOf(String.fromCharCode(marker)) >= 0) {
      return false;
    }
  }
  if (silent) {
    return true;
  }
  let nextLine = startLine;
  let haveEndMarker = false;
  for (; ; ) {
    nextLine++;
    if (nextLine >= endLine) {
      break;
    }
    pos = mem = state.bMarks[nextLine] + state.tShift[nextLine];
    max = state.eMarks[nextLine];
    if (pos < max && state.sCount[nextLine] < state.blkIndent) {
      break;
    }
    if (state.src.charCodeAt(pos) !== marker) {
      continue;
    }
    if (state.sCount[nextLine] - state.blkIndent >= 4) {
      continue;
    }
    pos = state.skipChars(pos, marker);
    if (pos - mem < len) {
      continue;
    }
    pos = state.skipSpaces(pos);
    if (pos < max) {
      continue;
    }
    haveEndMarker = true;
    break;
  }
  len = state.sCount[startLine];
  state.line = nextLine + (haveEndMarker ? 1 : 0);
  const token = state.push("fence", "code", 0);
  token.info = params;
  token.content = state.getLines(startLine + 1, nextLine, len, true);
  token.markup = markup;
  token.map = [startLine, state.line];
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/blockquote.mjs
function blockquote(state, startLine, endLine, silent) {
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let max = state.eMarks[startLine];
  const oldLineMax = state.lineMax;
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  if (state.src.charCodeAt(pos) !== 62) {
    return false;
  }
  if (silent) {
    return true;
  }
  const oldBMarks = [];
  const oldBSCount = [];
  const oldSCount = [];
  const oldTShift = [];
  const terminatorRules = state.md.block.ruler.getRules("blockquote");
  const oldParentType = state.parentType;
  state.parentType = "blockquote";
  let lastLineEmpty = false;
  let nextLine;
  for (nextLine = startLine; nextLine < endLine; nextLine++) {
    const isOutdented = state.sCount[nextLine] < state.blkIndent;
    pos = state.bMarks[nextLine] + state.tShift[nextLine];
    max = state.eMarks[nextLine];
    if (pos >= max) {
      break;
    }
    if (state.src.charCodeAt(pos++) === 62 && !isOutdented) {
      let initial = state.sCount[nextLine] + 1;
      let spaceAfterMarker;
      let adjustTab;
      if (state.src.charCodeAt(pos) === 32) {
        pos++;
        initial++;
        adjustTab = false;
        spaceAfterMarker = true;
      } else if (state.src.charCodeAt(pos) === 9) {
        spaceAfterMarker = true;
        if ((state.bsCount[nextLine] + initial) % 4 === 3) {
          pos++;
          initial++;
          adjustTab = false;
        } else {
          adjustTab = true;
        }
      } else {
        spaceAfterMarker = false;
      }
      let offset = initial;
      oldBMarks.push(state.bMarks[nextLine]);
      state.bMarks[nextLine] = pos;
      while (pos < max) {
        const ch = state.src.charCodeAt(pos);
        if (isSpace(ch)) {
          if (ch === 9) {
            offset += 4 - (offset + state.bsCount[nextLine] + (adjustTab ? 1 : 0)) % 4;
          } else {
            offset++;
          }
        } else {
          break;
        }
        pos++;
      }
      lastLineEmpty = pos >= max;
      oldBSCount.push(state.bsCount[nextLine]);
      state.bsCount[nextLine] = state.sCount[nextLine] + 1 + (spaceAfterMarker ? 1 : 0);
      oldSCount.push(state.sCount[nextLine]);
      state.sCount[nextLine] = offset - initial;
      oldTShift.push(state.tShift[nextLine]);
      state.tShift[nextLine] = pos - state.bMarks[nextLine];
      continue;
    }
    if (lastLineEmpty) {
      break;
    }
    let terminate = false;
    for (let i = 0, l = terminatorRules.length; i < l; i++) {
      if (terminatorRules[i](state, nextLine, endLine, true)) {
        terminate = true;
        break;
      }
    }
    if (terminate) {
      state.lineMax = nextLine;
      if (state.blkIndent !== 0) {
        oldBMarks.push(state.bMarks[nextLine]);
        oldBSCount.push(state.bsCount[nextLine]);
        oldTShift.push(state.tShift[nextLine]);
        oldSCount.push(state.sCount[nextLine]);
        state.sCount[nextLine] -= state.blkIndent;
      }
      break;
    }
    oldBMarks.push(state.bMarks[nextLine]);
    oldBSCount.push(state.bsCount[nextLine]);
    oldTShift.push(state.tShift[nextLine]);
    oldSCount.push(state.sCount[nextLine]);
    state.sCount[nextLine] = -1;
  }
  const oldIndent = state.blkIndent;
  state.blkIndent = 0;
  const token_o = state.push("blockquote_open", "blockquote", 1);
  token_o.markup = ">";
  const lines = [startLine, 0];
  token_o.map = lines;
  state.md.block.tokenize(state, startLine, nextLine);
  const token_c = state.push("blockquote_close", "blockquote", -1);
  token_c.markup = ">";
  state.lineMax = oldLineMax;
  state.parentType = oldParentType;
  lines[1] = state.line;
  for (let i = 0; i < oldTShift.length; i++) {
    state.bMarks[i + startLine] = oldBMarks[i];
    state.tShift[i + startLine] = oldTShift[i];
    state.sCount[i + startLine] = oldSCount[i];
    state.bsCount[i + startLine] = oldBSCount[i];
  }
  state.blkIndent = oldIndent;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/hr.mjs
function hr(state, startLine, endLine, silent) {
  const max = state.eMarks[startLine];
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  const marker = state.src.charCodeAt(pos++);
  if (marker !== 42 && marker !== 45 && marker !== 95) {
    return false;
  }
  let cnt = 1;
  while (pos < max) {
    const ch = state.src.charCodeAt(pos++);
    if (ch !== marker && !isSpace(ch)) {
      return false;
    }
    if (ch === marker) {
      cnt++;
    }
  }
  if (cnt < 3) {
    return false;
  }
  if (silent) {
    return true;
  }
  state.line = startLine + 1;
  const token = state.push("hr", "hr", 0);
  token.map = [startLine, state.line];
  token.markup = Array(cnt + 1).join(String.fromCharCode(marker));
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/list.mjs
function skipBulletListMarker(state, startLine) {
  const max = state.eMarks[startLine];
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  const marker = state.src.charCodeAt(pos++);
  if (marker !== 42 && marker !== 45 && marker !== 43) {
    return -1;
  }
  if (pos < max) {
    const ch = state.src.charCodeAt(pos);
    if (!isSpace(ch)) {
      return -1;
    }
  }
  return pos;
}
function skipOrderedListMarker(state, startLine) {
  const start = state.bMarks[startLine] + state.tShift[startLine];
  const max = state.eMarks[startLine];
  let pos = start;
  if (pos + 1 >= max) {
    return -1;
  }
  let ch = state.src.charCodeAt(pos++);
  if (ch < 48 || ch > 57) {
    return -1;
  }
  for (; ; ) {
    if (pos >= max) {
      return -1;
    }
    ch = state.src.charCodeAt(pos++);
    if (ch >= 48 && ch <= 57) {
      if (pos - start >= 10) {
        return -1;
      }
      continue;
    }
    if (ch === 41 || ch === 46) {
      break;
    }
    return -1;
  }
  if (pos < max) {
    ch = state.src.charCodeAt(pos);
    if (!isSpace(ch)) {
      return -1;
    }
  }
  return pos;
}
function markTightParagraphs(state, idx) {
  const level = state.level + 2;
  for (let i = idx + 2, l = state.tokens.length - 2; i < l; i++) {
    if (state.tokens[i].level === level && state.tokens[i].type === "paragraph_open") {
      state.tokens[i + 2].hidden = true;
      state.tokens[i].hidden = true;
      i += 2;
    }
  }
}
function list(state, startLine, endLine, silent) {
  let max, pos, start, token;
  let nextLine = startLine;
  let tight = true;
  if (state.sCount[nextLine] - state.blkIndent >= 4) {
    return false;
  }
  if (state.listIndent >= 0 && state.sCount[nextLine] - state.listIndent >= 4 && state.sCount[nextLine] < state.blkIndent) {
    return false;
  }
  let isTerminatingParagraph = false;
  if (silent && state.parentType === "paragraph") {
    if (state.sCount[nextLine] >= state.blkIndent) {
      isTerminatingParagraph = true;
    }
  }
  let isOrdered;
  let markerValue;
  let posAfterMarker;
  if ((posAfterMarker = skipOrderedListMarker(state, nextLine)) >= 0) {
    isOrdered = true;
    start = state.bMarks[nextLine] + state.tShift[nextLine];
    markerValue = Number(state.src.slice(start, posAfterMarker - 1));
    if (isTerminatingParagraph && markerValue !== 1)
      return false;
  } else if ((posAfterMarker = skipBulletListMarker(state, nextLine)) >= 0) {
    isOrdered = false;
  } else {
    return false;
  }
  if (isTerminatingParagraph) {
    if (state.skipSpaces(posAfterMarker) >= state.eMarks[nextLine])
      return false;
  }
  if (silent) {
    return true;
  }
  const markerCharCode = state.src.charCodeAt(posAfterMarker - 1);
  const listTokIdx = state.tokens.length;
  if (isOrdered) {
    token = state.push("ordered_list_open", "ol", 1);
    if (markerValue !== 1) {
      token.attrs = [["start", markerValue]];
    }
  } else {
    token = state.push("bullet_list_open", "ul", 1);
  }
  const listLines = [nextLine, 0];
  token.map = listLines;
  token.markup = String.fromCharCode(markerCharCode);
  let prevEmptyEnd = false;
  const terminatorRules = state.md.block.ruler.getRules("list");
  const oldParentType = state.parentType;
  state.parentType = "list";
  while (nextLine < endLine) {
    pos = posAfterMarker;
    max = state.eMarks[nextLine];
    const initial = state.sCount[nextLine] + posAfterMarker - (state.bMarks[nextLine] + state.tShift[nextLine]);
    let offset = initial;
    while (pos < max) {
      const ch = state.src.charCodeAt(pos);
      if (ch === 9) {
        offset += 4 - (offset + state.bsCount[nextLine]) % 4;
      } else if (ch === 32) {
        offset++;
      } else {
        break;
      }
      pos++;
    }
    const contentStart = pos;
    let indentAfterMarker;
    if (contentStart >= max) {
      indentAfterMarker = 1;
    } else {
      indentAfterMarker = offset - initial;
    }
    if (indentAfterMarker > 4) {
      indentAfterMarker = 1;
    }
    const indent = initial + indentAfterMarker;
    token = state.push("list_item_open", "li", 1);
    token.markup = String.fromCharCode(markerCharCode);
    const itemLines = [nextLine, 0];
    token.map = itemLines;
    if (isOrdered) {
      token.info = state.src.slice(start, posAfterMarker - 1);
    }
    const oldTight = state.tight;
    const oldTShift = state.tShift[nextLine];
    const oldSCount = state.sCount[nextLine];
    const oldListIndent = state.listIndent;
    state.listIndent = state.blkIndent;
    state.blkIndent = indent;
    state.tight = true;
    state.tShift[nextLine] = contentStart - state.bMarks[nextLine];
    state.sCount[nextLine] = offset;
    if (contentStart >= max && state.isEmpty(nextLine + 1)) {
      state.line = Math.min(state.line + 2, endLine);
    } else {
      state.md.block.tokenize(state, nextLine, endLine, true);
    }
    if (!state.tight || prevEmptyEnd) {
      tight = false;
    }
    prevEmptyEnd = state.line - nextLine > 1 && state.isEmpty(state.line - 1);
    state.blkIndent = state.listIndent;
    state.listIndent = oldListIndent;
    state.tShift[nextLine] = oldTShift;
    state.sCount[nextLine] = oldSCount;
    state.tight = oldTight;
    token = state.push("list_item_close", "li", -1);
    token.markup = String.fromCharCode(markerCharCode);
    nextLine = state.line;
    itemLines[1] = nextLine;
    if (nextLine >= endLine) {
      break;
    }
    if (state.sCount[nextLine] < state.blkIndent) {
      break;
    }
    if (state.sCount[nextLine] - state.blkIndent >= 4) {
      break;
    }
    let terminate = false;
    for (let i = 0, l = terminatorRules.length; i < l; i++) {
      if (terminatorRules[i](state, nextLine, endLine, true)) {
        terminate = true;
        break;
      }
    }
    if (terminate) {
      break;
    }
    if (isOrdered) {
      posAfterMarker = skipOrderedListMarker(state, nextLine);
      if (posAfterMarker < 0) {
        break;
      }
      start = state.bMarks[nextLine] + state.tShift[nextLine];
    } else {
      posAfterMarker = skipBulletListMarker(state, nextLine);
      if (posAfterMarker < 0) {
        break;
      }
    }
    if (markerCharCode !== state.src.charCodeAt(posAfterMarker - 1)) {
      break;
    }
  }
  if (isOrdered) {
    token = state.push("ordered_list_close", "ol", -1);
  } else {
    token = state.push("bullet_list_close", "ul", -1);
  }
  token.markup = String.fromCharCode(markerCharCode);
  listLines[1] = nextLine;
  state.line = nextLine;
  state.parentType = oldParentType;
  if (tight) {
    markTightParagraphs(state, listTokIdx);
  }
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/reference.mjs
var MAX_LABEL_LENGTH = 999;
function countCodePoints(str) {
  let length = str.length;
  for (let i = 0; i < str.length - 1; i++) {
    const high = str.charCodeAt(i);
    if (high < 55296 || high > 56319) {
      continue;
    }
    const low = str.charCodeAt(i + 1);
    if (low >= 56320 && low <= 57343) {
      length--;
      i++;
    }
  }
  return length;
}
function lineEnd(state, line) {
  return Math.min(state.eMarks[line] + 1, state.src.length);
}
function getNextLinePos(state, nextLine) {
  const endLine = state.lineMax;
  if (nextLine >= endLine || state.isEmpty(nextLine)) {
    return -1;
  }
  let isContinuation = false;
  if (state.sCount[nextLine] - state.blkIndent > 3) {
    isContinuation = true;
  }
  if (state.sCount[nextLine] < 0) {
    isContinuation = true;
  }
  if (!isContinuation) {
    const terminatorRules = state.md.block.ruler.getRules("reference");
    const oldParentType = state.parentType;
    state.parentType = "reference";
    let terminate = false;
    for (let i = 0, l = terminatorRules.length; i < l; i++) {
      if (terminatorRules[i](state, nextLine, endLine, true)) {
        terminate = true;
        break;
      }
    }
    state.parentType = oldParentType;
    if (terminate) {
      return -1;
    }
  }
  return state.bMarks[nextLine] + state.tShift[nextLine];
}
function reference(state, startLine, _endLine, silent) {
  const src = state.src;
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let nextLine = startLine + 1;
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  if (src.charCodeAt(pos) !== 91) {
    return false;
  }
  let max = lineEnd(state, startLine);
  let rawLabel = "";
  let labelEnd = -1;
  let segmentStart = ++pos;
  while (pos < max) {
    if (rawLabel.length + pos - segmentStart > MAX_LABEL_LENGTH * 2) {
      return false;
    }
    let ch = src.charCodeAt(pos);
    if (ch === 91) {
      return false;
    }
    if (ch === 93) {
      labelEnd = pos;
      break;
    }
    if (ch === 92) {
      ch = src.charCodeAt(++pos);
    }
    if (ch === 10 && pos < max) {
      const nextPos = getNextLinePos(state, nextLine);
      if (nextPos < 0) {
        return false;
      }
      rawLabel += src.slice(segmentStart, max);
      pos = segmentStart = nextPos;
      max = lineEnd(state, nextLine++);
      continue;
    }
    pos++;
  }
  if (labelEnd < 0 || src.charCodeAt(labelEnd + 1) !== 58) {
    return false;
  }
  rawLabel += src.slice(segmentStart, labelEnd);
  if (rawLabel.length > MAX_LABEL_LENGTH && countCodePoints(rawLabel) > MAX_LABEL_LENGTH) {
    return false;
  }
  pos = labelEnd + 2;
  while (pos < max) {
    const ch = src.charCodeAt(pos);
    if (ch === 10) {
      const nextPos = getNextLinePos(state, nextLine);
      if (nextPos < 0) {
        break;
      }
      pos = nextPos;
      max = lineEnd(state, nextLine++);
    } else if (isSpace(ch)) {
      pos++;
    } else {
      break;
    }
  }
  const destRes = state.md.helpers.parseLinkDestination(src, pos, max);
  if (!destRes.ok) {
    return false;
  }
  const href = state.md.normalizeLink(destRes.str);
  if (!state.md.validateLink(href)) {
    return false;
  }
  pos = destRes.pos;
  const destEndPos = pos;
  const destEndMax = max;
  const destEndLineNo = nextLine;
  while (pos < max) {
    const ch = src.charCodeAt(pos);
    if (ch === 10) {
      const nextPos = getNextLinePos(state, nextLine);
      if (nextPos < 0) {
        break;
      }
      pos = nextPos;
      max = lineEnd(state, nextLine++);
    } else if (isSpace(ch)) {
      pos++;
    } else {
      break;
    }
  }
  const titleStart = pos;
  let titleRes = state.md.helpers.parseLinkTitle(src, pos, max);
  while (titleRes.can_continue) {
    const nextPos = getNextLinePos(state, nextLine);
    if (nextPos < 0)
      break;
    pos = nextPos;
    max = lineEnd(state, nextLine++);
    titleRes = state.md.helpers.parseLinkTitle(src, pos, max, titleRes);
  }
  let title;
  if (titleStart !== destEndPos && titleRes.ok) {
    title = titleRes.str;
    pos = titleRes.pos;
  } else {
    title = "";
    pos = destEndPos;
    max = destEndMax;
    nextLine = destEndLineNo;
  }
  while (pos < max) {
    const ch = src.charCodeAt(pos);
    if (!isSpace(ch)) {
      break;
    }
    pos++;
  }
  if (pos < max && src.charCodeAt(pos) !== 10) {
    if (title) {
      title = "";
      pos = destEndPos;
      max = destEndMax;
      nextLine = destEndLineNo;
      while (pos < max) {
        const ch = src.charCodeAt(pos);
        if (!isSpace(ch)) {
          break;
        }
        pos++;
      }
    }
  }
  if (pos < max && src.charCodeAt(pos) !== 10) {
    return false;
  }
  const label = normalizeReference(rawLabel);
  if (!label) {
    return false;
  }
  if (silent) {
    return true;
  }
  if (typeof state.env.references === "undefined") {
    state.env.references = {};
  }
  if (typeof state.env.references[label] === "undefined") {
    state.env.references[label] = { title, href };
  }
  state.line = nextLine;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/common/html_blocks.mjs
var html_blocks_default = [
  "address",
  "article",
  "aside",
  "base",
  "basefont",
  "blockquote",
  "body",
  "caption",
  "center",
  "col",
  "colgroup",
  "dd",
  "details",
  "dialog",
  "dir",
  "div",
  "dl",
  "dt",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "frame",
  "frameset",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "head",
  "header",
  "hr",
  "html",
  "iframe",
  "legend",
  "li",
  "link",
  "main",
  "menu",
  "menuitem",
  "nav",
  "noframes",
  "ol",
  "optgroup",
  "option",
  "p",
  "param",
  "search",
  "section",
  "summary",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "title",
  "tr",
  "track",
  "ul"
];

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/common/html_re.mjs
var attr_name = "[a-zA-Z_:][a-zA-Z0-9:._-]*";
var unquoted = "[^\"'=<>`\\x00-\\x20]+";
var single_quoted = "'[^']*'";
var double_quoted = '"[^"]*"';
var attr_value = "(?:" + unquoted + "|" + single_quoted + "|" + double_quoted + ")";
var attribute = "(?:\\s+" + attr_name + "(?:\\s*=\\s*" + attr_value + ")?)";
var open_tag = "<[A-Za-z][A-Za-z0-9\\-]*" + attribute + "*\\s*\\/?>";
var close_tag = "<\\/[A-Za-z][A-Za-z0-9\\-]*\\s*>";
var comment = "<!---?>|<!--(?:[^-]|-[^-]|--[^>])*-->";
var processing = "<[?][\\s\\S]*?[?]>";
var declaration = "<![A-Za-z][^>]*>";
var cdata = "<!\\[CDATA\\[[\\s\\S]*?\\]\\]>";
var HTML_TAG_RE = new RegExp("^(?:" + open_tag + "|" + close_tag + "|" + comment + "|" + processing + "|" + declaration + "|" + cdata + ")");
var HTML_OPEN_CLOSE_TAG_RE = new RegExp("^(?:" + open_tag + "|" + close_tag + ")");

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/html_block.mjs
var HTML_SEQUENCES = [
  [/^<(script|pre|style|textarea)(?=(\s|>|$))/i, /<\/(script|pre|style|textarea)>/i, true],
  [/^<!--/, /-->/, true],
  [/^<\?/, /\?>/, true],
  [/^<![A-Za-z]/, />/, true],
  [/^<!\[CDATA\[/, /\]\]>/, true],
  [new RegExp("^</?(" + html_blocks_default.join("|") + ")(?=(\\s|/?>|$))", "i"), /^$/, true],
  [new RegExp(HTML_OPEN_CLOSE_TAG_RE.source + "\\s*$"), /^$/, false]
];
function html_block(state, startLine, endLine, silent) {
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let max = state.eMarks[startLine];
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  if (!state.md.options.html) {
    return false;
  }
  if (state.src.charCodeAt(pos) !== 60) {
    return false;
  }
  let lineText2 = state.src.slice(pos, max);
  let i = 0;
  for (; i < HTML_SEQUENCES.length; i++) {
    if (HTML_SEQUENCES[i][0].test(lineText2)) {
      break;
    }
  }
  if (i === HTML_SEQUENCES.length) {
    return false;
  }
  if (silent) {
    return HTML_SEQUENCES[i][2];
  }
  let nextLine = startLine + 1;
  const endsOnBlankLine = HTML_SEQUENCES[i][1].test("");
  if (!HTML_SEQUENCES[i][1].test(lineText2)) {
    for (; nextLine < endLine; nextLine++) {
      if (state.sCount[nextLine] < state.blkIndent) {
        if (endsOnBlankLine || !state.isEmpty(nextLine)) {
          break;
        }
      }
      pos = state.bMarks[nextLine] + state.tShift[nextLine];
      max = state.eMarks[nextLine];
      lineText2 = state.src.slice(pos, max);
      if (HTML_SEQUENCES[i][1].test(lineText2)) {
        if (lineText2.length !== 0) {
          nextLine++;
        }
        break;
      }
    }
  }
  state.line = nextLine;
  const token = state.push("html_block", "", 0);
  token.map = [startLine, nextLine];
  token.content = state.getLines(startLine, nextLine, state.blkIndent, true);
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/heading.mjs
function heading(state, startLine, endLine, silent) {
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let max = state.eMarks[startLine];
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  let ch = state.src.charCodeAt(pos);
  if (ch !== 35 || pos >= max) {
    return false;
  }
  let level = 1;
  ch = state.src.charCodeAt(++pos);
  while (ch === 35 && pos < max && level <= 6) {
    level++;
    ch = state.src.charCodeAt(++pos);
  }
  if (level > 6 || pos < max && !isSpace(ch)) {
    return false;
  }
  if (silent) {
    return true;
  }
  max = state.skipSpacesBack(max, pos);
  const tmp = state.skipCharsBack(max, 35, pos);
  if (tmp > pos && isSpace(state.src.charCodeAt(tmp - 1))) {
    max = tmp;
  }
  state.line = startLine + 1;
  const token_o = state.push("heading_open", "h" + String(level), 1);
  token_o.markup = "########".slice(0, level);
  token_o.map = [startLine, state.line];
  const token_i = state.push("inline", "", 0);
  token_i.content = asciiTrim(state.src.slice(pos, max));
  token_i.map = [startLine, state.line];
  token_i.children = [];
  const token_c = state.push("heading_close", "h" + String(level), -1);
  token_c.markup = "########".slice(0, level);
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/lheading.mjs
function lheading(state, startLine, endLine) {
  const terminatorRules = state.md.block.ruler.getRules("paragraph");
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  const oldParentType = state.parentType;
  state.parentType = "paragraph";
  let level = 0;
  let marker;
  let nextLine = startLine + 1;
  for (; nextLine < endLine && !state.isEmpty(nextLine); nextLine++) {
    if (state.sCount[nextLine] - state.blkIndent > 3) {
      continue;
    }
    if (state.sCount[nextLine] >= state.blkIndent) {
      let pos = state.bMarks[nextLine] + state.tShift[nextLine];
      const max = state.eMarks[nextLine];
      if (pos < max) {
        marker = state.src.charCodeAt(pos);
        if (marker === 45 || marker === 61) {
          pos = state.skipChars(pos, marker);
          pos = state.skipSpaces(pos);
          if (pos >= max) {
            level = marker === 61 ? 1 : 2;
            break;
          }
        }
      }
    }
    if (state.sCount[nextLine] < 0) {
      continue;
    }
    let terminate = false;
    for (let i = 0, l = terminatorRules.length; i < l; i++) {
      if (terminatorRules[i](state, nextLine, endLine, true)) {
        terminate = true;
        break;
      }
    }
    if (terminate) {
      break;
    }
  }
  if (!level) {
    state.parentType = oldParentType;
    return false;
  }
  const content = asciiTrim(state.getLines(startLine, nextLine, state.blkIndent, false));
  state.line = nextLine + 1;
  const token_o = state.push("heading_open", "h" + String(level), 1);
  token_o.markup = String.fromCharCode(marker);
  token_o.map = [startLine, state.line];
  const token_i = state.push("inline", "", 0);
  token_i.content = content;
  token_i.map = [startLine, state.line - 1];
  token_i.children = [];
  const token_c = state.push("heading_close", "h" + String(level), -1);
  token_c.markup = String.fromCharCode(marker);
  state.parentType = oldParentType;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_block/paragraph.mjs
function paragraph(state, startLine, endLine) {
  const terminatorRules = state.md.block.ruler.getRules("paragraph");
  const oldParentType = state.parentType;
  let nextLine = startLine + 1;
  state.parentType = "paragraph";
  for (; nextLine < endLine && !state.isEmpty(nextLine); nextLine++) {
    if (state.sCount[nextLine] - state.blkIndent > 3) {
      continue;
    }
    if (state.sCount[nextLine] < 0) {
      continue;
    }
    let terminate = false;
    for (let i = 0, l = terminatorRules.length; i < l; i++) {
      if (terminatorRules[i](state, nextLine, endLine, true)) {
        terminate = true;
        break;
      }
    }
    if (terminate) {
      break;
    }
  }
  const content = asciiTrim(state.getLines(startLine, nextLine, state.blkIndent, false));
  state.line = nextLine;
  const token_o = state.push("paragraph_open", "p", 1);
  token_o.map = [startLine, state.line];
  const token_i = state.push("inline", "", 0);
  token_i.content = content;
  token_i.map = [startLine, state.line];
  token_i.children = [];
  state.push("paragraph_close", "p", -1);
  state.parentType = oldParentType;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/parser_block.mjs
var _rules2 = [
  // First 2 params - rule name & source. Secondary array - list of rules,
  // which can be terminated by this one.
  ["table", table, ["paragraph", "reference"]],
  ["code", code],
  ["fence", fence, ["paragraph", "reference", "blockquote", "list"]],
  ["blockquote", blockquote, ["paragraph", "reference", "blockquote", "list"]],
  ["hr", hr, ["paragraph", "reference", "blockquote", "list"]],
  ["list", list, ["paragraph", "reference", "blockquote"]],
  ["reference", reference],
  ["html_block", html_block, ["paragraph", "reference", "blockquote"]],
  ["heading", heading, ["paragraph", "reference", "blockquote"]],
  ["lheading", lheading],
  ["paragraph", paragraph]
];
function ParserBlock() {
  this.ruler = new ruler_default();
  for (let i = 0; i < _rules2.length; i++) {
    this.ruler.push(_rules2[i][0], _rules2[i][1], { alt: (_rules2[i][2] || []).slice() });
  }
}
ParserBlock.prototype.tokenize = function(state, startLine, endLine) {
  const rules = this.ruler.getRules("");
  const len = rules.length;
  const maxNesting = state.md.options.maxNesting;
  let line = startLine;
  let hasEmptyLines = false;
  while (line < endLine) {
    state.line = line = state.skipEmptyLines(line);
    if (line >= endLine) {
      break;
    }
    if (state.sCount[line] < state.blkIndent) {
      break;
    }
    if (state.level >= maxNesting) {
      state.line = endLine;
      break;
    }
    const prevLine = state.line;
    let ok = false;
    for (let i = 0; i < len; i++) {
      ok = rules[i](state, line, endLine, false);
      if (ok) {
        if (prevLine >= state.line) {
          throw new Error("block rule didn't increment state.line");
        }
        break;
      }
    }
    if (!ok)
      throw new Error("none of the block rules matched");
    state.tight = !hasEmptyLines;
    if (state.isEmpty(state.line - 1)) {
      hasEmptyLines = true;
    }
    line = state.line;
    if (line < endLine && state.isEmpty(line)) {
      hasEmptyLines = true;
      line++;
      state.line = line;
    }
  }
};
ParserBlock.prototype.parse = function(src, md, env, outTokens) {
  if (!src) {
    return;
  }
  const state = new this.State(src, md, env, outTokens);
  this.tokenize(state, state.line, state.lineMax);
};
ParserBlock.prototype.State = state_block_default;
var parser_block_default = ParserBlock;

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/state_inline.mjs
function StateInline(src, md, env, outTokens) {
  this.src = src;
  this.env = env;
  this.md = md;
  this.tokens = outTokens;
  this.tokens_meta = Array(outTokens.length);
  this.pos = 0;
  this.posMax = this.src.length;
  this.level = 0;
  this.pending = "";
  this.pendingLevel = 0;
  this.cache = {};
  this.delimiters = [];
  this._prev_delimiters = [];
  this.backticks = {};
  this.backticksScanned = false;
  this.skipHtmlSpecial = false;
  this.linkLevel = 0;
}
StateInline.prototype.pushPending = function() {
  const token = new token_default("text", "", 0);
  token.content = this.pending;
  token.level = this.pendingLevel;
  this.tokens.push(token);
  this.pending = "";
  return token;
};
StateInline.prototype.push = function(type, tag, nesting) {
  if (this.pending) {
    this.pushPending();
  }
  const token = new token_default(type, tag, nesting);
  let token_meta = null;
  if (nesting < 0) {
    this.level--;
    this.delimiters = this._prev_delimiters.pop();
  }
  token.level = this.level;
  if (nesting > 0) {
    this.level++;
    this._prev_delimiters.push(this.delimiters);
    this.delimiters = [];
    token_meta = { delimiters: this.delimiters };
  }
  this.pendingLevel = this.level;
  this.tokens.push(token);
  this.tokens_meta.push(token_meta);
  return token;
};
StateInline.prototype.scanDelims = function(start, canSplitWord) {
  const max = this.posMax;
  const marker = this.src.charCodeAt(start);
  let lastChar;
  if (start === 0) {
    lastChar = 32;
  } else if (start === 1) {
    lastChar = this.src.charCodeAt(0);
    if ((lastChar & 63488) === 55296) {
      lastChar = 65533;
    }
  } else {
    lastChar = this.src.charCodeAt(start - 1);
    if ((lastChar & 64512) === 56320) {
      const highSurr = this.src.charCodeAt(start - 2);
      lastChar = (highSurr & 64512) === 55296 ? 65536 + (highSurr - 55296 << 10) + (lastChar - 56320) : 65533;
    } else if ((lastChar & 64512) === 55296) {
      lastChar = 65533;
    }
  }
  let pos = start;
  while (pos < max && this.src.charCodeAt(pos) === marker) {
    pos++;
  }
  const count = pos - start;
  let nextChar = pos < max ? this.src.charCodeAt(pos) : 32;
  if ((nextChar & 64512) === 55296) {
    const lowSurr = this.src.charCodeAt(pos + 1);
    nextChar = (lowSurr & 64512) === 56320 ? 65536 + (nextChar - 55296 << 10) + (lowSurr - 56320) : 65533;
  } else if ((nextChar & 64512) === 56320) {
    nextChar = 65533;
  }
  const isLastPunctChar = isMdAsciiPunct(lastChar) || isPunctCharCode(lastChar);
  const isNextPunctChar = isMdAsciiPunct(nextChar) || isPunctCharCode(nextChar);
  const isLastWhiteSpace = isWhiteSpace(lastChar);
  const isNextWhiteSpace = isWhiteSpace(nextChar);
  const left_flanking = !isNextWhiteSpace && (!isNextPunctChar || isLastWhiteSpace || isLastPunctChar);
  const right_flanking = !isLastWhiteSpace && (!isLastPunctChar || isNextWhiteSpace || isNextPunctChar);
  const can_open = left_flanking && (canSplitWord || !right_flanking || isLastPunctChar);
  const can_close = right_flanking && (canSplitWord || !left_flanking || isNextPunctChar);
  return { can_open, can_close, length: count };
};
StateInline.prototype.Token = token_default;
var state_inline_default = StateInline;

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/text.mjs
function isTerminatorChar(ch) {
  switch (ch) {
    case 10:
    case 33:
    case 35:
    case 36:
    case 37:
    case 38:
    case 42:
    case 43:
    case 45:
    case 58:
    case 60:
    case 61:
    case 62:
    case 64:
    case 91:
    case 92:
    case 93:
    case 94:
    case 95:
    case 96:
    case 123:
    case 125:
    case 126:
      return true;
    default:
      return false;
  }
}
function text(state, silent) {
  let pos = state.pos;
  while (pos < state.posMax && !isTerminatorChar(state.src.charCodeAt(pos))) {
    pos++;
  }
  if (pos === state.pos) {
    return false;
  }
  if (!silent) {
    state.pending += state.src.slice(state.pos, pos);
  }
  state.pos = pos;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/linkify.mjs
function isAsciiAlpha(code2) {
  return code2 >= 65 && code2 <= 90 || code2 >= 97 && code2 <= 122;
}
function isSchemeChar(code2) {
  return code2 >= 65 && code2 <= 90 || code2 >= 97 && code2 <= 122 || code2 >= 48 && code2 <= 57 || code2 === 43 || code2 === 45 || code2 === 46;
}
function linkify2(state, silent) {
  if (!state.md.options.linkify)
    return false;
  if (state.linkLevel > 0)
    return false;
  const pos = state.pos;
  const max = state.posMax;
  if (pos + 3 > max)
    return false;
  if (state.src.charCodeAt(pos) !== 58)
    return false;
  if (state.src.charCodeAt(pos + 1) !== 47)
    return false;
  if (state.src.charCodeAt(pos + 2) !== 47)
    return false;
  const protoMin = pos - Math.min(10, state.pending.length, pos);
  let protoStart = pos;
  while (protoStart > protoMin && isSchemeChar(state.src.charCodeAt(protoStart - 1))) {
    protoStart--;
  }
  if (protoStart === pos || !isAsciiAlpha(state.src.charCodeAt(protoStart)))
    return false;
  const protoLength = pos - protoStart;
  const link2 = state.md.linkify.matchAtStart(state.src.slice(protoStart));
  if (!link2)
    return false;
  let url = link2.url;
  if (url.length <= protoLength)
    return false;
  let urlEnd = url.length;
  while (urlEnd > 0 && url.charCodeAt(urlEnd - 1) === 42) {
    urlEnd--;
  }
  if (urlEnd !== url.length) {
    url = url.slice(0, urlEnd);
  }
  const fullUrl = state.md.normalizeLink(url);
  if (!state.md.validateLink(fullUrl))
    return false;
  if (!silent) {
    state.pending = state.pending.slice(0, -protoLength);
    const token_o = state.push("link_open", "a", 1);
    token_o.attrs = [["href", fullUrl]];
    token_o.markup = "linkify";
    token_o.info = "auto";
    const token_t = state.push("text", "", 0);
    token_t.content = state.md.normalizeLinkText(url);
    const token_c = state.push("link_close", "a", -1);
    token_c.markup = "linkify";
    token_c.info = "auto";
  }
  state.pos += url.length - protoLength;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/newline.mjs
function newline(state, silent) {
  let pos = state.pos;
  if (state.src.charCodeAt(pos) !== 10) {
    return false;
  }
  const pmax = state.pending.length - 1;
  const max = state.posMax;
  if (!silent) {
    if (pmax >= 0 && state.pending.charCodeAt(pmax) === 32) {
      if (pmax >= 1 && state.pending.charCodeAt(pmax - 1) === 32) {
        let ws = pmax - 1;
        while (ws >= 1 && state.pending.charCodeAt(ws - 1) === 32)
          ws--;
        state.pending = state.pending.slice(0, ws);
        state.push("hardbreak", "br", 0);
      } else {
        state.pending = state.pending.slice(0, -1);
        state.push("softbreak", "br", 0);
      }
    } else {
      state.push("softbreak", "br", 0);
    }
  }
  pos++;
  while (pos < max && isSpace(state.src.charCodeAt(pos))) {
    pos++;
  }
  state.pos = pos;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/escape.mjs
var ESCAPED = [];
for (let i = 0; i < 256; i++) {
  ESCAPED.push(0);
}
"\\!\"#$%&'()*+,./:;<=>?@[]^_`{|}~-".split("").forEach(function(ch) {
  ESCAPED[ch.charCodeAt(0)] = 1;
});
function escape2(state, silent) {
  let pos = state.pos;
  const max = state.posMax;
  if (state.src.charCodeAt(pos) !== 92)
    return false;
  pos++;
  if (pos >= max)
    return false;
  let ch1 = state.src.charCodeAt(pos);
  if (ch1 === 10) {
    if (!silent) {
      state.push("hardbreak", "br", 0);
    }
    pos++;
    while (pos < max) {
      ch1 = state.src.charCodeAt(pos);
      if (!isSpace(ch1))
        break;
      pos++;
    }
    state.pos = pos;
    return true;
  }
  if (ch1 === 32) {
    if (!silent) {
      const token = state.push("text_special", "", 0);
      token.content = "\\";
      token.markup = "\\";
      token.info = "escape";
    }
    state.pos = pos;
    return true;
  }
  let escapedStr = state.src[pos];
  if (ch1 >= 55296 && ch1 <= 56319 && pos + 1 < max) {
    const ch2 = state.src.charCodeAt(pos + 1);
    if (ch2 >= 56320 && ch2 <= 57343) {
      escapedStr += state.src[pos + 1];
      pos++;
    }
  }
  const origStr = "\\" + escapedStr;
  if (!silent) {
    const token = state.push("text_special", "", 0);
    if (ch1 < 256 && ESCAPED[ch1] !== 0) {
      token.content = escapedStr;
    } else {
      token.content = origStr;
    }
    token.markup = origStr;
    token.info = "escape";
  }
  state.pos = pos + 1;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/backticks.mjs
function backtick(state, silent) {
  let pos = state.pos;
  const ch = state.src.charCodeAt(pos);
  if (ch !== 96) {
    return false;
  }
  const start = pos;
  pos++;
  const max = state.posMax;
  while (pos < max && state.src.charCodeAt(pos) === 96) {
    pos++;
  }
  const marker = state.src.slice(start, pos);
  const openerLength = marker.length;
  if (state.backticksScanned && (state.backticks[openerLength] || 0) <= start) {
    if (!silent)
      state.pending += marker;
    state.pos += openerLength;
    return true;
  }
  let matchEnd = pos;
  let matchStart;
  while ((matchStart = state.src.indexOf("`", matchEnd)) !== -1) {
    matchEnd = matchStart + 1;
    while (matchEnd < max && state.src.charCodeAt(matchEnd) === 96) {
      matchEnd++;
    }
    const closerLength = matchEnd - matchStart;
    if (closerLength === openerLength) {
      if (!silent) {
        const token = state.push("code_inline", "code", 0);
        token.markup = marker;
        token.content = state.src.slice(pos, matchStart).replace(/\n/g, " ").replace(/^ (.+) $/, "$1");
      }
      state.pos = matchEnd;
      return true;
    }
    state.backticks[closerLength] = matchStart;
  }
  state.backticksScanned = true;
  if (!silent)
    state.pending += marker;
  state.pos += openerLength;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/strikethrough.mjs
function strikethrough_tokenize(state, silent) {
  const start = state.pos;
  const marker = state.src.charCodeAt(start);
  if (silent) {
    return false;
  }
  if (marker !== 126) {
    return false;
  }
  const scanned = state.scanDelims(state.pos, true);
  let len = scanned.length;
  const ch = String.fromCharCode(marker);
  if (len < 2) {
    return false;
  }
  let token;
  if (len % 2) {
    token = state.push("text", "", 0);
    token.content = ch;
    len--;
  }
  for (let i = 0; i < len; i += 2) {
    token = state.push("text", "", 0);
    token.content = ch + ch;
    state.delimiters.push({
      marker,
      length: 0,
      // disable "rule of 3" length checks meant for emphasis
      token: state.tokens.length - 1,
      end: -1,
      open: scanned.can_open,
      close: scanned.can_close
    });
  }
  state.pos += scanned.length;
  return true;
}
function postProcess(state, delimiters) {
  let token;
  const loneMarkers = [];
  const max = delimiters.length;
  for (let i = 0; i < max; i++) {
    const startDelim = delimiters[i];
    if (startDelim.marker !== 126) {
      continue;
    }
    if (startDelim.end === -1) {
      continue;
    }
    const endDelim = delimiters[startDelim.end];
    token = state.tokens[startDelim.token];
    token.type = "s_open";
    token.tag = "s";
    token.nesting = 1;
    token.markup = "~~";
    token.content = "";
    token = state.tokens[endDelim.token];
    token.type = "s_close";
    token.tag = "s";
    token.nesting = -1;
    token.markup = "~~";
    token.content = "";
    if (state.tokens[endDelim.token - 1].type === "text" && state.tokens[endDelim.token - 1].content === "~") {
      loneMarkers.push(endDelim.token - 1);
    }
  }
  while (loneMarkers.length) {
    const i = loneMarkers.pop();
    let j = i + 1;
    while (j < state.tokens.length && state.tokens[j].type === "s_close") {
      j++;
    }
    j--;
    if (i !== j) {
      token = state.tokens[j];
      state.tokens[j] = state.tokens[i];
      state.tokens[i] = token;
    }
  }
}
function strikethrough_postProcess(state) {
  const tokens_meta = state.tokens_meta;
  const max = state.tokens_meta.length;
  postProcess(state, state.delimiters);
  for (let curr = 0; curr < max; curr++) {
    if (tokens_meta[curr] && tokens_meta[curr].delimiters) {
      postProcess(state, tokens_meta[curr].delimiters);
    }
  }
}
var strikethrough_default = {
  tokenize: strikethrough_tokenize,
  postProcess: strikethrough_postProcess
};

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/emphasis.mjs
function emphasis_tokenize(state, silent) {
  const start = state.pos;
  const marker = state.src.charCodeAt(start);
  if (silent) {
    return false;
  }
  if (marker !== 95 && marker !== 42) {
    return false;
  }
  const scanned = state.scanDelims(state.pos, marker === 42);
  for (let i = 0; i < scanned.length; i++) {
    const token = state.push("text", "", 0);
    token.content = String.fromCharCode(marker);
    state.delimiters.push({
      // Char code of the starting marker (number).
      //
      marker,
      // Total length of these series of delimiters.
      //
      length: scanned.length,
      // A position of the token this delimiter corresponds to.
      //
      token: state.tokens.length - 1,
      // If this delimiter is matched as a valid opener, `end` will be
      // equal to its position, otherwise it's `-1`.
      //
      end: -1,
      // Boolean flags that determine if this delimiter could open or close
      // an emphasis.
      //
      open: scanned.can_open,
      close: scanned.can_close
    });
  }
  state.pos += scanned.length;
  return true;
}
function postProcess2(state, delimiters) {
  const max = delimiters.length;
  for (let i = max - 1; i >= 0; i--) {
    const startDelim = delimiters[i];
    if (startDelim.marker !== 95 && startDelim.marker !== 42) {
      continue;
    }
    if (startDelim.end === -1) {
      continue;
    }
    const endDelim = delimiters[startDelim.end];
    const isStrong = i > 0 && delimiters[i - 1].end === startDelim.end + 1 && // check that first two markers match and adjacent
    delimiters[i - 1].marker === startDelim.marker && delimiters[i - 1].token === startDelim.token - 1 && // check that last two markers are adjacent (we can safely assume they match)
    delimiters[startDelim.end + 1].token === endDelim.token + 1;
    const ch = String.fromCharCode(startDelim.marker);
    const token_o = state.tokens[startDelim.token];
    token_o.type = isStrong ? "strong_open" : "em_open";
    token_o.tag = isStrong ? "strong" : "em";
    token_o.nesting = 1;
    token_o.markup = isStrong ? ch + ch : ch;
    token_o.content = "";
    const token_c = state.tokens[endDelim.token];
    token_c.type = isStrong ? "strong_close" : "em_close";
    token_c.tag = isStrong ? "strong" : "em";
    token_c.nesting = -1;
    token_c.markup = isStrong ? ch + ch : ch;
    token_c.content = "";
    if (isStrong) {
      state.tokens[delimiters[i - 1].token].content = "";
      state.tokens[delimiters[startDelim.end + 1].token].content = "";
      i--;
    }
  }
}
function emphasis_post_process(state) {
  const tokens_meta = state.tokens_meta;
  const max = state.tokens_meta.length;
  postProcess2(state, state.delimiters);
  for (let curr = 0; curr < max; curr++) {
    if (tokens_meta[curr] && tokens_meta[curr].delimiters) {
      postProcess2(state, tokens_meta[curr].delimiters);
    }
  }
}
var emphasis_default = {
  tokenize: emphasis_tokenize,
  postProcess: emphasis_post_process
};

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/link.mjs
function link(state, silent) {
  let code2, label, res, ref;
  let href = "";
  let title = "";
  let start = state.pos;
  let parseReference = true;
  if (state.src.charCodeAt(state.pos) !== 91) {
    return false;
  }
  const oldPos = state.pos;
  const max = state.posMax;
  const labelStart = state.pos + 1;
  const labelEnd = state.md.helpers.parseLinkLabel(state, state.pos, true);
  if (labelEnd < 0) {
    return false;
  }
  let pos = labelEnd + 1;
  if (pos < max && state.src.charCodeAt(pos) === 40) {
    parseReference = false;
    pos++;
    for (; pos < max; pos++) {
      code2 = state.src.charCodeAt(pos);
      if (!isSpace(code2) && code2 !== 10) {
        break;
      }
    }
    if (pos >= max) {
      return false;
    }
    start = pos;
    res = state.md.helpers.parseLinkDestination(state.src, pos, state.posMax);
    if (res.ok) {
      href = state.md.normalizeLink(res.str);
      if (state.md.validateLink(href)) {
        pos = res.pos;
      } else {
        href = "";
      }
      start = pos;
      for (; pos < max; pos++) {
        code2 = state.src.charCodeAt(pos);
        if (!isSpace(code2) && code2 !== 10) {
          break;
        }
      }
      res = state.md.helpers.parseLinkTitle(state.src, pos, state.posMax);
      if (pos < max && start !== pos && res.ok) {
        title = res.str;
        pos = res.pos;
        for (; pos < max; pos++) {
          code2 = state.src.charCodeAt(pos);
          if (!isSpace(code2) && code2 !== 10) {
            break;
          }
        }
      }
    }
    if (pos >= max || state.src.charCodeAt(pos) !== 41) {
      parseReference = true;
    }
    pos++;
  }
  if (parseReference) {
    if (typeof state.env.references === "undefined") {
      return false;
    }
    if (pos < max && state.src.charCodeAt(pos) === 91) {
      start = pos + 1;
      pos = state.md.helpers.parseLinkLabel(state, pos);
      if (pos >= 0) {
        label = state.src.slice(start, pos++);
      } else {
        pos = labelEnd + 1;
      }
    } else {
      pos = labelEnd + 1;
    }
    if (!label) {
      label = state.src.slice(labelStart, labelEnd);
    }
    ref = state.env.references[normalizeReference(label)];
    if (!ref) {
      state.pos = oldPos;
      return false;
    }
    href = ref.href;
    title = ref.title;
  }
  if (!silent) {
    state.pos = labelStart;
    state.posMax = labelEnd;
    const token_o = state.push("link_open", "a", 1);
    const attrs = [["href", href]];
    token_o.attrs = attrs;
    if (title) {
      attrs.push(["title", title]);
    }
    state.linkLevel++;
    state.md.inline.tokenize(state);
    state.linkLevel--;
    state.push("link_close", "a", -1);
  }
  state.pos = pos;
  state.posMax = max;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/image.mjs
function image(state, silent) {
  let code2, content, label, pos, ref, res, title, start;
  let href = "";
  const oldPos = state.pos;
  const max = state.posMax;
  if (state.src.charCodeAt(state.pos) !== 33) {
    return false;
  }
  if (state.src.charCodeAt(state.pos + 1) !== 91) {
    return false;
  }
  const labelStart = state.pos + 2;
  const labelEnd = state.md.helpers.parseLinkLabel(state, state.pos + 1, false);
  if (labelEnd < 0) {
    return false;
  }
  pos = labelEnd + 1;
  if (pos < max && state.src.charCodeAt(pos) === 40) {
    pos++;
    for (; pos < max; pos++) {
      code2 = state.src.charCodeAt(pos);
      if (!isSpace(code2) && code2 !== 10) {
        break;
      }
    }
    if (pos >= max) {
      return false;
    }
    start = pos;
    res = state.md.helpers.parseLinkDestination(state.src, pos, state.posMax);
    if (res.ok) {
      href = state.md.normalizeLink(res.str);
      if (state.md.validateLink(href)) {
        pos = res.pos;
      } else {
        href = "";
      }
    }
    start = pos;
    for (; pos < max; pos++) {
      code2 = state.src.charCodeAt(pos);
      if (!isSpace(code2) && code2 !== 10) {
        break;
      }
    }
    res = state.md.helpers.parseLinkTitle(state.src, pos, state.posMax);
    if (pos < max && start !== pos && res.ok) {
      title = res.str;
      pos = res.pos;
      for (; pos < max; pos++) {
        code2 = state.src.charCodeAt(pos);
        if (!isSpace(code2) && code2 !== 10) {
          break;
        }
      }
    } else {
      title = "";
    }
    if (pos >= max || state.src.charCodeAt(pos) !== 41) {
      state.pos = oldPos;
      return false;
    }
    pos++;
  } else {
    if (typeof state.env.references === "undefined") {
      return false;
    }
    if (pos < max && state.src.charCodeAt(pos) === 91) {
      start = pos + 1;
      pos = state.md.helpers.parseLinkLabel(state, pos);
      if (pos >= 0) {
        label = state.src.slice(start, pos++);
      } else {
        pos = labelEnd + 1;
      }
    } else {
      pos = labelEnd + 1;
    }
    if (!label) {
      label = state.src.slice(labelStart, labelEnd);
    }
    ref = state.env.references[normalizeReference(label)];
    if (!ref) {
      state.pos = oldPos;
      return false;
    }
    href = ref.href;
    title = ref.title;
  }
  if (!silent) {
    content = state.src.slice(labelStart, labelEnd);
    const tokens = [];
    state.md.inline.parse(
      content,
      state.md,
      state.env,
      tokens
    );
    const token = state.push("image", "img", 0);
    const attrs = [["src", href], ["alt", ""]];
    token.attrs = attrs;
    token.children = tokens;
    token.content = content;
    if (title) {
      attrs.push(["title", title]);
    }
  }
  state.pos = pos;
  state.posMax = max;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/autolink.mjs
var EMAIL_RE = /^([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)$/;
var AUTOLINK_RE = /^([a-zA-Z][a-zA-Z0-9+.-]{1,31}):([^<>\x00-\x20]*)$/;
function autolink(state, silent) {
  let pos = state.pos;
  if (state.src.charCodeAt(pos) !== 60) {
    return false;
  }
  const start = state.pos;
  const max = state.posMax;
  for (; ; ) {
    if (++pos >= max)
      return false;
    const ch = state.src.charCodeAt(pos);
    if (ch === 60)
      return false;
    if (ch === 62)
      break;
  }
  const url = state.src.slice(start + 1, pos);
  if (AUTOLINK_RE.test(url)) {
    const fullUrl = state.md.normalizeLink(url);
    if (!state.md.validateLink(fullUrl)) {
      return false;
    }
    if (!silent) {
      const token_o = state.push("link_open", "a", 1);
      token_o.attrs = [["href", fullUrl]];
      token_o.markup = "autolink";
      token_o.info = "auto";
      const token_t = state.push("text", "", 0);
      token_t.content = state.md.normalizeLinkText(url);
      const token_c = state.push("link_close", "a", -1);
      token_c.markup = "autolink";
      token_c.info = "auto";
    }
    state.pos += url.length + 2;
    return true;
  }
  if (EMAIL_RE.test(url)) {
    const fullUrl = state.md.normalizeLink("mailto:" + url);
    if (!state.md.validateLink(fullUrl)) {
      return false;
    }
    if (!silent) {
      const token_o = state.push("link_open", "a", 1);
      token_o.attrs = [["href", fullUrl]];
      token_o.markup = "autolink";
      token_o.info = "auto";
      const token_t = state.push("text", "", 0);
      token_t.content = state.md.normalizeLinkText(url);
      const token_c = state.push("link_close", "a", -1);
      token_c.markup = "autolink";
      token_c.info = "auto";
    }
    state.pos += url.length + 2;
    return true;
  }
  return false;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/html_inline.mjs
function isLinkOpen2(str) {
  return /^<a[>\s]/i.test(str);
}
function isLinkClose2(str) {
  return /^<\/a\s*>/i.test(str);
}
function isLetter(ch) {
  const lc = ch | 32;
  return lc >= 97 && lc <= 122;
}
function scanSpecial(state, pos) {
  const src = state.src;
  let start;
  let terminator;
  if (src.startsWith("<!--", pos)) {
    if (src.startsWith(">", pos + 4)) {
      return pos + 5;
    }
    if (src.startsWith("->", pos + 4)) {
      return pos + 6;
    }
    start = pos + 4;
    terminator = "-->";
  } else if (src.startsWith("<![CDATA[", pos)) {
    start = pos + 9;
    terminator = "]]>";
  } else if (src.charCodeAt(pos + 1) === 63) {
    start = pos + 2;
    terminator = "?>";
  } else if (isLetter(src.charCodeAt(pos + 2))) {
    start = pos + 3;
    terminator = ">";
  } else {
    return -1;
  }
  if (state.skipHtmlSpecial) {
    return -1;
  }
  const end = src.indexOf(terminator, start);
  if (end < 0) {
    state.skipHtmlSpecial = true;
    return -1;
  }
  return end + terminator.length;
}
function html_inline(state, silent) {
  if (!state.md.options.html) {
    return false;
  }
  const max = state.posMax;
  const pos = state.pos;
  if (state.src.charCodeAt(pos) !== 60 || pos + 2 >= max) {
    return false;
  }
  let end;
  const ch = state.src.charCodeAt(pos + 1);
  if (ch === 33 || ch === 63) {
    end = scanSpecial(state, pos);
  } else if (ch === 47 || isLetter(ch)) {
    const match2 = state.src.slice(pos).match(HTML_OPEN_CLOSE_TAG_RE);
    end = match2 ? pos + match2[0].length : -1;
  } else {
    return false;
  }
  if (end < 0) {
    return false;
  }
  if (!silent) {
    const token = state.push("html_inline", "", 0);
    token.content = state.src.slice(pos, end);
    if (isLinkOpen2(token.content))
      state.linkLevel++;
    if (isLinkClose2(token.content))
      state.linkLevel--;
  }
  state.pos = end;
  return true;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/entity.mjs
var DIGITAL_RE = /^&#((?:x[a-f0-9]{1,6}|[0-9]{1,7}));/i;
var NAMED_RE = /^&([a-z][a-z0-9]{1,31});/i;
function entity(state, silent) {
  const pos = state.pos;
  const max = state.posMax;
  if (state.src.charCodeAt(pos) !== 38)
    return false;
  if (pos + 1 >= max)
    return false;
  const ch = state.src.charCodeAt(pos + 1);
  if (ch === 35) {
    const match2 = state.src.slice(pos).match(DIGITAL_RE);
    if (match2) {
      if (!silent) {
        const code2 = match2[1][0].toLowerCase() === "x" ? parseInt(match2[1].slice(1), 16) : parseInt(match2[1], 10);
        const token = state.push("text_special", "", 0);
        token.content = isValidEntityCode(code2) ? fromCodePoint2(code2) : fromCodePoint2(65533);
        token.markup = match2[0];
        token.info = "entity";
      }
      state.pos += match2[0].length;
      return true;
    }
  } else {
    const match2 = state.src.slice(pos).match(NAMED_RE);
    if (match2) {
      const decoded = decodeHTMLStrict(match2[0]);
      if (decoded !== match2[0]) {
        if (!silent) {
          const token = state.push("text_special", "", 0);
          token.content = decoded;
          token.markup = match2[0];
          token.info = "entity";
        }
        state.pos += match2[0].length;
        return true;
      }
    }
  }
  return false;
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/balance_pairs.mjs
function processDelimiters(delimiters) {
  const openersBottom = {};
  const max = delimiters.length;
  if (!max)
    return;
  let headerIdx = 0;
  let lastTokenIdx = -2;
  const jumps = [];
  for (let closerIdx = 0; closerIdx < max; closerIdx++) {
    const closer = delimiters[closerIdx];
    jumps.push(0);
    if (delimiters[headerIdx].marker !== closer.marker || lastTokenIdx !== closer.token - 1) {
      headerIdx = closerIdx;
    }
    lastTokenIdx = closer.token;
    closer.length = closer.length || 0;
    if (!closer.close)
      continue;
    if (!openersBottom.hasOwnProperty(closer.marker)) {
      openersBottom[closer.marker] = [-1, -1, -1, -1, -1, -1];
    }
    const minOpenerIdx = openersBottom[closer.marker][(closer.open ? 3 : 0) + closer.length % 3];
    let openerIdx = headerIdx - jumps[headerIdx] - 1;
    let newMinOpenerIdx = openerIdx;
    for (; openerIdx > minOpenerIdx; openerIdx -= jumps[openerIdx] + 1) {
      const opener = delimiters[openerIdx];
      if (opener.marker !== closer.marker)
        continue;
      if (opener.open && opener.end < 0) {
        let isOddMatch = false;
        if (opener.close || closer.open) {
          if ((opener.length + closer.length) % 3 === 0) {
            if (opener.length % 3 !== 0 || closer.length % 3 !== 0) {
              isOddMatch = true;
            }
          }
        }
        if (!isOddMatch) {
          const lastJump = openerIdx > 0 && !delimiters[openerIdx - 1].open ? jumps[openerIdx - 1] + 1 : 0;
          jumps[closerIdx] = closerIdx - openerIdx + lastJump;
          jumps[openerIdx] = lastJump;
          closer.open = false;
          opener.end = closerIdx;
          opener.close = false;
          newMinOpenerIdx = -1;
          lastTokenIdx = -2;
          break;
        }
      }
    }
    if (newMinOpenerIdx !== -1) {
      openersBottom[closer.marker][(closer.open ? 3 : 0) + (closer.length || 0) % 3] = newMinOpenerIdx;
    }
  }
}
function link_pairs(state) {
  const tokens_meta = state.tokens_meta;
  const max = state.tokens_meta.length;
  processDelimiters(state.delimiters);
  for (let curr = 0; curr < max; curr++) {
    if (tokens_meta[curr] && tokens_meta[curr].delimiters) {
      processDelimiters(tokens_meta[curr].delimiters);
    }
  }
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/rules_inline/fragments_join.mjs
function fragments_join(state) {
  let curr, last;
  let level = 0;
  const tokens = state.tokens;
  const max = state.tokens.length;
  for (curr = last = 0; curr < max; curr++) {
    if (tokens[curr].nesting < 0)
      level--;
    tokens[curr].level = level;
    if (tokens[curr].nesting > 0)
      level++;
    if (tokens[curr].type === "text" && curr + 1 < max && tokens[curr + 1].type === "text") {
      tokens[curr + 1].content = tokens[curr].content + tokens[curr + 1].content;
    } else {
      if (curr !== last) {
        tokens[last] = tokens[curr];
      }
      last++;
    }
  }
  if (curr !== last) {
    tokens.length = last;
  }
}

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/parser_inline.mjs
var _rules3 = [
  ["text", text],
  ["linkify", linkify2],
  ["newline", newline],
  ["escape", escape2],
  ["backticks", backtick],
  ["strikethrough", strikethrough_default.tokenize],
  ["emphasis", emphasis_default.tokenize],
  ["link", link],
  ["image", image],
  ["autolink", autolink],
  ["html_inline", html_inline],
  ["entity", entity]
];
var _rules22 = [
  ["balance_pairs", link_pairs],
  ["strikethrough", strikethrough_default.postProcess],
  ["emphasis", emphasis_default.postProcess],
  // rules for pairs separate '**' into its own text tokens, which may be left unused,
  // rule below merges unused segments back with the rest of the text
  ["fragments_join", fragments_join]
];
function ParserInline() {
  this.ruler = new ruler_default();
  for (let i = 0; i < _rules3.length; i++) {
    this.ruler.push(_rules3[i][0], _rules3[i][1]);
  }
  this.ruler2 = new ruler_default();
  for (let i = 0; i < _rules22.length; i++) {
    this.ruler2.push(_rules22[i][0], _rules22[i][1]);
  }
}
ParserInline.prototype.skipToken = function(state) {
  const pos = state.pos;
  const rules = this.ruler.getRules("");
  const len = rules.length;
  const maxNesting = state.md.options.maxNesting;
  const cache = state.cache;
  if (typeof cache[pos] !== "undefined") {
    state.pos = cache[pos];
    return;
  }
  let ok = false;
  if (state.level < maxNesting) {
    for (let i = 0; i < len; i++) {
      state.level++;
      ok = rules[i](state, true);
      state.level--;
      if (ok) {
        if (pos >= state.pos) {
          throw new Error("inline rule didn't increment state.pos");
        }
        break;
      }
    }
  } else {
    state.pos = state.posMax;
  }
  if (!ok) {
    state.pos++;
  }
  cache[pos] = state.pos;
};
ParserInline.prototype.tokenize = function(state) {
  const rules = this.ruler.getRules("");
  const len = rules.length;
  const end = state.posMax;
  const maxNesting = state.md.options.maxNesting;
  while (state.pos < end) {
    const prevPos = state.pos;
    let ok = false;
    if (state.level < maxNesting) {
      for (let i = 0; i < len; i++) {
        ok = rules[i](state, false);
        if (ok) {
          if (prevPos >= state.pos) {
            throw new Error("inline rule didn't increment state.pos");
          }
          break;
        }
      }
    }
    if (ok) {
      if (state.pos >= end) {
        break;
      }
      continue;
    }
    state.pending += state.src[state.pos++];
  }
  if (state.pending) {
    state.pushPending();
  }
};
ParserInline.prototype.parse = function(str, md, env, outTokens) {
  const state = new this.State(str, md, env, outTokens);
  this.tokenize(state);
  const rules = this.ruler2.getRules("");
  const len = rules.length;
  for (let i = 0; i < len; i++) {
    rules[i](state);
  }
};
ParserInline.prototype.State = state_inline_default;
var parser_inline_default = ParserInline;

// node_modules/.pnpm/linkify-it@5.0.2/node_modules/linkify-it/lib/re.mjs
function re_default(opts) {
  const re = {};
  opts = opts || {};
  re.src_Any = regex_default.source;
  re.src_Cc = regex_default2.source;
  re.src_Z = regex_default6.source;
  re.src_P = regex_default4.source;
  re.src_ZPCc = [re.src_Z, re.src_P, re.src_Cc].join("|");
  re.src_ZCc = [re.src_Z, re.src_Cc].join("|");
  const text_separators = "[><｜]";
  re.src_pseudo_letter = `(?:(?!${text_separators}|${re.src_ZPCc})${re.src_Any})`;
  re.src_ip4 = "(?:(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)";
  re.src_auth = `(?:(?:(?!${re.src_ZCc}|[@/\\[\\]()]).){1,50}@)?`;
  re.src_port = "(?::(?:6(?:[0-4]\\d{3}|5(?:[0-4]\\d{2}|5(?:[0-2]\\d|3[0-5])))|[1-5]?\\d{1,4}))?";
  re.src_host_terminator = `(?=$|${text_separators}|${re.src_ZPCc})(?!${opts["---"] ? "-(?!--)|" : "-|"}_|:\\d|\\.-|\\.(?!$|${re.src_ZPCc}))`;
  re.src_path = `(?:[/?#](?:(?!${re.src_ZCc}|${text_separators}|[()[\\]{}.,"'?!\\-;]).|\\[(?:(?!${re.src_ZCc}|\\]).)*\\]|\\((?:(?!${re.src_ZCc}|[)]).)*\\)|\\{(?:(?!${re.src_ZCc}|[}]).)*\\}|\\"(?:(?!${re.src_ZCc}|["]).)+\\"|\\'(?:(?!${re.src_ZCc}|[']).)+\\'|\\'(?=${re.src_pseudo_letter}|[-])|\\.{2,}[a-zA-Z0-9%/&]|\\.(?!${re.src_ZCc}|[.]|$)|` + (opts["---"] ? "\\-(?!--(?:[^-]|$))(?:-*)|" : "\\-+|") + // allow `,,,` in paths
  `,(?!${re.src_ZCc}|$)|;(?!${re.src_ZCc}|$)|\\!+(?!${re.src_ZCc}|[!]|$)|\\?(?!${re.src_ZCc}|[?]|$))+|\\/)?`;
  re.src_email_name = '[\\-;:&=\\+\\$,\\.a-zA-Z0-9_][\\-;:&=\\+\\$,\\"\\.a-zA-Z0-9_]{0,63}';
  re.src_xn = "xn--[a-z0-9\\-]{1,59}";
  re.src_domain_root = // Allow letters & digits (http://test1)
  "(?:" + re.src_xn + `|${re.src_pseudo_letter}{1,63})`;
  re.src_domain = "(?:" + re.src_xn + `|(?:${re.src_pseudo_letter})|(?:${re.src_pseudo_letter}(?:-|${re.src_pseudo_letter}){0,61}${re.src_pseudo_letter}))`;
  re.src_host = `(?:(?:(?:(?:${re.src_domain})\\.)*${re.src_domain}))`;
  re.tpl_host_fuzzy = "(?:" + re.src_ip4 + `|(?:(?:(?:${re.src_domain})\\.)+(?:%TLDS%)))`;
  re.tpl_host_no_ip_fuzzy = `(?:(?:(?:${re.src_domain})\\.)+(?:%TLDS%))`;
  re.src_host_strict = re.src_host + re.src_host_terminator;
  re.tpl_host_fuzzy_strict = re.tpl_host_fuzzy + re.src_host_terminator;
  re.src_host_port_strict = re.src_host + re.src_port + re.src_host_terminator;
  re.tpl_host_port_fuzzy_strict = re.tpl_host_fuzzy + re.src_port + re.src_host_terminator;
  re.tpl_host_port_no_ip_fuzzy_strict = re.tpl_host_no_ip_fuzzy + re.src_port + re.src_host_terminator;
  re.tpl_host_fuzzy_test = `localhost|www\\.|\\.\\d{1,3}\\.|(?:\\.(?:%TLDS%)(?:${re.src_ZPCc}|>|$))`;
  re.tpl_email_fuzzy = `(^|${text_separators}|"|\\(|${re.src_ZCc})(${re.src_email_name}@${re.tpl_host_fuzzy_strict})`;
  re.tpl_link_fuzzy = // Fuzzy link can't be prepended with .:/\- and non punctuation.
  // but can start with > (markdown blockquote)
  `(^|(?![.:/\\-_@])(?:[$+<=>^\`|｜]|${re.src_ZPCc}))((?![$+<=>^\`|｜])${re.tpl_host_port_fuzzy_strict}${re.src_path})`;
  re.tpl_link_no_ip_fuzzy = // Fuzzy link can't be prepended with .:/\- and non punctuation.
  // but can start with > (markdown blockquote)
  `(^|(?![.:/\\-_@])(?:[$+<=>^\`|｜]|${re.src_ZPCc}))((?![$+<=>^\`|｜])${re.tpl_host_port_no_ip_fuzzy_strict}${re.src_path})`;
  return re;
}

// node_modules/.pnpm/linkify-it@5.0.2/node_modules/linkify-it/index.mjs
function assign2(obj) {
  const sources = Array.prototype.slice.call(arguments, 1);
  sources.forEach(function(source) {
    if (!source) {
      return;
    }
    Object.keys(source).forEach(function(key) {
      obj[key] = source[key];
    });
  });
  return obj;
}
function _class2(obj) {
  return Object.prototype.toString.call(obj);
}
function isString2(obj) {
  return _class2(obj) === "[object String]";
}
function isObject(obj) {
  return _class2(obj) === "[object Object]";
}
function isRegExp(obj) {
  return _class2(obj) === "[object RegExp]";
}
function isFunction(obj) {
  return _class2(obj) === "[object Function]";
}
function escapeRE2(str) {
  return str.replace(/[.?*+^$[\]\\(){}|-]/g, "\\$&");
}
var defaultOptions = {
  fuzzyLink: true,
  fuzzyEmail: true,
  fuzzyIP: false
};
function isOptionsObj(obj) {
  return Object.keys(obj || {}).reduce(function(acc, k) {
    return acc || defaultOptions.hasOwnProperty(k);
  }, false);
}
var defaultSchemas = {
  "http:": {
    validate: function(text2, pos, self) {
      const tail = text2.slice(pos);
      if (!self.re.http) {
        self.re.http = new RegExp(
          `^\\/\\/${self.re.src_auth}${self.re.src_host_port_strict}${self.re.src_path}`,
          "i"
        );
      }
      if (self.re.http.test(tail)) {
        return tail.match(self.re.http)[0].length;
      }
      return 0;
    }
  },
  "https:": "http:",
  "ftp:": "http:",
  "//": {
    validate: function(text2, pos, self) {
      const tail = text2.slice(pos);
      if (!self.re.no_http) {
        self.re.no_http = new RegExp(
          "^" + self.re.src_auth + // Don't allow single-level domains, because of false positives like '//test'
          // with code comments
          `(?:localhost|(?:(?:${self.re.src_domain})\\.)+${self.re.src_domain_root})` + self.re.src_port + self.re.src_host_terminator + self.re.src_path,
          "i"
        );
      }
      if (self.re.no_http.test(tail)) {
        if (pos >= 3 && text2[pos - 3] === ":") {
          return 0;
        }
        if (pos >= 3 && text2[pos - 3] === "/") {
          return 0;
        }
        return tail.match(self.re.no_http)[0].length;
      }
      return 0;
    }
  },
  "mailto:": {
    validate: function(text2, pos, self) {
      const tail = text2.slice(pos);
      if (!self.re.mailto) {
        self.re.mailto = new RegExp(
          `^${self.re.src_email_name}@${self.re.src_host_strict}`,
          "i"
        );
      }
      if (self.re.mailto.test(tail)) {
        return tail.match(self.re.mailto)[0].length;
      }
      return 0;
    }
  }
};
var tlds_2ch_src_re = "a[cdefgilmnoqrstuwxz]|b[abdefghijmnorstvwyz]|c[acdfghiklmnoruvwxyz]|d[ejkmoz]|e[cegrstu]|f[ijkmor]|g[abdefghilmnpqrstuwy]|h[kmnrtu]|i[delmnoqrst]|j[emop]|k[eghimnprwyz]|l[abcikrstuvy]|m[acdeghklmnopqrstuvwxyz]|n[acefgilopruz]|om|p[aefghklmnrstwy]|qa|r[eosuw]|s[abcdeghijklmnortuvxyz]|t[cdfghjklmnortvwz]|u[agksyz]|v[aceginu]|w[fs]|y[et]|z[amw]";
var tlds_default = "biz|com|edu|gov|net|org|pro|web|xxx|aero|asia|coop|info|museum|name|shop|рф".split("|");
function createValidator(re) {
  return function(text2, pos) {
    const tail = text2.slice(pos);
    if (re.test(tail)) {
      return tail.match(re)[0].length;
    }
    return 0;
  };
}
function createNormalizer() {
  return function(match2, self) {
    self.normalize(match2);
  };
}
function compile(self) {
  const re = self.re = re_default(self.__opts__);
  const tlds2 = self.__tlds__.slice();
  self.onCompile();
  if (!self.__tlds_replaced__) {
    tlds2.push(tlds_2ch_src_re);
  }
  tlds2.push(re.src_xn);
  re.src_tlds = tlds2.join("|");
  function untpl(tpl) {
    return tpl.replace("%TLDS%", re.src_tlds);
  }
  re.email_fuzzy = RegExp(untpl(re.tpl_email_fuzzy), "i");
  re.email_fuzzy_global = RegExp(untpl(re.tpl_email_fuzzy), "ig");
  re.link_fuzzy = RegExp(untpl(re.tpl_link_fuzzy), "i");
  re.link_fuzzy_global = RegExp(untpl(re.tpl_link_fuzzy), "ig");
  re.link_no_ip_fuzzy = RegExp(untpl(re.tpl_link_no_ip_fuzzy), "i");
  re.link_no_ip_fuzzy_global = RegExp(untpl(re.tpl_link_no_ip_fuzzy), "ig");
  re.host_fuzzy_test = RegExp(untpl(re.tpl_host_fuzzy_test), "i");
  const aliases = [];
  self.__compiled__ = {};
  function schemaError(name, val) {
    throw new Error(`(LinkifyIt) Invalid schema "${name}": ${val}`);
  }
  Object.keys(self.__schemas__).forEach(function(name) {
    const val = self.__schemas__[name];
    if (val === null) {
      return;
    }
    const compiled = { validate: null, link: null };
    self.__compiled__[name] = compiled;
    if (isObject(val)) {
      if (isRegExp(val.validate)) {
        compiled.validate = createValidator(val.validate);
      } else if (isFunction(val.validate)) {
        compiled.validate = val.validate;
      } else {
        schemaError(name, val);
      }
      if (isFunction(val.normalize)) {
        compiled.normalize = val.normalize;
      } else if (!val.normalize) {
        compiled.normalize = createNormalizer();
      } else {
        schemaError(name, val);
      }
      return;
    }
    if (isString2(val)) {
      aliases.push(name);
      return;
    }
    schemaError(name, val);
  });
  aliases.forEach(function(alias) {
    if (!self.__compiled__[self.__schemas__[alias]]) {
      return;
    }
    self.__compiled__[alias].validate = self.__compiled__[self.__schemas__[alias]].validate;
    self.__compiled__[alias].normalize = self.__compiled__[self.__schemas__[alias]].normalize;
  });
  self.__compiled__[""] = { validate: null, normalize: createNormalizer() };
  const slist = Object.keys(self.__compiled__).filter(function(name) {
    return name.length > 0 && self.__compiled__[name];
  }).map(escapeRE2).join("|");
  self.re.schema_test = RegExp(`(^|(?!_)(?:[><｜]|${re.src_ZPCc}))(${slist})`, "i");
  self.re.schema_search = RegExp(`(^|(?!_)(?:[><｜]|${re.src_ZPCc}))(${slist})`, "ig");
  self.re.schema_at_start = RegExp(`^${self.re.schema_search.source}`, "i");
  self.re.pretest = RegExp(
    `(${self.re.schema_test.source})|(${self.re.host_fuzzy_test.source})|@`,
    "i"
  );
}
function Match(text2, schema, index, lastIndex) {
  const raw = text2.slice(index, lastIndex);
  this.schema = schema.toLowerCase();
  this.index = index;
  this.lastIndex = lastIndex;
  this.raw = raw;
  this.text = raw;
  this.url = raw;
}
function LinkifyIt(schemas, options) {
  if (!(this instanceof LinkifyIt)) {
    return new LinkifyIt(schemas, options);
  }
  if (!options) {
    if (isOptionsObj(schemas)) {
      options = schemas;
      schemas = {};
    }
  }
  this.__opts__ = assign2({}, defaultOptions, options);
  this.__schemas__ = assign2({}, defaultSchemas, schemas);
  this.__compiled__ = {};
  this.__tlds__ = tlds_default;
  this.__tlds_replaced__ = false;
  this.re = {};
  compile(this);
}
LinkifyIt.prototype.add = function add(schema, definition) {
  this.__schemas__[schema] = definition;
  compile(this);
  return this;
};
LinkifyIt.prototype.set = function set(options) {
  this.__opts__ = assign2(this.__opts__, options);
  return this;
};
LinkifyIt.prototype.test = function test(text2) {
  if (!text2.length) {
    return false;
  }
  let m, re;
  if (this.re.schema_test.test(text2)) {
    re = this.re.schema_search;
    re.lastIndex = 0;
    while ((m = re.exec(text2)) !== null) {
      if (this.testSchemaAt(text2, m[2], re.lastIndex)) {
        return true;
      }
    }
  }
  if (this.__opts__.fuzzyLink && this.__compiled__["http:"]) {
    if (text2.search(this.re.host_fuzzy_test) >= 0) {
      if (text2.match(this.__opts__.fuzzyIP ? this.re.link_fuzzy : this.re.link_no_ip_fuzzy) !== null) {
        return true;
      }
    }
  }
  if (this.__opts__.fuzzyEmail && this.__compiled__["mailto:"]) {
    if (text2.indexOf("@") >= 0) {
      if (text2.match(this.re.email_fuzzy) !== null) {
        return true;
      }
    }
  }
  return false;
};
LinkifyIt.prototype.pretest = function pretest(text2) {
  return this.re.pretest.test(text2);
};
LinkifyIt.prototype.testSchemaAt = function testSchemaAt(text2, schema, pos) {
  if (!this.__compiled__[schema.toLowerCase()]) {
    return 0;
  }
  return this.__compiled__[schema.toLowerCase()].validate(text2, pos, this);
};
LinkifyIt.prototype.match = function match(text2) {
  const result = [];
  const type_schemed = [];
  const type_fuzzy_link = [];
  const type_fuzzy_email = [];
  let m, len, re;
  function choose(a, b) {
    if (!a) {
      return b;
    }
    if (!b) {
      return a;
    }
    if (a.index !== b.index) {
      return a.index < b.index ? a : b;
    }
    return a.lastIndex >= b.lastIndex ? a : b;
  }
  if (!text2.length) {
    return null;
  }
  if (this.re.schema_test.test(text2)) {
    re = this.re.schema_search;
    re.lastIndex = 0;
    while ((m = re.exec(text2)) !== null) {
      len = this.testSchemaAt(text2, m[2], re.lastIndex);
      if (len) {
        type_schemed.push({
          schema: m[2],
          index: m.index + m[1].length,
          lastIndex: m.index + m[0].length + len
        });
      }
    }
  }
  if (this.__opts__.fuzzyLink && this.__compiled__["http:"]) {
    re = this.__opts__.fuzzyIP ? this.re.link_fuzzy_global : this.re.link_no_ip_fuzzy_global;
    re.lastIndex = 0;
    while ((m = re.exec(text2)) !== null) {
      type_fuzzy_link.push({
        schema: "",
        index: m.index + m[1].length,
        lastIndex: m.index + m[0].length
      });
    }
  }
  if (this.__opts__.fuzzyEmail && this.__compiled__["mailto:"]) {
    re = this.re.email_fuzzy_global;
    re.lastIndex = 0;
    while ((m = re.exec(text2)) !== null) {
      type_fuzzy_email.push({
        schema: "mailto:",
        index: m.index + m[1].length,
        lastIndex: m.index + m[0].length
      });
    }
  }
  const indexes = [0, 0, 0];
  let lastIndex = 0;
  for (; ; ) {
    const candidates = [
      type_schemed[indexes[0]],
      type_fuzzy_email[indexes[1]],
      type_fuzzy_link[indexes[2]]
    ];
    const candidate = choose(choose(candidates[0], candidates[1]), candidates[2]);
    if (!candidate) {
      break;
    }
    if (candidate === candidates[0]) {
      indexes[0]++;
    } else if (candidate === candidates[1]) {
      indexes[1]++;
    } else {
      indexes[2]++;
    }
    if (candidate.index < lastIndex) {
      continue;
    }
    const match2 = new Match(text2, candidate.schema, candidate.index, candidate.lastIndex);
    this.__compiled__[match2.schema].normalize(match2, this);
    result.push(match2);
    lastIndex = candidate.lastIndex;
  }
  if (result.length) {
    return result;
  }
  return null;
};
LinkifyIt.prototype.matchAtStart = function matchAtStart(text2) {
  if (!text2.length)
    return null;
  const m = this.re.schema_at_start.exec(text2);
  if (!m)
    return null;
  const len = this.testSchemaAt(text2, m[2], m[0].length);
  if (!len)
    return null;
  const match2 = new Match(text2, m[2], m.index + m[1].length, m.index + m[0].length + len);
  this.__compiled__[match2.schema].normalize(match2, this);
  return match2;
};
LinkifyIt.prototype.tlds = function tlds(list2, keepOld) {
  list2 = Array.isArray(list2) ? list2 : [list2];
  if (!keepOld) {
    this.__tlds__ = list2.slice();
    this.__tlds_replaced__ = true;
    compile(this);
    return this;
  }
  this.__tlds__ = this.__tlds__.concat(list2).sort().filter(function(el, idx, arr) {
    return el !== arr[idx - 1];
  }).reverse();
  compile(this);
  return this;
};
LinkifyIt.prototype.normalize = function normalize2(match2) {
  if (!match2.schema) {
    match2.url = `http://${match2.url}`;
  }
  if (match2.schema === "mailto:" && !/^mailto:/i.test(match2.url)) {
    match2.url = `mailto:${match2.url}`;
  }
};
LinkifyIt.prototype.onCompile = function onCompile() {
};
var linkify_it_default = LinkifyIt;

// node_modules/.pnpm/punycode.js@2.3.1/node_modules/punycode.js/punycode.es6.js
var maxInt = 2147483647;
var base = 36;
var tMin = 1;
var tMax = 26;
var skew = 38;
var damp = 700;
var initialBias = 72;
var initialN = 128;
var delimiter = "-";
var regexPunycode = /^xn--/;
var regexNonASCII = /[^\0-\x7F]/;
var regexSeparators = /[\x2E\u3002\uFF0E\uFF61]/g;
var errors = {
  "overflow": "Overflow: input needs wider integers to process",
  "not-basic": "Illegal input >= 0x80 (not a basic code point)",
  "invalid-input": "Invalid input"
};
var baseMinusTMin = base - tMin;
var floor = Math.floor;
var stringFromCharCode = String.fromCharCode;
function error(type) {
  throw new RangeError(errors[type]);
}
function map(array, callback) {
  const result = [];
  let length = array.length;
  while (length--) {
    result[length] = callback(array[length]);
  }
  return result;
}
function mapDomain(domain, callback) {
  const parts = domain.split("@");
  let result = "";
  if (parts.length > 1) {
    result = parts[0] + "@";
    domain = parts[1];
  }
  domain = domain.replace(regexSeparators, ".");
  const labels = domain.split(".");
  const encoded = map(labels, callback).join(".");
  return result + encoded;
}
function ucs2decode(string) {
  const output = [];
  let counter = 0;
  const length = string.length;
  while (counter < length) {
    const value = string.charCodeAt(counter++);
    if (value >= 55296 && value <= 56319 && counter < length) {
      const extra = string.charCodeAt(counter++);
      if ((extra & 64512) == 56320) {
        output.push(((value & 1023) << 10) + (extra & 1023) + 65536);
      } else {
        output.push(value);
        counter--;
      }
    } else {
      output.push(value);
    }
  }
  return output;
}
var ucs2encode = (codePoints) => String.fromCodePoint(...codePoints);
var basicToDigit = function(codePoint) {
  if (codePoint >= 48 && codePoint < 58) {
    return 26 + (codePoint - 48);
  }
  if (codePoint >= 65 && codePoint < 91) {
    return codePoint - 65;
  }
  if (codePoint >= 97 && codePoint < 123) {
    return codePoint - 97;
  }
  return base;
};
var digitToBasic = function(digit, flag) {
  return digit + 22 + 75 * (digit < 26) - ((flag != 0) << 5);
};
var adapt = function(delta, numPoints, firstTime) {
  let k = 0;
  delta = firstTime ? floor(delta / damp) : delta >> 1;
  delta += floor(delta / numPoints);
  for (; delta > baseMinusTMin * tMax >> 1; k += base) {
    delta = floor(delta / baseMinusTMin);
  }
  return floor(k + (baseMinusTMin + 1) * delta / (delta + skew));
};
var decode2 = function(input) {
  const output = [];
  const inputLength = input.length;
  let i = 0;
  let n = initialN;
  let bias = initialBias;
  let basic = input.lastIndexOf(delimiter);
  if (basic < 0) {
    basic = 0;
  }
  for (let j = 0; j < basic; ++j) {
    if (input.charCodeAt(j) >= 128) {
      error("not-basic");
    }
    output.push(input.charCodeAt(j));
  }
  for (let index = basic > 0 ? basic + 1 : 0; index < inputLength; ) {
    const oldi = i;
    for (let w = 1, k = base; ; k += base) {
      if (index >= inputLength) {
        error("invalid-input");
      }
      const digit = basicToDigit(input.charCodeAt(index++));
      if (digit >= base) {
        error("invalid-input");
      }
      if (digit > floor((maxInt - i) / w)) {
        error("overflow");
      }
      i += digit * w;
      const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
      if (digit < t) {
        break;
      }
      const baseMinusT = base - t;
      if (w > floor(maxInt / baseMinusT)) {
        error("overflow");
      }
      w *= baseMinusT;
    }
    const out = output.length + 1;
    bias = adapt(i - oldi, out, oldi == 0);
    if (floor(i / out) > maxInt - n) {
      error("overflow");
    }
    n += floor(i / out);
    i %= out;
    output.splice(i++, 0, n);
  }
  return String.fromCodePoint(...output);
};
var encode2 = function(input) {
  const output = [];
  input = ucs2decode(input);
  const inputLength = input.length;
  let n = initialN;
  let delta = 0;
  let bias = initialBias;
  for (const currentValue of input) {
    if (currentValue < 128) {
      output.push(stringFromCharCode(currentValue));
    }
  }
  const basicLength = output.length;
  let handledCPCount = basicLength;
  if (basicLength) {
    output.push(delimiter);
  }
  while (handledCPCount < inputLength) {
    let m = maxInt;
    for (const currentValue of input) {
      if (currentValue >= n && currentValue < m) {
        m = currentValue;
      }
    }
    const handledCPCountPlusOne = handledCPCount + 1;
    if (m - n > floor((maxInt - delta) / handledCPCountPlusOne)) {
      error("overflow");
    }
    delta += (m - n) * handledCPCountPlusOne;
    n = m;
    for (const currentValue of input) {
      if (currentValue < n && ++delta > maxInt) {
        error("overflow");
      }
      if (currentValue === n) {
        let q = delta;
        for (let k = base; ; k += base) {
          const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
          if (q < t) {
            break;
          }
          const qMinusT = q - t;
          const baseMinusT = base - t;
          output.push(
            stringFromCharCode(digitToBasic(t + qMinusT % baseMinusT, 0))
          );
          q = floor(qMinusT / baseMinusT);
        }
        output.push(stringFromCharCode(digitToBasic(q, 0)));
        bias = adapt(delta, handledCPCountPlusOne, handledCPCount === basicLength);
        delta = 0;
        ++handledCPCount;
      }
    }
    ++delta;
    ++n;
  }
  return output.join("");
};
var toUnicode = function(input) {
  return mapDomain(input, function(string) {
    return regexPunycode.test(string) ? decode2(string.slice(4).toLowerCase()) : string;
  });
};
var toASCII = function(input) {
  return mapDomain(input, function(string) {
    return regexNonASCII.test(string) ? "xn--" + encode2(string) : string;
  });
};
var punycode = {
  /**
   * A string representing the current Punycode.js version number.
   * @memberOf punycode
   * @type String
   */
  "version": "2.3.1",
  /**
   * An object of methods to convert from JavaScript's internal character
   * representation (UCS-2) to Unicode code points, and back.
   * @see <https://mathiasbynens.be/notes/javascript-encoding>
   * @memberOf punycode
   * @type Object
   */
  "ucs2": {
    "decode": ucs2decode,
    "encode": ucs2encode
  },
  "decode": decode2,
  "encode": encode2,
  "toASCII": toASCII,
  "toUnicode": toUnicode
};
var punycode_es6_default = punycode;

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/presets/default.mjs
var default_default = {
  options: {
    // Enable HTML tags in source
    html: false,
    // Use '/' to close single tags (<br />)
    xhtmlOut: false,
    // Convert '\n' in paragraphs into <br>
    breaks: false,
    // CSS language prefix for fenced blocks
    langPrefix: "language-",
    // autoconvert URL-like texts to links
    linkify: false,
    // Enable some language-neutral replacements + quotes beautification
    typographer: false,
    // Double + single quotes replacement pairs, when typographer enabled,
    // and smartquotes on. Could be either a String or an Array.
    //
    // For example, you can use '«»„“' for Russian, '„“‚‘' for German,
    // and ['«\xA0', '\xA0»', '‹\xA0', '\xA0›'] for French (including nbsp).
    quotes: "“”‘’",
    /* “”‘’ */
    // Highlighter function. Should return escaped HTML,
    // or '' if the source string is not changed and should be escaped externaly.
    // If result starts with <pre... internal wrapper is skipped.
    //
    // function (/*str, lang*/) { return ''; }
    //
    highlight: null,
    // Internal protection, recursion limit
    maxNesting: 100
  },
  components: {
    core: {},
    block: {},
    inline: {}
  }
};

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/presets/zero.mjs
var zero_default = {
  options: {
    // Enable HTML tags in source
    html: false,
    // Use '/' to close single tags (<br />)
    xhtmlOut: false,
    // Convert '\n' in paragraphs into <br>
    breaks: false,
    // CSS language prefix for fenced blocks
    langPrefix: "language-",
    // autoconvert URL-like texts to links
    linkify: false,
    // Enable some language-neutral replacements + quotes beautification
    typographer: false,
    // Double + single quotes replacement pairs, when typographer enabled,
    // and smartquotes on. Could be either a String or an Array.
    //
    // For example, you can use '«»„“' for Russian, '„“‚‘' for German,
    // and ['«\xA0', '\xA0»', '‹\xA0', '\xA0›'] for French (including nbsp).
    quotes: "“”‘’",
    /* “”‘’ */
    // Highlighter function. Should return escaped HTML,
    // or '' if the source string is not changed and should be escaped externaly.
    // If result starts with <pre... internal wrapper is skipped.
    //
    // function (/*str, lang*/) { return ''; }
    //
    highlight: null,
    // Internal protection, recursion limit
    maxNesting: 20
  },
  components: {
    core: {
      rules: [
        "normalize",
        "block",
        "inline",
        "text_join"
      ]
    },
    block: {
      rules: [
        "paragraph"
      ]
    },
    inline: {
      rules: [
        "text"
      ],
      rules2: [
        "balance_pairs",
        "fragments_join"
      ]
    }
  }
};

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/presets/commonmark.mjs
var commonmark_default = {
  options: {
    // Enable HTML tags in source
    html: true,
    // Use '/' to close single tags (<br />)
    xhtmlOut: true,
    // Convert '\n' in paragraphs into <br>
    breaks: false,
    // CSS language prefix for fenced blocks
    langPrefix: "language-",
    // autoconvert URL-like texts to links
    linkify: false,
    // Enable some language-neutral replacements + quotes beautification
    typographer: false,
    // Double + single quotes replacement pairs, when typographer enabled,
    // and smartquotes on. Could be either a String or an Array.
    //
    // For example, you can use '«»„“' for Russian, '„“‚‘' for German,
    // and ['«\xA0', '\xA0»', '‹\xA0', '\xA0›'] for French (including nbsp).
    quotes: "“”‘’",
    /* “”‘’ */
    // Highlighter function. Should return escaped HTML,
    // or '' if the source string is not changed and should be escaped externaly.
    // If result starts with <pre... internal wrapper is skipped.
    //
    // function (/*str, lang*/) { return ''; }
    //
    highlight: null,
    // Internal protection, recursion limit
    maxNesting: 20
  },
  components: {
    core: {
      rules: [
        "normalize",
        "block",
        "inline",
        "text_join"
      ]
    },
    block: {
      rules: [
        "blockquote",
        "code",
        "fence",
        "heading",
        "hr",
        "html_block",
        "lheading",
        "list",
        "reference",
        "paragraph"
      ]
    },
    inline: {
      rules: [
        "autolink",
        "backticks",
        "emphasis",
        "entity",
        "escape",
        "html_inline",
        "image",
        "link",
        "newline",
        "text"
      ],
      rules2: [
        "balance_pairs",
        "emphasis",
        "fragments_join"
      ]
    }
  }
};

// node_modules/.pnpm/markdown-it@14.3.3/node_modules/markdown-it/lib/index.mjs
var config = {
  default: default_default,
  zero: zero_default,
  commonmark: commonmark_default
};
var BAD_PROTO_RE = /^(vbscript|javascript|file|data):/;
var GOOD_DATA_RE = /^data:image\/(gif|png|jpeg|webp);/;
function validateLink(url) {
  const str = url.trim().toLowerCase();
  return BAD_PROTO_RE.test(str) ? GOOD_DATA_RE.test(str) : true;
}
var RECODE_HOSTNAME_FOR = ["http:", "https:", "mailto:"];
function normalizeLink(url) {
  const parsed = parse_default(url, true);
  if (parsed.hostname) {
    if (!parsed.protocol || RECODE_HOSTNAME_FOR.indexOf(parsed.protocol) >= 0) {
      try {
        parsed.hostname = punycode_es6_default.toASCII(parsed.hostname);
      } catch (er) {
      }
    }
  }
  return encode_default(format(parsed));
}
function normalizeLinkText(url) {
  const parsed = parse_default(url, true);
  if (parsed.hostname) {
    if (!parsed.protocol || RECODE_HOSTNAME_FOR.indexOf(parsed.protocol) >= 0) {
      try {
        parsed.hostname = punycode_es6_default.toUnicode(parsed.hostname);
      } catch (er) {
      }
    }
  }
  return decode_default(format(parsed), decode_default.defaultChars + "%");
}
function MarkdownIt(presetName, options) {
  if (!(this instanceof MarkdownIt)) {
    return new MarkdownIt(presetName, options);
  }
  if (!options) {
    if (!isString(presetName)) {
      options = presetName || {};
      presetName = "default";
    }
  }
  this.inline = new parser_inline_default();
  this.block = new parser_block_default();
  this.core = new parser_core_default();
  this.renderer = new renderer_default();
  this.linkify = new linkify_it_default();
  this.validateLink = validateLink;
  this.normalizeLink = normalizeLink;
  this.normalizeLinkText = normalizeLinkText;
  this.utils = utils_exports;
  this.helpers = assign({}, helpers_exports);
  this.options = {};
  this.configure(presetName);
  if (options) {
    this.set(options);
  }
}
MarkdownIt.prototype.set = function(options) {
  assign(this.options, options);
  return this;
};
MarkdownIt.prototype.configure = function(presets) {
  const self = this;
  if (isString(presets)) {
    const presetName = presets;
    presets = config[presetName];
    if (!presets) {
      throw new Error('Wrong `markdown-it` preset "' + presetName + '", check name');
    }
  }
  if (!presets) {
    throw new Error("Wrong `markdown-it` preset, can't be empty");
  }
  if (presets.options) {
    self.set(presets.options);
  }
  if (presets.components) {
    Object.keys(presets.components).forEach(function(name) {
      if (presets.components[name].rules) {
        self[name].ruler.enableOnly(presets.components[name].rules);
      }
      if (presets.components[name].rules2) {
        self[name].ruler2.enableOnly(presets.components[name].rules2);
      }
    });
  }
  return this;
};
MarkdownIt.prototype.enable = function(list2, ignoreInvalid) {
  let result = [];
  if (!Array.isArray(list2)) {
    list2 = [list2];
  }
  ["core", "block", "inline"].forEach(function(chain) {
    result = result.concat(this[chain].ruler.enable(list2, true));
  }, this);
  result = result.concat(this.inline.ruler2.enable(list2, true));
  const missed = list2.filter(function(name) {
    return result.indexOf(name) < 0;
  });
  if (missed.length && !ignoreInvalid) {
    throw new Error("MarkdownIt. Failed to enable unknown rule(s): " + missed);
  }
  return this;
};
MarkdownIt.prototype.disable = function(list2, ignoreInvalid) {
  let result = [];
  if (!Array.isArray(list2)) {
    list2 = [list2];
  }
  ["core", "block", "inline"].forEach(function(chain) {
    result = result.concat(this[chain].ruler.disable(list2, true));
  }, this);
  result = result.concat(this.inline.ruler2.disable(list2, true));
  const missed = list2.filter(function(name) {
    return result.indexOf(name) < 0;
  });
  if (missed.length && !ignoreInvalid) {
    throw new Error("MarkdownIt. Failed to disable unknown rule(s): " + missed);
  }
  return this;
};
MarkdownIt.prototype.use = function(plugin) {
  const args = [this].concat(Array.prototype.slice.call(arguments, 1));
  plugin.apply(plugin, args);
  return this;
};
MarkdownIt.prototype.parse = function(src, env) {
  if (typeof src !== "string") {
    throw new Error("Input data should be a String");
  }
  const state = new this.core.State(src, this, env);
  this.core.process(state);
  return state.tokens;
};
MarkdownIt.prototype.render = function(src, env) {
  env = env || {};
  return this.renderer.render(this.parse(src, env), this.options, env);
};
MarkdownIt.prototype.parseInline = function(src, env) {
  const state = new this.core.State(src, this, env);
  state.inlineMode = true;
  this.core.process(state);
  return state.tokens;
};
MarkdownIt.prototype.renderInline = function(src, env) {
  env = env || {};
  return this.renderer.render(this.parseInline(src, env), this.options, env);
};
var lib_default = MarkdownIt;

// node_modules/.pnpm/markdown-it-myst-extras@0.3.0_markdown-it@14.3.3/node_modules/markdown-it-myst-extras/dist/index.js
function mystBlockPlugin(md) {
  md.block.ruler.before("blockquote", "myst_line_comment", parse_line_comment, {
    alt: ["paragraph", "reference", "blockquote", "list", "footnote_def"]
  });
  md.block.ruler.before("hr", "myst_block_break", parse_block_break, {
    alt: ["paragraph", "reference", "blockquote", "list", "footnote_def"]
  });
  md.block.ruler.before("hr", "myst_target", parse_target, {
    alt: ["paragraph", "reference", "blockquote", "list", "footnote_def"]
  });
  md.renderer.rules.myst_line_comment = render_myst_line_comment;
  md.renderer.rules.myst_target = render_myst_target;
}
function parse_line_comment(state, startLine, endLine, silent) {
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let maximum = state.eMarks[startLine];
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  if (state.src[pos] !== "%") {
    return false;
  }
  if (silent) {
    return true;
  }
  const token = state.push("myst_line_comment", "", 0);
  token.attrSet("class", "myst-line-comment");
  token.content = state.src.slice(pos + 1, maximum).replace(/\s+$/gm, "");
  token.markup = "%";
  let nextLine;
  for (nextLine = startLine + 1; nextLine < endLine; nextLine++) {
    pos = state.bMarks[nextLine] + state.tShift[nextLine];
    maximum = state.eMarks[nextLine];
    if (state.src[pos] !== "%") {
      break;
    }
    token.content += "\n" + state.src.slice(pos + 1, maximum).replace(/\s+$/gm, "");
  }
  state.line = nextLine;
  token.map = [startLine, nextLine];
  return true;
}
function parse_block_break(state, startLine, endLine, silent) {
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  const maximum = state.eMarks[startLine];
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  const marker = state.src.charCodeAt(pos);
  pos += 1;
  if (marker !== 43) {
    return false;
  }
  let cnt = 1;
  while (pos < maximum) {
    const ch = state.src.charCodeAt(pos);
    if (ch !== marker && !state.md.utils.isSpace(ch)) {
      break;
    }
    if (ch === marker) {
      cnt += 1;
    }
    pos += 1;
  }
  if (cnt < 3) {
    return false;
  }
  if (silent) {
    return true;
  }
  state.line = startLine + 1;
  const token = state.push("myst_block_break", "hr", 0);
  token.attrSet("class", "myst-block");
  token.content = state.src.slice(pos, maximum).trim();
  token.map = [startLine, state.line];
  token.markup = state.md.utils.fromCodePoint(marker).repeat(cnt);
  return true;
}
var TARGET_PATTERN = /^\((?<label>[a-zA-Z0-9|@<>*./_\-+:]{1,100})\)=\s*$/;
function parse_target(state, startLine, endLine, silent) {
  const pos = state.bMarks[startLine] + state.tShift[startLine];
  const maximum = state.eMarks[startLine];
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  const match2 = TARGET_PATTERN.exec(state.src.slice(pos, maximum));
  if (!match2) {
    return false;
  }
  if (silent) {
    return true;
  }
  state.line = startLine + 1;
  const token = state.push("myst_target", "", 0);
  token.attrSet("class", "myst-target");
  token.content = match2 && match2.groups ? match2.groups["label"] : "";
  token.map = [startLine, state.line];
  return true;
}
function escapeHtml3(unsafe) {
  return unsafe.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function render_myst_line_comment(tokens, idx) {
  const token = tokens[idx];
  const content = token.content;
  return `<!-- ${escapeHtml3(content).trim()} -->`;
}
function render_myst_target(tokens, idx) {
  const token = tokens[idx];
  const className = "myst-target";
  const label = token.content;
  const target = `<a href="#${label}">(${label})=</a>`;
  return `<div class="${className}">${target}</div>`;
}
function colonFencePlugin(md) {
  md.block.ruler.before("fence", "colon_fence", colon_fence_rule, {
    alt: ["paragraph", "reference", "blockquote", "list", "footnote_def"]
  });
}
function colon_fence_rule(state, startLine, endLine, silent) {
  let haveEndMarker = false;
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let max = state.eMarks[startLine];
  if (state.sCount[startLine] - state.blkIndent >= 4) {
    return false;
  }
  if (pos + 3 > max) {
    return false;
  }
  const marker = state.src.charCodeAt(pos);
  if (marker !== 58) {
    return false;
  }
  let mem = pos;
  pos = state.skipChars(pos, marker);
  let len = pos - mem;
  if (len < 3) {
    return false;
  }
  const markup = state.src.slice(mem, pos);
  const params = state.src.slice(pos, max);
  if (silent) {
    return true;
  }
  let nextLine = startLine;
  for (; ; ) {
    nextLine++;
    if (nextLine >= endLine) {
      break;
    }
    pos = mem = state.bMarks[nextLine] + state.tShift[nextLine];
    max = state.eMarks[nextLine];
    if (pos < max && state.sCount[nextLine] < state.blkIndent) {
      break;
    }
    if (state.src.charCodeAt(pos) !== marker) {
      continue;
    }
    if (state.sCount[nextLine] - state.blkIndent >= 4) {
      continue;
    }
    pos = state.skipChars(pos, marker);
    if (pos - mem < len) {
      continue;
    }
    pos = state.skipSpaces(pos);
    if (pos < max) {
      continue;
    }
    haveEndMarker = true;
    break;
  }
  len = state.sCount[startLine];
  state.line = nextLine + (haveEndMarker ? 1 : 0);
  const token = state.push("fence", "code", 0);
  token.info = params;
  token.content = state.getLines(startLine + 1, nextLine, len, true);
  token.markup = markup;
  token.map = [startLine, state.line];
  return true;
}

// src/render/pipeline.ts
function createVLMarkdown() {
  const md = new lib_default("commonmark", { html: true, linkify: true });
  md.enable("table");
  md.enable("strikethrough");
  md.enable("smartquotes");
  md.enable("replacements");
  md.use(mystBlockPlugin).use(colonFencePlugin);
  return md;
}
function renderInline(md, text2) {
  return md.renderInline(text2);
}
function renderFragment(md, text2) {
  return md.render(text2);
}

// src/render/fences.ts
var OPEN_RE2 = /^(:{3,})\s*(\S.*)?$/;
var CLOSE_RE2 = /^(:{3,})\s*$/;
function openInfo(line) {
  const m = OPEN_RE2.exec(line);
  if (!m || !m[2])
    return null;
  return { colons: m[1].length, ...parseFenceInfo(m[2]) };
}
function closeColons(line) {
  const m = CLOSE_RE2.exec(line);
  return m ? m[1].length : 0;
}
function parseFence(lines, start, info) {
  const children = [];
  let buf = [];
  const flush = () => {
    if (buf.length) {
      children.push(...reparseText(buf));
      buf = [];
    }
  };
  let i = start + 1;
  while (i < lines.length) {
    const open = openInfo(lines[i]);
    const close = closeColons(lines[i]);
    if (!open && close >= info.colons) {
      flush();
      return { node: { kind: "fence", info, children }, end: i };
    }
    if (open && open.colons >= info.colons) {
      flush();
      const sub = parseFence(lines, i, open);
      children.push(sub.node);
      i = sub.end + 1;
      continue;
    }
    buf.push(lines[i]);
    i++;
  }
  flush();
  return { node: { kind: "fence", info, children }, end: lines.length - 1 };
}
function reparseText(lines) {
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const open = openInfo(lines[i]);
    if (open) {
      const sub = parseFence(lines, i, open);
      out.push(sub.node);
      i = sub.end + 1;
      continue;
    }
    const buf = [];
    while (i < lines.length && !openInfo(lines[i])) {
      buf.push(lines[i]);
      i++;
    }
    if (buf.length)
      out.push({ kind: "text", lines: buf });
  }
  return out;
}
function parseFenceBlocks(text2) {
  const lines = text2.split(/\r?\n/);
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const open = openInfo(lines[i]);
    if (!open) {
      i++;
      continue;
    }
    const { node, end } = parseFence(lines, i, open);
    blocks.push({ startLine: i, endLine: end, node });
    i = end + 1;
  }
  return blocks;
}
function mapClass(name) {
  switch (name) {
    case "grid":
      return "vl-grid";
    case "grid-item":
      return "vl-grid-item";
    case "page-break":
      return "vl-pagebreak";
    default:
      return name;
  }
}
var ADMONITIONS2 = /* @__PURE__ */ new Set([
  "note",
  "tip",
  "warning",
  "danger",
  "error",
  "important",
  "caution",
  "attention",
  "example",
  "seealso",
  "abstract",
  "todo",
  "deprecated",
  "info",
  "success",
  "question",
  "quote"
]);
function renderFenceNode(doc, node, md) {
  var _a2;
  const classes = node.info.classes.map(mapClass);
  const structural = classes.some((c) => c === "vl-grid" || c === "vl-grid-item" || c === "vl-pagebreak");
  if (!structural && (classes.length === 0 || classes.some((c) => ADMONITIONS2.has(c)))) {
    classes.push("vl-fenced");
  }
  const div = makeEl(doc, "div", { class: classes.join(" ") });
  if (node.info.id)
    div.id = node.info.id;
  if (node.info.classes.includes("grid")) {
    const cols = parseInt(node.info.arg, 10);
    div.style.setProperty("--vl-cols", String(Number.isFinite(cols) && cols > 0 ? cols : 2));
  }
  for (const child of node.children) {
    if (child.kind === "text") {
      const html = renderFragment(md, child.lines.join("\n"));
      const holder = doc.createElement("div");
      holder.appendChild(htmlFragment(doc, html));
      while (holder.firstChild)
        div.appendChild(holder.firstChild);
    } else {
      for (const n of renderFenceNode(doc, child, md))
        div.appendChild(n);
    }
  }
  if (div.classList.contains("vl-pagebreak") && !((_a2 = div.textContent) != null ? _a2 : "").trim()) {
    div.textContent = "разрыв страницы";
  }
  return [div];
}
function fragmentNodes(doc, md, text2) {
  if (!text2.trim())
    return [];
  const holder = doc.createElement("div");
  holder.appendChild(htmlFragment(doc, renderFragment(md, text2)));
  return Array.from(holder.childNodes);
}
function applyFencesToSection(el, info, md, getBlocks) {
  if (!info) {
    applyFencedDivs(el);
    return;
  }
  const blocks = getBlocks(info.text);
  if (!blocks.length)
    return;
  const ls = info.lineStart;
  const le = info.lineEnd;
  const block2 = blocks.find((b) => b.startLine <= le && b.endLine >= ls);
  if (!block2)
    return;
  const doc = ownerDoc(el);
  const lines = info.text.split(/\r?\n/);
  const out = [];
  if (block2.startLine === ls) {
    out.push(...renderFenceNode(doc, block2.node, md));
    if (block2.endLine < le) {
      out.push(...fragmentNodes(doc, md, lines.slice(block2.endLine + 1, le + 1).join("\n")));
    }
  } else if (block2.startLine > ls) {
    out.push(...fragmentNodes(doc, md, lines.slice(ls, block2.startLine).join("\n")));
    out.push(...renderFenceNode(doc, block2.node, md));
    if (block2.endLine < le) {
      out.push(...fragmentNodes(doc, md, lines.slice(block2.endLine + 1, le + 1).join("\n")));
    }
  } else if (block2.endLine < le) {
    out.push(...fragmentNodes(doc, md, lines.slice(block2.endLine + 1, le + 1).join("\n")));
  }
  el.replaceChildren(...out);
}

// src/render/images.ts
var DATA_IMAGE_RE = /^data:image\//i;
function basename(src) {
  var _a2;
  const clean = src.split(/[?#]/)[0];
  const parts = clean.split(/[\\/]/);
  return (_a2 = parts[parts.length - 1]) != null ? _a2 : "";
}
function applyImageCaptions(root) {
  var _a2, _b, _c, _d;
  const doc = ownerDoc(root);
  for (const el of queryAll(root, "img")) {
    if (el.closest("figure, .vl-figure"))
      continue;
    const alt = ((_a2 = el.getAttribute("alt")) != null ? _a2 : "").trim();
    if (!alt)
      continue;
    const src = (_b = el.getAttribute("src")) != null ? _b : "";
    if (src && alt === basename(src))
      continue;
    const host = (_c = el.closest(
      "span.internal-embed, span.media-embed, span.image-embed, div.image-embed, a.internal-link"
    )) != null ? _c : el;
    const block2 = host.parentElement;
    if (!block2)
      continue;
    const figure = doc.createElement("figure");
    figure.className = "vl-figure";
    const caption = doc.createElement("figcaption");
    caption.className = "vl-figcaption";
    caption.textContent = alt;
    const onlyImage = block2.tagName === "P" && ((_d = block2.textContent) != null ? _d : "").trim() === "";
    host.remove();
    figure.appendChild(host);
    figure.appendChild(caption);
    if (onlyImage && block2.parentNode) {
      block2.replaceWith(figure);
    } else if (onlyImage) {
      block2.replaceChildren(figure);
    } else {
      block2.after(figure);
    }
  }
}
function decodeSafe(s) {
  try {
    return decodeURIComponent(s);
  } catch (e) {
    return s;
  }
}
async function resolveDataUriInline(src, readFile) {
  const payload = decodeSafe(src).replace(/^data:[^,]*,/, "");
  const m = /!\[\[([^\]]+)\]\]/.exec(payload);
  if (!m)
    return null;
  return inlineEmbed(src, m[1].split("|")[0].trim(), readFile);
}
async function inlineEmbed(src, name, readFile) {
  var _a2, _b;
  if (!name)
    return null;
  const content = await readFile(name);
  if (!content)
    return null;
  const media = (_b = (_a2 = /^data:(image\/[^;,]+)/i.exec(src)) == null ? void 0 : _a2[1]) != null ? _b : "image/svg+xml";
  return `data:${media};utf8,${content.replace(/#/g, "%23").replace(/\s+/g, " ").trim()}`;
}
function embedName(el) {
  var _a2;
  for (const node of Array.from(el.querySelectorAll(".internal-embed, [data-src], [src]"))) {
    for (const attr of ["data-src", "src", "alt"]) {
      const value = ((_a2 = node.getAttribute(attr)) != null ? _a2 : "").split("|")[0].trim();
      if (value && !value.includes(":"))
        return value;
    }
  }
  return "";
}
async function applyDataUriImages(root, readFile) {
  var _a2, _b, _c;
  for (const img of queryAll(root, "img")) {
    const src = (_a2 = img.getAttribute("src")) != null ? _a2 : "";
    if (!DATA_IMAGE_RE.test(src))
      continue;
    const fixed = await resolveDataUriInline(src, readFile);
    if (fixed)
      img.setAttribute("src", fixed);
  }
  const doc = ownerDoc(root);
  for (const el of queryAll(root, "p")) {
    const text2 = ((_b = el.textContent) != null ? _b : "").trim();
    const m = /^!\[([^\]]*)\]\((data:image\/[^)]*)/.exec(text2);
    if (!m)
      continue;
    const name = ((_c = /!\[\[([^\]]+)\]\]/.exec(m[2])) == null ? void 0 : _c[1].split("|")[0].trim()) || embedName(el);
    if (!name)
      continue;
    const src = await inlineEmbed(m[2], name, readFile);
    if (!src)
      continue;
    const img = doc.createElement("img");
    img.setAttribute("src", src);
    img.setAttribute("alt", m[1]);
    el.replaceChildren(img);
  }
}

// src/render/code-regions.ts
var OPEN_RE3 = /^ {0,3}(`{3,}|~{3,})\s*(.*)$/;
var CLOSE_RE3 = /^ {0,3}(`{3,}|~{3,})\s*$/;
function codeLineMask(text2, keep) {
  var _a2;
  const lines = text2.split(/\r?\n/);
  const mask = lines.map(() => false);
  let marker = null;
  let masked = false;
  for (let i = 0; i < lines.length; i++) {
    if (marker) {
      if (masked)
        mask[i] = true;
      const close = CLOSE_RE3.exec(lines[i]);
      if (close && close[1][0] === marker[0] && close[1].length >= marker.length) {
        marker = null;
        masked = false;
      }
      continue;
    }
    const open = OPEN_RE3.exec(lines[i]);
    if (!open)
      continue;
    marker = open[1];
    masked = !((_a2 = keep == null ? void 0 : keep(open[2].trim())) != null ? _a2 : false);
    if (masked)
      mask[i] = true;
  }
  return mask;
}
function parseCodeFences(text2) {
  const lines = text2.split(/\r?\n/);
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const open = OPEN_RE3.exec(lines[i]);
    if (!open) {
      i++;
      continue;
    }
    const marker = open[1];
    let j = i + 1;
    while (j < lines.length) {
      const close = CLOSE_RE3.exec(lines[j]);
      if (close && close[1][0] === marker[0] && close[1].length >= marker.length)
        break;
      j++;
    }
    const end = Math.min(j, lines.length - 1);
    out.push({
      startLine: i,
      endLine: end,
      lang: open[2].trim(),
      content: lines.slice(i + 1, Math.min(j, lines.length)).join("\n")
    });
    i = end + 1;
  }
  return out;
}
function inlineCodeRanges(line) {
  const runs = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] !== "`") {
      i++;
      continue;
    }
    let j = i;
    while (j < line.length && line[j] === "`")
      j++;
    runs.push({ start: i, len: j - i });
    i = j;
  }
  const out = [];
  for (let k = 0; k + 1 < runs.length; k += 2) {
    const open = runs[k];
    const close = runs[k + 1];
    out.push([open.start, close.start + close.len]);
  }
  return out;
}

// src/render/columns.ts
var OPEN_RE4 = /^\s*(:{3,})\s*(\S.*)?$/;
var CLOSE_RE4 = /^\s*(:{3,})\s*$/;
function openInfo2(line) {
  const m = OPEN_RE4.exec(line);
  if (!m || !m[2])
    return null;
  const { classes, arg } = parseFenceInfo(m[2]);
  return { colons: m[1].length, classes, arg };
}
function closeColons2(line) {
  const m = CLOSE_RE4.exec(line);
  return m ? m[1].length : 0;
}
function parseItems(lines) {
  const items = [];
  let i = 0;
  while (i < lines.length) {
    const info = openInfo2(lines[i]);
    if (info && info.classes.includes("grid-item")) {
      const colons = info.colons;
      let j = i + 1;
      while (j < lines.length && closeColons2(lines[j]) < colons)
        j++;
      items.push({ markdown: lines.slice(i + 1, j).join("\n").trim() });
      i = j + 1;
      continue;
    }
    i++;
  }
  return items;
}
function parseColumnBlocks(text2) {
  const lines = text2.split("\n");
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const info = openInfo2(lines[i]);
    if (info && info.classes.includes("grid")) {
      const colons = info.colons;
      let j = i + 1;
      while (j < lines.length && closeColons2(lines[j]) < colons)
        j++;
      const endLine = Math.min(j, lines.length - 1);
      const cols = parseInt(info.arg, 10);
      blocks.push({
        startLine: i,
        endLine,
        cols: Number.isFinite(cols) && cols > 0 ? cols : 2,
        items: parseItems(lines.slice(i + 1, j))
      });
      i = j + 1;
      continue;
    }
    i++;
  }
  return blocks;
}

// src/render/deflist.ts
function isElement2(node) {
  return node.nodeType === 1;
}
function splitIntoLines(el) {
  var _a2;
  const doc = ownerDoc(el);
  const lines = [[]];
  for (const node of Array.from(el.childNodes)) {
    if (isElement2(node) && node.tagName === "BR") {
      lines.push([]);
      continue;
    }
    if (node.nodeType === 3) {
      const parts = ((_a2 = node.nodeValue) != null ? _a2 : "").split("\n");
      parts.forEach((part, i) => {
        if (i > 0)
          lines.push([]);
        if (part)
          lines[lines.length - 1].push(doc.createTextNode(part));
      });
      continue;
    }
    lines[lines.length - 1].push(node);
  }
  return lines;
}
function lineText(line) {
  return line.map((n) => {
    var _a2, _b;
    return n.nodeType === 3 ? (_a2 = n.nodeValue) != null ? _a2 : "" : (_b = n.textContent) != null ? _b : "";
  }).join("");
}
function isDefinitionList(lines) {
  const filled = lines.filter((line) => lineText(line).trim() !== "");
  if (filled.length < 2)
    return false;
  for (let i = 1; i < filled.length; i++) {
    if (!lineText(filled[i]).trimStart().startsWith(":"))
      return false;
  }
  return true;
}
function meaningfulLines(lines) {
  return lines.filter((line) => lineText(line).trim() !== "");
}
function buildDl(doc, lines) {
  var _a2;
  const dl = doc.createElement("dl");
  const dt = doc.createElement("dt");
  for (const n of lines[0])
    dt.appendChild(n);
  dl.appendChild(dt);
  for (let i = 1; i < lines.length; i++) {
    const dd = doc.createElement("dd");
    const rest = lines[i].slice();
    const first = rest[0];
    if (first && first.nodeType === 3) {
      first.nodeValue = ((_a2 = first.nodeValue) != null ? _a2 : "").replace(/^\s*:\s*/, "");
      if (!first.nodeValue)
        rest.shift();
    }
    for (const n of rest)
      dd.appendChild(n);
    dl.appendChild(dd);
  }
  return dl;
}
function mergeInto(existing, dl) {
  if (!existing || existing.tagName !== "DL" || !existing.classList.contains("vl-deflist")) {
    return false;
  }
  for (const child of Array.from(dl.children))
    existing.appendChild(child);
  return true;
}
function mergeIntoPreviousSection(block2, dl) {
  var _a2;
  const section = block2.parentElement;
  const previous = (_a2 = section == null ? void 0 : section.previousElementSibling) != null ? _a2 : null;
  if (!previous)
    return false;
  return mergeInto(previous.lastElementChild, dl);
}
function applyDefinitionLists(root) {
  var _a2, _b;
  const doc = ownerDoc(root);
  const rootEl = root;
  const candidates = [];
  if (rootEl && (rootEl.tagName === "P" || rootEl.tagName === "LI"))
    candidates.push(rootEl);
  candidates.push(...Array.from(root.querySelectorAll("p, li")));
  let converted = 0;
  let unrecognized = "";
  for (const p of candidates) {
    const lines = meaningfulLines(splitIntoLines(p));
    if (!isDefinitionList(lines)) {
      if (!unrecognized && lines.length > 1 && lines.some((l) => lineText(l).trimStart().startsWith(":"))) {
        unrecognized = `${lineText(lines[0])} ⏎ ${lineText((_a2 = lines[1]) != null ? _a2 : [])}`.slice(0, 60);
      }
      continue;
    }
    const dl = buildDl(doc, lines);
    converted++;
    if (mergeInto(p.previousElementSibling, dl)) {
      p.remove();
      continue;
    }
    if (!p.previousElementSibling && mergeIntoPreviousSection(p, dl)) {
      p.remove();
      continue;
    }
    dl.className = "vl-deflist";
    if (p.parentNode) {
      p.replaceWith(dl);
    } else {
      p.className = "vl-deflist";
      p.replaceChildren(...Array.from(dl.children));
    }
  }
  if (!converted && candidates.length) {
    const first = candidates[0];
    const kids = Array.from(first.childNodes).map(
      (n) => {
        var _a3, _b2, _c;
        return n.nodeType === 3 ? `#text(${JSON.stringify(((_a3 = n.nodeValue) != null ? _a3 : "").slice(0, 40))})` : `<${(_c = (_b2 = n.tagName) == null ? void 0 : _b2.toLowerCase()) != null ? _c : String(n.nodeType)}>`;
      }
    ).join(" ");
    logStep("def-lists", `структура <${first.tagName.toLowerCase()}>: ${kids}`);
  }
  logStep(
    "def-lists",
    `корень ${(_b = rootEl == null ? void 0 : rootEl.tagName) != null ? _b : "?"}, кандидатов ${candidates.length}, <dl> ${converted}` + (unrecognized ? `; не распознан: «${unrecognized}»` : "")
  );
}
function buildDefListFromSource(doc, block2, inline2) {
  const dl = doc.createElement("dl");
  dl.className = "vl-deflist";
  const dt = doc.createElement("dt");
  dt.appendChild(inline2 ? htmlFragment(doc, inline2(block2.term)) : doc.createTextNode(block2.term));
  dl.appendChild(dt);
  for (const def of block2.defs) {
    const dd = doc.createElement("dd");
    dd.appendChild(inline2 ? htmlFragment(doc, inline2(def)) : doc.createTextNode(def));
    dl.appendChild(dd);
  }
  return dl;
}
var DEF_LINE_RE = /^\s*:(?!:)[ \t]?(.*)$/;
var NOT_A_TERM_RE = /^\s*(?:[-*+]\s|\d+[.)]\s|>|#|\||:{3,})/;
var CAPTION_ALIAS_RE = /^\s*(?:Table|Figure|Source|Listing|Listings)\s*:/i;
function parseDefListRanges(text2) {
  const lines = text2.split(/\r?\n/);
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const term = lines[i];
    if (!term.trim() || DEF_LINE_RE.test(term) || NOT_A_TERM_RE.test(term) || CAPTION_ALIAS_RE.test(term)) {
      i++;
      continue;
    }
    const defs = [];
    let j = i + 1;
    while (j < lines.length) {
      const m = DEF_LINE_RE.exec(lines[j]);
      if (!m)
        break;
      defs.push(m[1].trim());
      j++;
    }
    if (defs.length) {
      out.push({ startLine: i, endLine: j - 1, term: term.trim(), defs });
      i = j;
      continue;
    }
    i++;
  }
  return out;
}
function plainInline(markdown) {
  return markdown.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`~=]+/g, "").replace(/\s+/g, " ").trim();
}

// src/render/grid-table.ts
var BORDER_RE = /^\s*\+(?:[-=:]+\+)+\s*$/;
function isBorder(line) {
  return BORDER_RE.test(line);
}
function columnsOf(border) {
  const plus = [];
  for (let i = 0; i < border.length; i++)
    if (border[i] === "+")
      plus.push(i);
  const cols = [];
  for (let c = 0; c < plus.length - 1; c++)
    cols.push([plus[c] + 1, plus[c + 1]]);
  return cols;
}
function renderGrid(block2, inline2) {
  const columns = columnsOf(block2[0]);
  const rows = [];
  let cells = null;
  let headerRows = 0;
  for (const line of block2.slice(1)) {
    if (isBorder(line)) {
      if (cells) {
        rows.push(cells.map((parts2) => parts2.join(" ").trim()));
        cells = null;
      }
      if (line.includes("=") && !headerRows)
        headerRows = rows.length;
      continue;
    }
    if (!cells)
      cells = columns.map(() => []);
    columns.forEach(([start, end], idx) => {
      const part = end <= line.length ? line.slice(start, end) : line.slice(start);
      cells[idx].push(part.trim());
    });
  }
  if (cells)
    rows.push(cells.map((parts2) => parts2.join(" ").trim()));
  const width = columns.length;
  const norm2 = rows.map((row) => [...row, ...Array.from({ length: width }, () => "")].slice(0, width));
  const cell = (tag, value) => `<${tag}>${value ? inline2(value) : ""}</${tag}>`;
  const head = norm2.slice(0, headerRows);
  const body = norm2.slice(headerRows);
  const parts = ['<table class="vl-grid-table">'];
  if (head.length) {
    parts.push("<thead>");
    for (const row of head)
      parts.push("<tr>" + row.map((c) => cell("th", c)).join("") + "</tr>");
    parts.push("</thead>");
  }
  parts.push("<tbody>");
  for (const row of body)
    parts.push("<tr>" + row.map((c) => cell("td", c)).join("") + "</tr>");
  parts.push("</tbody></table>");
  return parts.join("");
}
function findGridBlocks(text2, inline2 = escapeHtml) {
  const lines = text2.split(/\r?\n/);
  const blocks = [];
  let inCode = false;
  let i = 0;
  while (i < lines.length) {
    const fence2 = /^\s*(`{3,}|~{3,})/.exec(lines[i]);
    if (fence2) {
      inCode = !inCode;
      i++;
      continue;
    }
    if (inCode || !isBorder(lines[i])) {
      i++;
      continue;
    }
    let j = i;
    const block2 = [];
    while (j < lines.length) {
      const l = lines[j];
      if (isBorder(l) || l.trimStart().startsWith("|")) {
        block2.push(l);
        j++;
      } else
        break;
    }
    if (block2.length >= 3 && isBorder(block2[0]) && isBorder(block2[block2.length - 1])) {
      blocks.push({ startLine: i, endLine: j - 1, lines: block2, html: renderGrid(block2, inline2) });
      i = j;
    } else {
      i++;
    }
  }
  return blocks;
}

// src/render/math.ts
var FENCE_OPEN_RE = /^\s*(`{3,}|~{3,})\s*(\{?math\}?)\s*$/;
var FENCE_CLOSE_RE2 = /^\s*(`{3,}|~{3,})\s*$/;
function parseMathFences(text2) {
  const lines = text2.split(/\r?\n/);
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const open = FENCE_OPEN_RE.exec(lines[i]);
    if (!open) {
      i++;
      continue;
    }
    const marker = open[1][0];
    const len = open[1].length;
    let j = i + 1;
    while (j < lines.length) {
      const close = FENCE_CLOSE_RE2.exec(lines[j]);
      if (close && close[1][0] === marker && close[1].length >= len)
        break;
      j++;
    }
    const end = Math.min(j, lines.length - 1);
    out.push({ startLine: i, endLine: end, content: lines.slice(i + 1, j).join("\n") });
    i = end + 1;
  }
  return out;
}

// src/render/mmd-table.ts
var DELIM_RE = /^\s*\|?\s*:?-+:?\s*\+?(?:\|\s*:?-+:?\s*\+?)*\|?\s*\+?\s*$/;
var CAPTION_RE = /^\s*\[(.+?)\]\s*$/;
var CAPTION_NAMED_RE = /^(?:Table|Figure|Source|Listing|Listings)\s*[:.]\s*(.+)$/i;
var CAPTION_COLON_RE = /^:(?!:)\s*(.+)$/;
var CAPTION_LABEL_RE = /\{#([A-Za-z]+):([^}\s]+)\}\s*$/;
function parseTableCaption(line) {
  var _a2, _b, _c;
  const raw = line.trim();
  if (!raw || isTableRow(raw))
    return null;
  let rest = raw;
  let label = null;
  const lm = CAPTION_LABEL_RE.exec(raw);
  if (lm) {
    label = `${lm[1]}:${lm[2]}`;
    rest = raw.slice(0, lm.index).trim();
  }
  if (!rest)
    return null;
  const bracketed = CAPTION_RE.exec(rest);
  const named = bracketed ? null : CAPTION_NAMED_RE.exec(rest);
  const colon = bracketed || named ? null : CAPTION_COLON_RE.exec(rest);
  const text2 = ((_c = (_b = (_a2 = bracketed == null ? void 0 : bracketed[1]) != null ? _a2 : named == null ? void 0 : named[1]) != null ? _b : colon == null ? void 0 : colon[1]) != null ? _c : "").trim();
  return text2 ? { text: text2, label } : null;
}
var ESC_PIPE = "\0PIPE\0";
var ROW_RE = /^[ \t]*\|.*\|[ \t]*$/;
function isTableRow(line) {
  return ROW_RE.test(line);
}
function escapeHtml4(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
function defaultInline(text2) {
  return escapeHtml4(text2);
}
function splitRow(line) {
  const safe = line.replace(/\\\|/g, ESC_PIPE).trim();
  let s = safe;
  if (!s.startsWith("|"))
    s = "|" + s;
  if (!s.endsWith("|"))
    s = s + "|";
  return s.split("|").slice(1, -1).map((p) => p.split(ESC_PIPE).join("|"));
}
function parseAlignment(line) {
  return splitRow(line).map((c) => {
    const t = c.trim().replace(/\+$/, "");
    const left = t.startsWith(":");
    const right = t.endsWith(":");
    if (left && right)
      return "center";
    if (right)
      return "right";
    return "left";
  });
}
function buildCells(line, align, inline2) {
  var _a2;
  const cells = [];
  for (const part of splitRow(line)) {
    if (part === "") {
      if (cells.length)
        cells[cells.length - 1].colspan += 1;
      continue;
    }
    const text2 = part.trim();
    const up = text2 === "^^";
    cells.push({
      html: up ? "" : inline2(text2),
      colspan: 1,
      rowspan: 1,
      align: (_a2 = align[cells.length]) != null ? _a2 : "left",
      up
    });
  }
  return cells;
}
function applyRowspan(rows) {
  let prevMap = /* @__PURE__ */ new Map();
  const out = [];
  for (const row of rows) {
    const curMap = /* @__PURE__ */ new Map();
    const visible = [];
    let col = 0;
    for (const cell of row) {
      while (curMap.has(col))
        col += 1;
      if (cell.up) {
        const anchor = prevMap.get(col);
        if (anchor) {
          anchor.rowspan += 1;
          const span = anchor.colspan;
          for (let c = col; c < col + span; c++)
            curMap.set(c, anchor);
          col += span;
          continue;
        }
      }
      visible.push(cell);
      for (let c = col; c < col + cell.colspan; c++)
        curMap.set(c, cell);
      col += cell.colspan;
    }
    out.push(visible);
    prevMap = curMap;
  }
  return out;
}
function renderRow(row, tag) {
  const cells = row.map((cell) => {
    const attrs = [];
    if (cell.colspan > 1)
      attrs.push(`colspan="${cell.colspan}"`);
    if (cell.rowspan > 1)
      attrs.push(`rowspan="${cell.rowspan}"`);
    if (cell.align !== "left")
      attrs.push(`style="text-align:${cell.align}"`);
    const a = attrs.length ? " " + attrs.join(" ") : "";
    return `<${tag}${a}>${cell.html}</${tag}>`;
  });
  return `<tr>${cells.join("")}</tr>`;
}
function isMmdTable(lines) {
  if (lines.some((l) => l.includes("||")))
    return true;
  if (lines.some((l) => l.trim() === "^^" || /(^|\|)\s*\^\^\s*(\||$)/.test(l)))
    return true;
  if (lines.some((l) => !isTableRow(l) && parseTableCaption(l)))
    return true;
  if (lines.some((l) => l.includes("+") && DELIM_RE.test(l)))
    return true;
  for (let i = 1; i < lines.length - 1; i++) {
    if (lines[i].trim() === "" && isTableRow(lines[i - 1]) && isTableRow(lines[i + 1]))
      return true;
  }
  return false;
}
function tableCaption(lines) {
  for (const line of lines) {
    const parsed = parseTableCaption(line);
    if (parsed)
      return parsed.text;
  }
  return null;
}
function renderMmdTable(lines, options = {}) {
  var _a2, _b;
  const inline2 = (_a2 = options.inline) != null ? _a2 : defaultInline;
  const className = (_b = options.className) != null ? _b : "vl-mmd-table";
  const work = lines.slice();
  let caption = null;
  let captionLabel = null;
  for (let i = 0; i < work.length; i++) {
    const parsed = parseTableCaption(work[i]);
    if (!parsed)
      continue;
    caption = parsed.text;
    captionLabel = parsed.label;
    work.splice(i, 1);
    break;
  }
  const delimIdx = work.findIndex((l) => DELIM_RE.test(l));
  if (delimIdx < 1)
    return null;
  const bodyLines = work.slice(delimIdx + 1);
  for (const l of bodyLines) {
    if (l.trim() !== "" && !isTableRow(l))
      return null;
  }
  const align = parseAlignment(work[delimIdx]);
  const header = buildCells(work[delimIdx - 1], align, inline2);
  const groups = [];
  let cur = [];
  for (const l of bodyLines) {
    if (l.trim() === "") {
      if (cur.length)
        groups.push(cur);
      cur = [];
      continue;
    }
    cur.push(l);
  }
  if (cur.length)
    groups.push(cur);
  const bodies = groups.map((g) => applyRowspan(g.map((l) => buildCells(l, align, inline2))));
  const headHtml = renderRow(header, "th");
  const bodyHtml = bodies.map((rows) => `<tbody>${rows.map((r) => renderRow(r, "td")).join("")}</tbody>`).join("");
  const labelAnchor = captionLabel ? `<span class="vl-label" id="${escapeHtml4(captionLabel)}"></span>` : "";
  const cap = caption ? `<caption>${inline2(caption)}${labelAnchor}</caption>` : "";
  return `<table class="${className}">${cap}<thead>${headHtml}</thead>${bodyHtml}</table>`;
}
function findTableBlockRanges(text2) {
  var _a2;
  const lines = text2.split(/\r?\n/);
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    if (!isTableRow(lines[i])) {
      i++;
      continue;
    }
    const startLine = i;
    const block2 = [];
    while (i < lines.length) {
      if (isTableRow(lines[i])) {
        block2.push(lines[i]);
        i++;
        continue;
      }
      if (lines[i].trim() === "") {
        let j = i;
        while (j < lines.length && lines[j].trim() === "")
          j++;
        if (j < lines.length && isTableRow(lines[j]) && !DELIM_RE.test(lines[j]) && !DELIM_RE.test((_a2 = lines[j + 1]) != null ? _a2 : "")) {
          block2.push("");
          i = j;
          continue;
        }
      }
      break;
    }
    if (!block2.some((l) => DELIM_RE.test(l)))
      continue;
    if (i < lines.length && !isTableRow(lines[i]) && parseTableCaption(lines[i])) {
      block2.push(lines[i]);
      i++;
    }
    blocks.push({ lines: block2, startLine, endLine: i - 1 });
  }
  return blocks;
}
function headerCells(lines) {
  var _a2;
  const di = lines.findIndex((l) => DELIM_RE.test(l));
  const headerLine = di > 0 ? lines[di - 1] : (_a2 = lines.find((l) => isTableRow(l))) != null ? _a2 : "";
  return splitRow(headerLine).map((c) => c.trim().replace(/\s+/g, " ").toLowerCase());
}
function normalizeRowText(line) {
  return line.replace(/\s+/g, " ").trim().toLowerCase();
}

// src/render/liveplan.ts
function tableHasVlMarkup(lines) {
  const text2 = lines.join("\n");
  return /\[#\s*[^\]]+?\s*\]/.test(text2) || // ссылка-подпись `[#fig:label]`
  /\{(?:ref|numref|term|doc|cite|index)\}`/.test(text2) || // роли
  /\{\{/.test(text2) || // подстановка `{{ … }}`
  /\{[#.][^}]*\}/.test(text2);
}
function isVLFence(info) {
  return info.startsWith("{") || info === "math";
}
function blankBy(text2, mask) {
  if (!mask.some(Boolean))
    return text2;
  const lines = text2.split(/\r?\n/);
  return lines.map((line, i) => mask[i] ? "" : line).join("\n");
}
function planLiveBlocks(text2, settings, options = {}) {
  var _a2, _b;
  const plans = [];
  const inline2 = (_a2 = options.inline) != null ? _a2 : (t) => t;
  const isEditing2 = (_b = options.isEditing) != null ? _b : () => false;
  const allMask = codeLineMask(text2);
  const vlText = blankBy(text2, codeLineMask(text2, isVLFence));
  const plainText = blankBy(text2, allMask);
  const covered = /* @__PURE__ */ new Set();
  const cover = (startLine, endLine) => {
    for (let ln = startLine + 1; ln <= endLine + 1; ln++)
      covered.add(ln);
  };
  const insideFence = (startLine) => allMask[startLine] === true;
  const add2 = (plan) => {
    if (isEditing2(plan.startLine, plan.endLine))
      return;
    plans.push(plan);
    cover(plan.startLine, plan.endLine);
  };
  if (settings.enableColumns) {
    for (const block2 of parseColumnBlocks(vlText)) {
      if (covered.has(block2.startLine + 1) || insideFence(block2.startLine))
        continue;
      add2({ kind: "columns", startLine: block2.startLine, endLine: block2.endLine, block: block2 });
    }
  }
  if (settings.enableMath) {
    for (const fence2 of parseMathFences(vlText)) {
      if (covered.has(fence2.startLine + 1))
        continue;
      add2({ kind: "math", startLine: fence2.startLine, endLine: fence2.endLine, content: fence2.content });
    }
  }
  if (settings.enableFencedDivs || settings.enableColumns || settings.enablePageBreak) {
    for (const block2 of parseFenceBlocks(vlText)) {
      if (covered.has(block2.startLine + 1) || insideFence(block2.startLine))
        continue;
      if (block2.node.info.classes.includes("grid"))
        continue;
      add2({ kind: "fenced-div", startLine: block2.startLine, endLine: block2.endLine, block: block2 });
    }
  }
  if (settings.enableDirectives) {
    for (const fence2 of parseDirectiveFences(vlText)) {
      if (covered.has(fence2.startLine + 1))
        continue;
      add2({
        kind: "directive",
        startLine: fence2.startLine,
        endLine: fence2.endLine,
        fence: fence2,
        label: constructLabel("directive", { name: fence2.name, arg: fence2.arg })
      });
    }
  }
  if (settings.enableTables) {
    for (const r of findTableBlockRanges(vlText)) {
      if (insideFence(r.startLine))
        continue;
      if (!isMmdTable(r.lines) && !tableHasVlMarkup(r.lines))
        continue;
      let overlaps = false;
      for (let ln = r.startLine + 1; ln <= r.endLine + 1; ln++)
        if (covered.has(ln))
          overlaps = true;
      if (overlaps)
        continue;
      add2({ kind: "table", startLine: r.startLine, endLine: r.endLine, lines: r.lines });
    }
    for (const g of findGridBlocks(vlText, inline2)) {
      if (covered.has(g.startLine + 1) || insideFence(g.startLine))
        continue;
      add2({
        kind: "grid-table",
        startLine: g.startLine,
        endLine: g.endLine,
        html: g.html,
        raw: g.lines.join("\n")
      });
    }
  }
  if (settings.enableDefLists) {
    for (const range of parseDefListRanges(plainText)) {
      if (covered.has(range.startLine + 1))
        continue;
      add2({ kind: "def-list", startLine: range.startLine, endLine: range.endLine, range });
    }
  }
  if (settings.enablePageBreak) {
    const lines = text2.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (covered.has(i + 1) || allMask[i])
        continue;
      if (!/^\/\/\/$/.test(lines[i].trimEnd()))
        continue;
      add2({ kind: "page-break", startLine: i, endLine: i });
    }
  }
  return plans;
}

// src/render/subst.ts
function filterText(value) {
  return value.replace(/```[^\n]*\n?/g, "").replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s{0,3}#{1,6}\s+/gm, "").replace(/^\s{0,3}>\s?/gm, "").replace(/^\s*[-*+]\s+/gm, "").replace(/^\s*\d+\.\s+/gm, "").replace(/^\s*([-*_])\1{2,}\s*$/gm, "").replace(/(\*\*|__)(.+?)\1/gs, "$2").replace(/(\*|_)(.+?)\1/gs, "$2").replace(/`([^`]+)`/g, "$1").replace(/\{#?[^}]*\}/g, "").trim();
}
function filterEscape(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function applyFilter(value, filter) {
  switch (filter.toLowerCase()) {
    case "upper":
      return value.toUpperCase();
    case "lower":
      return value.toLowerCase();
    case "title":
      return value.replace(/(^|\s)(\S)/g, (_m, sp, ch) => sp + ch.toUpperCase());
    case "capitalize":
      return value.charAt(0).toUpperCase() + value.slice(1);
    case "trim":
      return value.trim();
    case "text":
      return filterText(value);
    case "escape":
      return filterEscape(value);
    default:
      return value;
  }
}
var SNIPPET_CALL_RE = /\{\{\s*snippet\(\s*["']([A-Za-z0-9_.:-]+)["']\s*\)\s*\}\}/g;
var SUBST_RE = /\{\{\s*([\p{L}\p{N}_.-]+)(?:\s*\|\s*([\w.-]+))?\s*\}\}/gu;
function parseDefines(text2) {
  const out = {};
  for (const line of (text2 != null ? text2 : "").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#"))
      continue;
    const m = /^([\w.-]+)\s*=\s*(.*)$/.exec(t);
    if (m)
      out[m[1]] = m[2].trim();
  }
  return out;
}
function stringValue(value) {
  if (typeof value === "string")
    return value;
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint")
    return String(value);
  return "";
}
function resolveSubstitutions(text2, ctx, opts = {}) {
  let out = text2;
  if (opts.snippet && out.includes("snippet(")) {
    out = out.replace(SNIPPET_CALL_RE, (whole, name) => {
      var _a2;
      return (_a2 = opts.snippet(name)) != null ? _a2 : whole;
    });
  }
  return out.replace(SUBST_RE, (whole, rawKey, filter) => {
    const value = lookupVar(ctx, rawKey);
    if (value == null || typeof value === "object" || typeof value === "function")
      return whole;
    const str = stringValue(value);
    return filter ? applyFilter(str, filter) : str;
  });
}

// src/render/xref.ts
var DECL_RE = /\{#([a-zA-Z]+):([^}\s]+)\}/g;
var DECL_REPL = /\{#([a-zA-Z]+):([^}\s]+)\}/g;
var LINE_LABEL_RE = /^\s*\(([\p{L}][\p{L}\p{N}_.:-]*)\)=\s*$/u;
var REF_RE = /\[#\s*([^\]]+?)\s*\]/g;
function resolveLabel(labels, key) {
  var _a2;
  const direct = labels.get(key);
  if (direct)
    return direct;
  const m = /^([A-Za-z]+):(.+)$/.exec(key);
  if (m) {
    return (_a2 = labels.get(`${m[1]}-${m[2]}`)) != null ? _a2 : labels.get(m[2]);
  }
  return void 0;
}
function xrefText(kind, num) {
  switch (kind) {
    case "fig":
      return `рис. ${num}`;
    case "tbl":
      return `табл. ${num}`;
    case "eq":
      return `(${num})`;
    case "lst":
      return `листинг ${num}`;
    case "app":
      return `прил. ${num}`;
    case "sec":
      return `разд. ${num}`;
    default:
      return String(num);
  }
}
var DIR_KIND = {
  figure: "fig",
  image: "fig",
  table: "tbl",
  "list-table": "tbl",
  "code-block": "lst",
  code: "lst"
};
var DIR_OPEN_RE2 = /^\s*(?:`{3,}|~{3,})\{(figure|image|table|list-table|code-block|code)\}(?:[ \t]|$)/;
var FENCE_CLOSE_RE3 = /^\s*(?:`{3,}|~{3,})\s*$/;
function unwrapBracketTags(root) {
  var _a2, _b, _c;
  let merged = 0;
  for (const tag of Array.from(root.querySelectorAll("a.tag, span.tag, .cm-tag"))) {
    const prev = tag.previousSibling;
    const next = tag.nextSibling;
    if (!prev || prev.nodeType !== 3 || !((_a2 = prev.nodeValue) != null ? _a2 : "").endsWith("["))
      continue;
    if (!next || next.nodeType !== 3)
      continue;
    const name = ((_b = tag.textContent) != null ? _b : "").replace(/^#/, "");
    if (!name)
      continue;
    const rest = (_c = next.nodeValue) != null ? _c : "";
    const close = rest.indexOf("]");
    if (close === -1 || close > 60)
      continue;
    const tail = rest.slice(0, close);
    if (tail && !tail.startsWith(":"))
      continue;
    if (!/^#?[A-Za-z]+:/.test(`#${name}${tail}`))
      continue;
    prev.nodeValue = `${prev.nodeValue}#${name}${tail}]`;
    next.nodeValue = rest.slice(close + 1);
    tag.remove();
    merged++;
  }
  return merged;
}
function collectLabels(noteText, withLines = false) {
  const map2 = /* @__PURE__ */ new Map();
  const counts = /* @__PURE__ */ new Map();
  const add2 = (kind, keys, line) => {
    var _a2;
    if (!keys.length || keys.some((k) => map2.has(k)))
      return;
    const n = ((_a2 = counts.get(kind)) != null ? _a2 : 0) + 1;
    counts.set(kind, n);
    const info = withLines ? { kind, num: n, line } : { kind, num: n };
    for (const k of keys)
      map2.set(k, info);
  };
  const lines = noteText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let m;
    DECL_RE.lastIndex = 0;
    while (m = DECL_RE.exec(line))
      add2(m[1], [`${m[1]}:${m[2]}`], i);
    const lm = LINE_LABEL_RE.exec(line);
    if (lm)
      add2("sec", [lm[1]], i);
    const dm = DIR_OPEN_RE2.exec(line);
    if (dm) {
      const kind = DIR_KIND[dm[1]];
      for (let j = i + 1; j < lines.length; j++) {
        if (FENCE_CLOSE_RE3.test(lines[j]))
          break;
        const nm = /^\s*:name:\s*(\S+)/.exec(lines[j]);
        if (nm) {
          add2(kind, [nm[1], `${kind}:${nm[1]}`], i);
          break;
        }
      }
    }
  }
  return map2;
}
function applyXrefs(root, labels) {
  eachTextNode(root, (node) => {
    var _a2, _b;
    const original = (_a2 = node.nodeValue) != null ? _a2 : "";
    if (!original.includes("[#") && !original.includes("{#"))
      return;
    let html = escapeHtml(original).replace(REF_RE, (_m, raw) => {
      const label = raw.replace(/\s+/g, "");
      const info = resolveLabel(labels, label);
      const text2 = info ? xrefText(info.kind, info.num) : label;
      const cls = info ? "vl-xref" : "vl-xref vl-xref-missing";
      return `<a class="${cls}" href="#${label}">${text2}</a>`;
    });
    html = html.replace(
      DECL_REPL,
      (_m, kind, name) => `<span class="vl-label" id="${kind}:${name}"></span>`
    );
    if (html !== escapeHtml(original)) {
      replaceTextWithHtml((_b = node.ownerDocument) != null ? _b : node, node, html);
    }
  });
}

// src/render/livepreview.ts
var CHIP_RE2 = /\{\{[^{}]*\}\}/g;
var CHIP_ALIAS_RE = /\{(?:page|pages|title|chapter|section|date|time|name)\}/g;
var ATTR_RE = /\{[#.][^}]*\}|\{-\}/g;
var BLOCKREF_RE = /\s\^[\p{L}\p{N}][\p{L}\p{N}-]*\s*$/u;
var FENCE_RE = /^(:{3,})(\s.*)?$/;
var CODE_FENCE_RE = /^\s*(`{3,}|~{3,})/;
var XREF_RE = /\[#\s*([^\]]+?)\s*\]/g;
var DATA_URI_RE = /!\[([^\]]*)\]\((data:image\/[^)\n]+)\)/g;
var ROLE_RE = /\{(ref|numref|term|doc|cite|index)\}`([^`\n]+)`/g;
var BlockWidget = class extends import_view.WidgetType {
  constructor(opts) {
    super();
    this.opts = opts;
  }
  eq(other) {
    return other.opts.from === this.opts.from && other.opts.label === this.opts.label && other.opts.signature === this.opts.signature;
  }
  toDOM(view) {
    const doc = view.dom.ownerDocument;
    const wrapper = doc.createElement("div");
    wrapper.className = "vl-block";
    const edit = doc.createElement("button");
    edit.type = "button";
    edit.className = "vl-block-edit";
    edit.textContent = this.opts.label;
    edit.setAttribute("aria-label", `Перейти к исходнику: ${this.opts.label}`);
    edit.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      view.dispatch({ selection: { anchor: this.opts.from }, scrollIntoView: true });
      view.focus();
    });
    const content = doc.createElement("div");
    content.className = "markdown-rendered vl-block-content";
    wrapper.append(edit, content);
    if (this.opts.interactive) {
      content.addEventListener("click", (ev) => {
        var _a2, _b, _c, _d, _e, _f, _g, _h;
        const target = ev.target;
        const link2 = (_a2 = target == null ? void 0 : target.closest) == null ? void 0 : _a2.call(target, "a[href^='#'], a.vl-xref");
        const href = (_b = link2 == null ? void 0 : link2.getAttribute("href")) != null ? _b : "";
        const label = href.startsWith("#") ? href.slice(1) : "";
        if (label) {
          ev.preventDefault();
          ev.stopPropagation();
          this.jump(view, (_e = (_d = (_c = this.opts).resolveLabelLine) == null ? void 0 : _d.call(_c, label)) != null ? _e : null);
          return;
        }
        if ((_f = target == null ? void 0 : target.closest) == null ? void 0 : _f.call(target, "a, button, input, textarea, select, [contenteditable]"))
          return;
        const selection = (_h = (_g = content.ownerDocument).getSelection) == null ? void 0 : _h.call(_g);
        if (selection && !selection.isCollapsed)
          return;
        ev.preventDefault();
        ev.stopPropagation();
        view.dispatch({ selection: { anchor: this.opts.from }, scrollIntoView: true });
        view.focus();
      });
    }
    try {
      const result = this.opts.fill(content, view);
      if (result && typeof result.then === "function") {
        void result.then(() => view.requestMeasure()).catch((e) => console.error("vl-markdown: блок не отрендерился", e));
      }
    } catch (e) {
      console.error("vl-markdown: блок не отрендерился", e);
    }
    return wrapper;
  }
  /** Переход к строке объявления метки (или в исходник блока, если её нет). */
  jump(view, line) {
    const lines = view.state.doc.lines;
    const pos = line == null ? this.opts.from : view.state.doc.line(Math.min(Math.max(line, 0) + 1, lines)).from;
    view.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
    view.focus();
  }
  ignoreEvent() {
    var _a2;
    return (_a2 = this.opts.interactive) != null ? _a2 : false;
  }
  destroy() {
    var _a2, _b;
    (_b = (_a2 = this.opts).teardown) == null ? void 0 : _b.call(_a2);
  }
};
function pageBreakWidget(from) {
  return new BlockWidget({
    from,
    label: constructLabel("page-break"),
    signature: "page-break",
    fill: (content) => {
      const div = content.ownerDocument.createElement("div");
      div.className = "vl-pagebreak";
      div.textContent = "разрыв страницы";
      content.appendChild(div);
    }
  });
}
function mathWidget(from, source) {
  return new BlockWidget({
    from,
    label: constructLabel("math"),
    signature: `math:${source}`,
    fill: (content) => {
      content.classList.add("vl-lp-math");
      try {
        content.appendChild((0, import_obsidian4.renderMath)(source, true));
      } catch (e) {
        const pre = content.ownerDocument.createElement("pre");
        pre.textContent = source;
        content.appendChild(pre);
      }
    }
  });
}
function roleHandlers(labels) {
  const make = (role) => (target, doc) => htmlFragment(doc, roleInline(role, target, labels).html);
  return {
    ref: make("ref"),
    numref: make("numref"),
    term: make("term"),
    doc: make("doc"),
    cite: make("cite"),
    index: make("index")
  };
}
async function fillCells(content, cells, plugin, base2, labels, options = {}) {
  var _a2;
  const app = plugin.app;
  const component = new import_obsidian4.Component();
  plugin.addChild(component);
  const roles = roleHandlers(labels);
  for (const placeholder of Array.from(content.querySelectorAll("[data-vl-cell]"))) {
    const index = Number(placeholder.getAttribute("data-vl-cell"));
    const text2 = (_a2 = cells[index]) != null ? _a2 : "";
    const holder = placeholder.ownerDocument.createElement("span");
    placeholder.replaceWith(holder);
    if (!text2.trim())
      continue;
    try {
      await import_obsidian4.MarkdownRenderer.render(app, text2, holder, base2.sourcePath, component);
    } catch (e) {
      holder.textContent = text2;
      continue;
    }
    const only = holder.children.length === 1 ? holder.firstElementChild : null;
    if (options.unwrapParagraph && (only == null ? void 0 : only.tagName) === "P") {
      holder.replaceChildren(...Array.from(only.childNodes));
    }
    unwrapBracketTags(holder);
    applyXrefs(holder, labels);
    applyRoles(holder, roles);
    applyChips(holder);
  }
}
function tableWidget(from, lines, plugin, base2, labels) {
  var _a2;
  const cells = [];
  const html = (_a2 = renderMmdTable(lines, {
    inline: (t) => {
      cells.push(t);
      return `<span data-vl-cell="${cells.length - 1}"></span>`;
    }
  })) != null ? _a2 : lines.join("\n");
  return new BlockWidget({
    from,
    label: constructLabel("table", { caption: tableCaption(lines) }),
    signature: `table:${lines.join("\n")}`,
    // Ссылки внутри ячеек должны кликаться, поэтому блок интерактивный.
    interactive: true,
    resolveLabelLine: (label) => {
      var _a3, _b;
      return (_b = (_a3 = resolveLabel(labels, label)) == null ? void 0 : _a3.line) != null ? _b : null;
    },
    fill: (content) => {
      content.classList.add("vl-lp-table");
      content.appendChild(htmlFragment(content.ownerDocument, html));
      return fillCells(content, cells, plugin, base2, labels, { unwrapParagraph: true });
    }
  });
}
function gridTableWidget(from, html, raw) {
  return new BlockWidget({
    from,
    label: constructLabel("grid-table"),
    signature: `grid-table:${raw}`,
    fill: (content) => {
      content.classList.add("vl-lp-table");
      content.appendChild(htmlFragment(content.ownerDocument, html));
    }
  });
}
function columnsWidget(from, block2, plugin, base2, labels) {
  const cells = block2.items.map((item) => item.markdown);
  return new BlockWidget({
    from,
    label: constructLabel("columns", { cols: block2.cols }),
    signature: `columns:${JSON.stringify(block2)}`,
    interactive: true,
    resolveLabelLine: (label) => {
      var _a2, _b;
      return (_b = (_a2 = resolveLabel(labels, label)) == null ? void 0 : _a2.line) != null ? _b : null;
    },
    fill: (content) => {
      content.classList.add("vl-lp-columns");
      const doc = content.ownerDocument;
      const grid = doc.createElement("div");
      grid.className = "vl-grid";
      grid.style.setProperty("--vl-cols", String(block2.cols));
      cells.forEach((_, index) => {
        const cell = doc.createElement("div");
        cell.className = "vl-grid-item";
        const holder = doc.createElement("div");
        holder.setAttribute("data-vl-cell", String(index));
        cell.appendChild(holder);
        grid.appendChild(cell);
      });
      content.appendChild(grid);
      return fillCells(content, cells, plugin, base2, labels);
    }
  });
}
function fencedDivWidget(from, block2, md) {
  const info = block2.node.info;
  const isPageBreak = info.classes.includes("page-break");
  return new BlockWidget({
    from,
    label: isPageBreak ? constructLabel("page-break-alias") : constructLabel("fenced-div", { classes: info.classes, id: info.id }),
    signature: `fenced-div:${JSON.stringify(block2.node)}`,
    fill: (content) => {
      const doc = content.ownerDocument;
      for (const node of renderFenceNode(doc, block2.node, md))
        content.appendChild(node);
    }
  });
}
function defListWidget(from, range, md) {
  return new BlockWidget({
    from,
    label: constructLabel("def-list"),
    signature: `def-list:${range.term}\0${range.defs.join("\0")}`,
    fill: (content) => {
      const doc = content.ownerDocument;
      const dl = doc.createElement("dl");
      dl.className = "vl-deflist";
      const dt = doc.createElement("dt");
      dt.appendChild(htmlFragment(doc, renderInline(md, range.term)));
      dl.appendChild(dt);
      for (const def of range.defs) {
        const dd = doc.createElement("dd");
        dd.appendChild(htmlFragment(doc, renderInline(md, def)));
        dl.appendChild(dd);
      }
      content.appendChild(dl);
    }
  });
}
function directiveWidget(plugin, req, base2, from) {
  let component = null;
  return new BlockWidget({
    from,
    label: constructLabel("directive", { name: req.name, arg: req.arg }),
    signature: `directive:${JSON.stringify(req)}|${base2.sourcePath}|${base2.envKey}|${req.name === "index" ? base2.termsKey : ""}`,
    // Содержимое директивы интерактивно (ссылки, чекбоксы), правка — по подписи.
    interactive: true,
    fill: (content) => {
      const app = plugin.app;
      const child = new import_obsidian4.Component();
      plugin.addChild(child);
      component = child;
      const ctx = {
        app,
        component: child,
        sourcePath: base2.sourcePath,
        readFile: (name) => readEmbed(app, name, base2.sourcePath),
        mode: "live",
        env: base2.env,
        noteText: base2.noteText,
        citedKeys: base2.citedKeys,
        cslStyle: base2.cslStyle,
        bibPath: base2.bibPath
      };
      return renderDirective(ctx, req, content);
    },
    teardown: () => {
      if (component)
        plugin.removeChild(component);
      component = null;
    }
  });
}
var DataUriImageWidget = class extends import_view.WidgetType {
  constructor(alt, src, readFile) {
    super();
    this.alt = alt;
    this.src = src;
    this.readFile = readFile;
  }
  eq(other) {
    return other.src === this.src && other.alt === this.alt;
  }
  toDOM(view) {
    const img = view.dom.ownerDocument.createElement("img");
    img.className = "vl-lp-image";
    img.setAttribute("alt", this.alt);
    void resolveDataUriInline(this.src, this.readFile).then((url) => {
      if (url)
        img.setAttribute("src", url);
      view.requestMeasure();
    }).catch(() => {
    });
    return img;
  }
  ignoreEvent() {
    return false;
  }
};
var InlineWidget = class extends import_view.WidgetType {
  constructor(html, from, targetLine) {
    super();
    this.html = html;
    this.from = from;
    this.targetLine = targetLine;
  }
  eq(other) {
    return other.html === this.html && other.from === this.from && other.targetLine === this.targetLine;
  }
  toDOM(view) {
    const doc = view.dom.ownerDocument;
    const holder = doc.createElement("span");
    holder.className = "vl-lp-inline vl-lp-link";
    holder.appendChild(htmlFragment(doc, this.html));
    holder.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const docLines = view.state.doc.lines;
      const pos = this.targetLine == null ? this.from : view.state.doc.line(Math.min(Math.max(this.targetLine, 0) + 1, docLines)).from;
      view.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
      view.focus();
    });
    return holder;
  }
  // События виджета обрабатываем сами: переход по ссылке.
  ignoreEvent() {
    return true;
  }
};
function isEditing(state, from, to) {
  return state.selection.ranges.some((r) => r.from <= to && r.to >= from);
}
function roleInline(role, target, labels) {
  var _a2;
  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  const display = (m ? m[1].trim() || m[2].trim() : target).trim();
  const value = (m ? m[2].trim() : target).trim();
  switch (role) {
    case "ref":
    case "numref": {
      const info = resolveLabel(labels, value);
      const text2 = info ? xrefText(info.kind, info.num) : display;
      return {
        html: `<a class="vl-xref${info ? "" : " vl-xref-missing"}">${escapeHtml(text2)}</a>`,
        line: (_a2 = info == null ? void 0 : info.line) != null ? _a2 : null
      };
    }
    case "term":
      return { html: `<span class="vl-term" data-term="${escapeHtml(value)}">${escapeHtml(display)}</span>`, line: null };
    case "doc":
      return { html: `<span class="vl-doc" data-doc="${escapeHtml(value)}">${escapeHtml(display)}</span>`, line: null };
    case "cite":
      return { html: `<cite class="vl-cite" data-cite-key="${escapeHtml(value)}">${escapeHtml(display)}</cite>`, line: null };
    case "index":
      return {
        html: `<span class="vl-index-mark" id="vlidx-${escapeHtml(indexSlug(value))}" data-term="${escapeHtml(value)}">${escapeHtml(display)}</span>`,
        line: null
      };
    default:
      return { html: escapeHtml(display), line: null };
  }
}
function buildBase(state, plugin, text2) {
  var _a2, _b, _c, _d;
  const file = (_b = (_a2 = state.field(import_obsidian4.editorInfoField, false)) == null ? void 0 : _a2.file) != null ? _b : null;
  const sourcePath = (_c = file == null ? void 0 : file.path) != null ? _c : "";
  const env = {};
  if (file) {
    const fm = (_d = plugin.app.metadataCache.getFileCache(file)) == null ? void 0 : _d.frontmatter;
    if (fm) {
      for (const [k, v] of Object.entries(fm))
        env[k] = v;
      if (fm.defines && typeof fm.defines === "object")
        Object.assign(env, fm.defines);
    }
  }
  Object.assign(env, parseDefines(plugin.settings.defines));
  return {
    sourcePath,
    env,
    envKey: JSON.stringify(env),
    noteText: text2,
    termsKey: collectIndexTerms(text2).map((t) => t.term).join("\0"),
    citedKeys: collectCitedKeys(text2),
    cslStyle: plugin.settings.cslStyle,
    bibPath: plugin.settings.bibPath
  };
}
function widgetFor(plan, plugin, base2, md, from, labels) {
  switch (plan.kind) {
    case "columns":
      return columnsWidget(from, plan.block, plugin, base2, labels);
    case "math":
      return mathWidget(from, plan.content);
    case "fenced-div":
      return fencedDivWidget(from, plan.block, md);
    case "directive": {
      const req = {
        name: plan.fence.name,
        arg: plan.fence.arg,
        options: plan.fence.options,
        body: plan.fence.body
      };
      return directiveWidget(plugin, req, base2, from);
    }
    case "table":
      return tableWidget(from, plan.lines, plugin, base2, labels);
    case "grid-table":
      return gridTableWidget(from, plan.html, plan.raw);
    case "def-list":
      return defListWidget(from, plan.range, md);
    case "page-break":
      return pageBreakWidget(from);
  }
}
var parsedNote = null;
function parseNote(state, plugin, md, text2) {
  var _a2, _b, _c;
  const file = (_b = (_a2 = state.field(import_obsidian4.editorInfoField, false)) == null ? void 0 : _a2.file) != null ? _b : null;
  const key = `${(_c = file == null ? void 0 : file.path) != null ? _c : ""}\0${JSON.stringify(plugin.settings)}\0${text2}`;
  if ((parsedNote == null ? void 0 : parsedNote.key) === key)
    return parsedNote;
  const base2 = buildBase(state, plugin, text2);
  parsedNote = {
    key,
    base: base2,
    // `true` — метки с номерами строк: нужны для перехода по ссылке.
    labels: plugin.settings.enableXrefs ? collectLabels(text2, true) : /* @__PURE__ */ new Map(),
    plans: planLiveBlocks(text2, plugin.settings, { inline: (t) => renderInline(md, t) })
  };
  return parsedNote;
}
function build(state, plugin, md) {
  var _a2;
  const ranges = [];
  if (!state.field(import_obsidian4.editorLivePreviewField, false))
    return import_view.Decoration.set(ranges, true);
  const s = plugin.settings;
  const doc = state.doc;
  const text2 = doc.toString();
  const { base: base2, labels, plans } = parseNote(state, plugin, md, text2);
  const covered = /* @__PURE__ */ new Set();
  for (const plan of plans) {
    const from = doc.line(plan.startLine + 1).from;
    const to = doc.line(plan.endLine + 1).to;
    if (isEditing(state, from, to))
      continue;
    ranges.push(
      import_view.Decoration.replace({ block: true, widget: widgetFor(plan, plugin, base2, md, from, labels) }).range(
        from,
        to
      )
    );
    for (let ln = plan.startLine + 1; ln <= plan.endLine + 1; ln++)
      covered.add(ln);
  }
  let inCode = false;
  for (let i = 1; i <= doc.lines; i++) {
    if (covered.has(i))
      continue;
    const line = doc.line(i);
    const t = line.text;
    if (CODE_FENCE_RE.test(t)) {
      inCode = !inCode;
      continue;
    }
    if (inCode)
      continue;
    const editing = isEditing(state, line.from, line.to);
    const codeSpans = inlineCodeRanges(t);
    const insideCode = (pos, len) => codeSpans.some(([a, b]) => pos < b && pos + len > a);
    if (!editing && FENCE_RE.test(t)) {
      ranges.push(import_view.Decoration.mark({ class: "vl-cm-fence" }).range(line.from, line.to));
    }
    if (s.enableXrefs && !editing) {
      ATTR_RE.lastIndex = 0;
      let m;
      while (m = ATTR_RE.exec(t)) {
        if (insideCode(m.index, m[0].length))
          continue;
        ranges.push(
          import_view.Decoration.mark({ class: "vl-cm-attr" }).range(line.from + m.index, line.from + m.index + m[0].length)
        );
      }
      const ref = BLOCKREF_RE.exec(t);
      if (ref && !insideCode(ref.index, t.length - ref.index)) {
        ranges.push(import_view.Decoration.mark({ class: "vl-cm-attr" }).range(line.from + ref.index, line.from + t.length));
      }
    }
    if (!editing) {
      CHIP_RE2.lastIndex = 0;
      let c;
      while (c = CHIP_RE2.exec(t)) {
        if (insideCode(c.index, c[0].length))
          continue;
        ranges.push(
          import_view.Decoration.mark({ class: "vl-cm-chip" }).range(line.from + c.index, line.from + c.index + c[0].length)
        );
      }
      CHIP_ALIAS_RE.lastIndex = 0;
      while (c = CHIP_ALIAS_RE.exec(t)) {
        if (insideCode(c.index, c[0].length))
          continue;
        ranges.push(
          import_view.Decoration.mark({ class: "vl-cm-chip" }).range(line.from + c.index, line.from + c.index + c[0].length)
        );
      }
      DATA_URI_RE.lastIndex = 0;
      let du;
      while (du = DATA_URI_RE.exec(t)) {
        if (insideCode(du.index, du[0].length))
          continue;
        ranges.push(
          import_view.Decoration.replace({
            widget: new DataUriImageWidget(
              du[1],
              du[2],
              (name) => readEmbed(plugin.app, name, base2.sourcePath)
            )
          }).range(line.from + du.index, line.from + du.index + du[0].length)
        );
      }
      if (s.enableXrefs) {
        XREF_RE.lastIndex = 0;
        let x;
        while (x = XREF_RE.exec(t)) {
          if (insideCode(x.index, x[0].length))
            continue;
          const key = x[1].replace(/\s+/g, "");
          const info = resolveLabel(labels, key);
          const text3 = info ? xrefText(info.kind, info.num) : key;
          const html = `<a class="vl-xref${info ? "" : " vl-xref-missing"}">${escapeHtml(text3)}</a>`;
          ranges.push(
            import_view.Decoration.replace({
              widget: new InlineWidget(html, line.from + x.index, (_a2 = info == null ? void 0 : info.line) != null ? _a2 : null)
            }).range(line.from + x.index, line.from + x.index + x[0].length)
          );
        }
        ROLE_RE.lastIndex = 0;
        let r;
        while (r = ROLE_RE.exec(t)) {
          if (t[r.index - 1] === "`" || insideCode(r.index, r[0].length))
            continue;
          const rendered = roleInline(r[1], r[2], labels);
          ranges.push(
            import_view.Decoration.replace({
              widget: new InlineWidget(rendered.html, line.from + r.index, rendered.line)
            }).range(line.from + r.index, line.from + r.index + r[0].length)
          );
        }
      }
    }
  }
  return import_view.Decoration.set(ranges, true);
}
function livePreviewExtension(plugin) {
  const md = createVLMarkdown();
  const field = import_state.StateField.define({
    create: (state) => build(state, plugin, md),
    update: (value, tr) => tr.docChanged || tr.selection || tr.reconfigured ? build(tr.state, plugin, md) : value,
    // highest — чтобы виджеты таблиц перекрывали нативный рендер Obsidian.
    provide: (f) => import_state.Prec.highest(import_view.EditorView.decorations.from(f))
  });
  return [field, scrollPreserveExtension()];
}
function scrollPreserveExtension() {
  return import_view.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.snapshot = null;
        var _a2;
        this.live = (_a2 = view.state.field(import_obsidian4.editorLivePreviewField, false)) != null ? _a2 : false;
      }
      update(u) {
        var _a2;
        try {
          this.snapshot = u.view.scrollSnapshot();
        } catch (e) {
          this.snapshot = null;
        }
        const live = (_a2 = u.state.field(import_obsidian4.editorLivePreviewField, false)) != null ? _a2 : false;
        if (live === this.live)
          return;
        this.live = live;
        const snap = this.snapshot;
        if (!snap)
          return;
        const view = u.view;
        window.requestAnimationFrame(() => {
          try {
            view.dispatch({ effects: snap });
          } catch (e) {
          }
        });
      }
    }
  );
}

// src/reading.ts
var import_obsidian5 = require("obsidian");

// src/render/attributes.ts
var HEADING = /* @__PURE__ */ new Set(["H1", "H2", "H3", "H4", "H5", "H6"]);
var BLOCK = /* @__PURE__ */ new Set(["P", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "DIV", "TD", "TH"]);
function closestHeading(el) {
  var _a2;
  let cur = el;
  while (cur) {
    if (HEADING.has(((_a2 = cur.tagName) != null ? _a2 : "").toUpperCase()))
      return cur;
    cur = cur.parentElement;
  }
  return null;
}
function applyInlineAttributes(root) {
  const doc = ownerDoc(root);
  eachTextNode(root, (node) => {
    var _a2, _b;
    const data = (_a2 = node.nodeValue) != null ? _a2 : "";
    if (!/[{}^]/.test(data))
      return;
    const parent = node.parentElement;
    const heading2 = closestHeading(parent);
    let html = escapeHtml(data);
    const before = html;
    let headingId = null;
    html = html.replace(/\{#([\p{L}\p{N}_-]+)[^}:]*\}/gu, (_m, id) => {
      if (heading2) {
        headingId = id;
        return "";
      }
      return `<span class="vl-label" id="${id}"></span>`;
    });
    html = html.replace(/\{[.#][^}:]*\}/g, "").replace(/\{-\}/g, "");
    let blockId = null;
    const ref = /\s\^([\p{L}\p{N}][\p{L}\p{N}-]*)\s*$/u.exec(html);
    if (ref && parent && BLOCK.has(((_b = parent.tagName) != null ? _b : "").toUpperCase())) {
      blockId = ref[1];
      html = html.slice(0, ref.index);
    }
    if (headingId && heading2)
      heading2.id = headingId;
    if (blockId && parent)
      parent.id = parent.id || blockId;
    if (html !== before)
      replaceTextWithHtml(doc, node, html);
  });
}

// src/render/refs.ts
function termNode(target, doc) {
  const { label, value } = splitRoleTarget(target);
  return makeEl(doc, "span", { class: "vl-term", "data-term": value }, label);
}
function docNode(target, doc) {
  const { label, value } = splitRoleTarget(target);
  return makeEl(doc, "span", { class: "vl-doc", "data-doc": value, title: `документ: ${value}` }, label);
}

// src/render/embeds.ts
function parseBlockEmbedTarget(raw) {
  const target = (raw != null ? raw : "").trim();
  if (!target)
    return null;
  const m = /^(.*?)#\^(.+)$/.exec(target);
  if (!m)
    return null;
  const note = m[1].trim();
  const id = m[2].trim();
  if (!id)
    return null;
  return { note, id };
}
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function findBlockByRef(text2, id) {
  if (!id)
    return null;
  const lines = text2.split(/\r?\n/);
  const marker = new RegExp(`\\s*\\^${escapeRe(id)}\\s*$`);
  for (let i = 0; i < lines.length; i++) {
    if (!marker.test(lines[i]))
      continue;
    let start = i;
    let end = i;
    while (start > 0 && lines[start - 1].trim() !== "")
      start--;
    while (end + 1 < lines.length && lines[end + 1].trim() !== "")
      end++;
    const block2 = lines.slice(start, end + 1).join("\n").replace(marker, "");
    return block2.trim() ? block2 : null;
  }
  return null;
}
function looksUnresolved(node) {
  var _a2;
  if (node.classList.contains("is-unresolved"))
    return true;
  return /Не удалось найти|not found/i.test((_a2 = node.textContent) != null ? _a2 : "");
}

// src/reading.ts
var norm = (s) => (s != null ? s : "").replace(/\s+/g, " ").trim();
var clip2 = (s, n = 80) => norm(s).slice(0, n);
function xrefRoleNode(target, labels, doc) {
  const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(target);
  const value = m ? m[2].trim() : target;
  const info = resolveLabel(labels, value);
  const text2 = info ? xrefText(info.kind, info.num) : value;
  const cls = info ? "vl-xref" : "vl-xref vl-xref-missing";
  return makeEl(doc, "a", { class: cls, href: `#${value}` }, text2);
}
function tableHeader(table2) {
  const row = table2.querySelector("tr");
  if (!row)
    return [];
  return Array.from(row.querySelectorAll("th, td")).map(
    (c) => norm(c.textContent).toLowerCase()
  );
}
function applyMathFences(el) {
  var _a2;
  for (const pre of queryAll(el, "pre")) {
    const code2 = pre.querySelector("code");
    if (!code2)
      continue;
    const isMath = Array.from(code2.classList).some(
      (c) => c === "language-math" || c === "language-{math}"
    );
    if (!isMath)
      continue;
    try {
      pre.replaceWith((0, import_obsidian5.renderMath)((_a2 = code2.textContent) != null ? _a2 : "", true));
    } catch (e) {
      console.error("vl-markdown: не удалось отрендерить ```math", e);
    }
  }
}
function sourceExpectsWork(sectionText) {
  return /^\s*\S[^\n]*\n\s*:(?!:)/m.test(sectionText) || // список определений
  /%%.*%%/.test(sectionText) || // комментарий (Obsidian его вырезает)
  /\[#[^\]\s]+\]/.test(sectionText) || // ссылка-подпись `[#fig:label]`
  /\$\$[\s\S]*?\{#[\w:.-]+\}/.test(sectionText);
}
function hasOwnMarkup(el) {
  return Boolean(
    el.querySelector(
      "dl.vl-deflist, .vl-xref, .vl-label, .vl-chip, .vl-term, .vl-doc, .vl-index-list, table.vl-mmd-table, .vl-pagebreak, .vl-fenced, .vl-grid, .vl-source-directive, .vl-block-embed, .vl-figure"
    )
  );
}
function applyMmdTables(el, ctx, md) {
  var _a2, _b;
  const info = ctx.getSectionInfo(el);
  if (!info)
    return;
  const doc = el.ownerDocument;
  const ranges = findTableBlockRanges(info.text).filter((r) => isMmdTable(r.lines));
  const tables = queryAll(el, "table");
  const used = /* @__PURE__ */ new Set();
  for (const r of ranges) {
    const want = headerCells(r.lines).join("|");
    if (!want)
      continue;
    let primary = null;
    for (const table2 of tables) {
      if (used.has(table2))
        continue;
      if (tableHeader(table2).join("|") !== want)
        continue;
      used.add(table2);
      if (!primary)
        primary = table2;
      else
        table2.remove();
    }
    if (!primary) {
      replaceUnrenderedTable(el, doc, r, md);
      continue;
    }
    const html = renderMmdTable(r.lines, { inline: (t) => renderInline(md, t) });
    if (!html)
      continue;
    const holder = doc.createElement("div");
    holder.appendChild(htmlFragment(doc, html));
    const newTable = holder.firstElementChild;
    if (!newTable)
      continue;
    const next = primary.nextElementSibling;
    if (next && next.tagName === "P" && parseTableCaption((_a2 = next.textContent) != null ? _a2 : "")) {
      next.remove();
    }
    primary.replaceWith(newTable);
    const delim = r.lines.findIndex((l) => /^\s*\|?\s*:?-+:?/.test(l));
    const cont = r.lines.slice(delim + 1).filter((l) => isTableRow(l));
    for (const line of cont) {
      const want2 = normalizeRowText(line);
      const cells = line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim().toLowerCase());
      let sib = newTable.nextElementSibling;
      while (sib) {
        const nxt = sib.nextElementSibling;
        if (sib.tagName === "P" && normalizeRowText((_b = sib.textContent) != null ? _b : "") === want2)
          sib.remove();
        else if (sib.tagName === "TABLE" && tableHeader(sib).join("|") === cells.join("|"))
          sib.remove();
        sib = nxt;
      }
    }
  }
}
function replaceUnrenderedTable(el, doc, r, md) {
  var _a2;
  const first = normalizeRowText(r.lines[0]);
  if (!first)
    return;
  const target = queryAll(el, "p").find(
    (p) => {
      var _a3;
      return normalizeRowText((_a3 = p.textContent) != null ? _a3 : "").includes(first);
    }
  );
  if (!target)
    return;
  const html = renderMmdTable(r.lines, { inline: (t) => renderInline(md, t) });
  if (!html)
    return;
  const holder = doc.createElement("div");
  holder.appendChild(htmlFragment(doc, html));
  const table2 = holder.firstElementChild;
  if (!table2)
    return;
  target.replaceWith(table2);
  const next = table2.nextElementSibling;
  if (next && next.tagName === "P" && parseTableCaption((_a2 = next.textContent) != null ? _a2 : ""))
    next.remove();
}
function fixInternalAnchors(el) {
  var _a2, _b;
  const doc = el.ownerDocument;
  const selector = "a[data-href], a.internal-link, a.vl-xref, a.vl-index-ref";
  for (const a of Array.from(el.querySelectorAll(selector))) {
    const target = ((_b = (_a2 = a.getAttribute("data-href")) != null ? _a2 : a.getAttribute("href")) != null ? _b : "").trim();
    if (!target.startsWith("#"))
      continue;
    const id = target.slice(1).replace(/^\^/, "");
    if (!id)
      continue;
    a.removeAttribute("data-href");
    a.setAttribute("href", target);
    a.classList.remove("is-unresolved");
    a.classList.remove("internal-link");
    if (a.dataset.vlAnchor)
      continue;
    a.dataset.vlAnchor = "1";
    a.addEventListener("click", (ev) => {
      var _a3;
      const root = (_a3 = a.closest(".markdown-preview-view, .markdown-reading-view, .markdown-embed-content")) != null ? _a3 : doc;
      let found = null;
      try {
        found = root.querySelector(`[id="${id.replace(/"/g, '\\"')}"]`);
      } catch (e) {
        found = null;
      }
      if (!found)
        return;
      ev.preventDefault();
      found.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }
}
function applyGridTables(el, ctx, md) {
  const info = ctx.getSectionInfo(el);
  if (!info)
    return;
  const doc = el.ownerDocument;
  const grid = findGridBlocks(info.text, (t) => renderInline(md, t));
  if (!grid.length)
    return;
  const candidates = queryAll(el, "p, pre, div");
  for (const b of grid) {
    const marker = normalizeRowText(b.lines[0]);
    const target = candidates.find((n) => {
      var _a2;
      const t = normalizeRowText((_a2 = n.textContent) != null ? _a2 : "");
      return t.includes(marker) && t.includes("|");
    });
    if (!target)
      continue;
    const holder = doc.createElement("div");
    holder.appendChild(htmlFragment(doc, b.html));
    const tbl = holder.firstElementChild;
    if (tbl)
      target.replaceWith(tbl);
    const idx = candidates.indexOf(target);
    if (idx >= 0)
      candidates.splice(idx, 1);
  }
}
function buildEnv(app, sourcePath, plugin) {
  var _a2;
  const file = app.vault.getAbstractFileByPath(sourcePath);
  const fm = file instanceof import_obsidian5.TFile ? (_a2 = app.metadataCache.getFileCache(file)) == null ? void 0 : _a2.frontmatter : void 0;
  const env = {};
  if (fm) {
    for (const [k, v] of Object.entries(fm))
      env[k] = v;
    if (fm.defines && typeof fm.defines === "object")
      Object.assign(env, fm.defines);
  }
  Object.assign(env, parseDefines(plugin.settings.defines));
  return env;
}
async function applyBlockEmbeds(el, ctx, app) {
  var _a2, _b;
  let resolved = 0;
  const nodes = Array.from(el.querySelectorAll(".internal-embed, .is-unresolved"));
  if (!nodes.length)
    return 0;
  for (const node of nodes) {
    const target = parseBlockEmbedTarget((_a2 = node.getAttribute("src")) != null ? _a2 : "");
    if (!target || !looksUnresolved(node))
      continue;
    const dest = (_b = app.metadataCache.getFirstLinkpathDest(target.note, ctx.sourcePath)) != null ? _b : app.vault.getAbstractFileByPath(target.note);
    if (!(dest instanceof import_obsidian5.TFile))
      continue;
    const source = await readNote(app, dest.path).catch(() => "");
    const block2 = findBlockByRef(source, target.id);
    if (!block2)
      continue;
    const child = new import_obsidian5.MarkdownRenderChild(node);
    ctx.addChild(child);
    node.classList.remove("is-unresolved");
    const holder = node.ownerDocument.createElement("div");
    holder.className = "vl-block-embed";
    node.replaceChildren(holder);
    await import_obsidian5.MarkdownRenderer.render(app, block2, holder, dest.path, child);
    resolved++;
  }
  return resolved;
}
async function applyFencedDirectives(el, ctx, app, plugin, env, noteText, citedKeys, readFile) {
  var _a2, _b, _c;
  const doc = el.ownerDocument;
  const info = ctx.getSectionInfo(el);
  const fenceArgs = [];
  if (info) {
    const re = /^\s*(?:`{3,}|~{3,})\{([A-Za-z0-9_-]+)\}(?:[ \t]+(.*))?[ \t]*$/;
    for (const line of info.text.split(/\r?\n/).slice(info.lineStart, info.lineEnd + 1)) {
      const m = re.exec(line);
      if (m)
        fenceArgs.push({ name: m[1].toLowerCase(), arg: ((_a2 = m[2]) != null ? _a2 : "").trim() });
    }
  }
  let idx = 0;
  for (const pre of queryAll(el, "pre")) {
    if (pre.dataset.vlProcessed)
      continue;
    const code2 = pre.querySelector("code");
    if (!code2)
      continue;
    const lang = Array.from(code2.classList).find((c) => /^language-\{[\w-]+\}$/.test(c));
    if (!lang)
      continue;
    const name = lang.slice("language-{".length, -1);
    const raw = (_b = code2.textContent) != null ? _b : "";
    pre.dataset.vlProcessed = "1";
    const meta = ((_c = fenceArgs[idx]) == null ? void 0 : _c.name) === name ? fenceArgs[idx++] : { name, arg: "" };
    const { options, body } = parseDirectiveOptions(raw);
    const holder = doc.createElement("div");
    pre.replaceWith(holder);
    const child = new import_obsidian5.MarkdownRenderChild(holder);
    ctx.addChild(child);
    const dctx = {
      app,
      component: child,
      sourcePath: ctx.sourcePath,
      readFile,
      mode: "reading",
      env,
      noteText,
      citedKeys,
      cslStyle: plugin.settings.cslStyle,
      bibPath: plugin.settings.bibPath
    };
    await renderDirective(dctx, { name, arg: meta.arg, options, body }, holder);
  }
}
async function applySubstitutions(el, app, env) {
  var _a2;
  const text2 = (_a2 = el.textContent) != null ? _a2 : "";
  const snippets = text2.includes("snippet(") ? await loadSnippets(app) : null;
  const opts = snippets ? { snippet: (name) => {
    var _a3;
    return (_a3 = snippets.get(name)) != null ? _a3 : null;
  } } : {};
  eachTextNode(el, (node) => {
    var _a3;
    const data = (_a3 = node.nodeValue) != null ? _a3 : "";
    if (!data.includes("{{"))
      return;
    const out = resolveSubstitutions(data, env, opts);
    if (out !== data)
      node.nodeValue = out;
  });
}
function readingProcessor(plugin) {
  const md = createVLMarkdown();
  const app = plugin.app;
  const fenceCache = /* @__PURE__ */ new Map();
  const getFenceBlocks = (text2) => {
    let blocks = fenceCache.get(text2);
    if (!blocks) {
      blocks = parseFenceBlocks(text2);
      if (fenceCache.size > 20)
        fenceCache.clear();
      fenceCache.set(text2, blocks);
    }
    return blocks;
  };
  const processor = async (el, ctx) => {
    var _a2;
    const s = plugin.settings;
    const step = async (name, fn) => {
      try {
        return await fn();
      } catch (e) {
        console.error(`vl-markdown: шаг «${name}» упал`, e);
        return void 0;
      }
    };
    const info = ctx.getSectionInfo(el);
    const sectionTag = `${el.tagName.toLowerCase()}${el.classList.length ? "." + Array.from(el.classList).join(".") : ""}`;
    logStep("секция", `${sectionTag} ${info ? `${info.lineStart}-${info.lineEnd}` : "?"}: ${clip2((_a2 = el.textContent) != null ? _a2 : "")}`);
    await step("restore-code", () => {
      if (!info)
        return;
      const restored = restoreCodeBlocks(el, parseCodeFences(info.text), info.lineStart, info.lineEnd);
      if (restored)
        logStep("restore-code", `восстановлено блоков кода: ${restored}`);
    });
    const noteText = ctx.sourcePath ? await readNote(app, ctx.sourcePath).catch(() => "") : "";
    const labels = s.enableXrefs ? collectLabels(noteText) : /* @__PURE__ */ new Map();
    const env = buildEnv(app, ctx.sourcePath, plugin);
    const citedKeys = collectCitedKeys(noteText);
    let citeState = null;
    if (s.enableCitations) {
      const entries2 = await readBib(app, s.bibPath, ctx.sourcePath).catch(() => /* @__PURE__ */ new Map());
      citeState = {
        style: s.cslStyle === "author-date" ? "author-date" : "numeric",
        entries: entries2,
        order: new Map(citedKeys.map((k, i) => [k, i + 1]))
      };
    }
    if (s.enablePageBreak)
      await step("page-break", () => applyPageBreaks(el));
    if (s.enableFencedDivs || s.enableColumns) {
      await step("fenced-divs", () => applyFencesToSection(el, info, md, getFenceBlocks));
    }
    if (s.enableColumns)
      await step("columns", () => applyMultiColumnCallouts(el));
    if (s.enableDefLists) {
      await step("def-lists", () => {
        applyDefinitionLists(el);
        if (!el.querySelector("dl.vl-deflist") && info) {
          const sectionText = info.text.split(/\r?\n/).slice(info.lineStart, info.lineEnd + 1).join("\n");
          for (const block2 of parseDefListRanges(sectionText)) {
            const term = norm(plainInline(block2.term));
            const target = queryAll(el, "p").find(
              (p) => {
                var _a3;
                return !p.closest("dl") && norm((_a3 = p.textContent) != null ? _a3 : "").includes(term);
              }
            );
            if (!target)
              continue;
            const dl = buildDefListFromSource(target.ownerDocument, block2, (t) => renderInline(md, t));
            if (target.parentNode)
              target.replaceWith(dl);
            else
              target.replaceChildren(...Array.from(dl.children));
            logStep("def-lists", `по исходнику: «${clip2(block2.term, 40)}» → <dl> (${block2.defs.length} опр.)`);
          }
        }
        const made = el.querySelectorAll("dl.vl-deflist").length;
        if (!made)
          return;
        window.setTimeout(() => {
          var _a3;
          const left = el.querySelectorAll("dl.vl-deflist").length;
          if (left !== made) {
            logStep("def-lists", `! результат перезаписан: было ${made}, осталось ${left}, текст: ${clip2((_a3 = el.textContent) != null ? _a3 : "")}`);
          }
        }, 50);
      });
    }
    await step("data-uri-images", () => applyDataUriImages(el, (name) => readEmbed(app, name, ctx.sourcePath)));
    await step("image-captions", () => applyImageCaptions(el));
    if (s.enableMath)
      await step("math-fences", () => applyMathFences(el));
    await step("block-embeds", async () => {
      const n = await applyBlockEmbeds(el, ctx, app);
      if (n)
        logStep("block-embeds", `раскрыто вложений: ${n}`);
    });
    await step("attributes", () => applyInlineAttributes(el));
    const roles = {
      ref: (t, d) => xrefRoleNode(t, labels, d),
      numref: (t, d) => xrefRoleNode(t, labels, d),
      term: (t, d) => termNode(t, d),
      doc: (t, d) => docNode(t, d),
      index: s.enableIndex ? (t, d) => indexTermNode(t, d) : void 0,
      cite: citeState ? (t, d) => {
        const m = /^(.*?)\s*<([^<>]+)>\s*$/.exec(t);
        const key = (m ? m[2].trim() : t).split(",")[0].trim();
        return citationNode(key, citeState, d);
      } : void 0
    };
    await step("roles", () => applyRoles(el, roles));
    if (s.enableDirectives) {
      await step(
        "directives",
        () => applyFencedDirectives(
          el,
          ctx,
          app,
          plugin,
          env,
          noteText,
          citedKeys,
          (name) => readEmbed(app, name, ctx.sourcePath)
        )
      );
    }
    if (s.enableXrefs) {
      await step("xrefs", () => {
        var _a3;
        const before = el.querySelectorAll("a.vl-xref").length;
        const unwrapped = unwrapBracketTags(el);
        applyXrefs(el, labels);
        const after = el.querySelectorAll("a.vl-xref").length;
        const raw = /\[#[^\]\s]+\]/.test((_a3 = el.textContent) != null ? _a3 : "");
        if (after !== before || unwrapped || raw) {
          logStep(
            "xrefs",
            `склеено тегов ${unwrapped}, ссылок ${before} → ${after}${raw ? ", остались сырые [#…]" : ""}`
          );
        }
      });
    }
    if (s.enableXrefs)
      await step("anchors", () => fixInternalAnchors(el));
    await step("substitutions", () => applySubstitutions(el, app, env));
    if (s.enableChips) {
      await step("chips", () => {
        applyChips(el);
        const n = el.querySelectorAll(".vl-chip").length;
        if (n)
          logStep("chips", `чипов в секции: ${n}`);
      });
    }
    if (s.enableTables) {
      await step("mmd-tables", () => {
        const before = el.querySelectorAll("table").length;
        applyMmdTables(el, ctx, md);
        const after = el.querySelectorAll("table.vl-mmd-table").length;
        if (after)
          logStep("mmd-tables", `таблиц в секции ${before}, перерисовано как MMD ${after}`);
      });
      await step("grid-tables", () => applyGridTables(el, ctx, md));
      await step("table-inline", async () => {
        applyRoles(el, roles);
        if (s.enableXrefs) {
          unwrapBracketTags(el);
          applyXrefs(el, labels);
        }
        await applySubstitutions(el, app, env);
        if (s.enableChips)
          applyChips(el);
        if (s.enableXrefs)
          fixInternalAnchors(el);
      });
    }
    if (info && el.dataset.vlRepass !== "1") {
      const sectionText = info.text.split(/\r?\n/).slice(info.lineStart, info.lineEnd + 1).join("\n");
      if (sourceExpectsWork(sectionText) && !hasOwnMarkup(el)) {
        el.dataset.vlRepass = "1";
        logStep("repass", `секция ${info.lineStart}-${info.lineEnd}: по исходнику разметка есть, в DOM нет — повтор через кадр`);
        window.setTimeout(() => {
          void processor(el, ctx).catch((e) => console.error("vl-markdown: повторный проход упал", e));
        }, 30);
      }
    }
  };
  return processor;
}

// src/settings.ts
var import_obsidian6 = require("obsidian");
var DEFAULT_SETTINGS = {
  enableTables: true,
  enablePageBreak: true,
  enableColumns: true,
  enableFencedDivs: true,
  enableDefLists: true,
  enableXrefs: true,
  enableIndex: true,
  enableCitations: false,
  enableChips: true,
  enableDirectives: true,
  enableMath: true,
  enableLivePreview: true,
  bibPath: "",
  cslStyle: "numeric",
  defines: ""
};
var MarkdownVLSettingTab = class extends import_obsidian6.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    const toggle = (name, label, desc) => new import_obsidian6.Setting(containerEl).setName(label).setDesc(desc).addToggle(
      (t) => t.setValue(Boolean(this.plugin.settings[name])).onChange(async (v) => {
        this.plugin.settings[name] = v;
        await this.plugin.saveSettings();
      })
    );
    toggle("enableTables", "MultiMarkdown-таблицы", "caption [ … ], colspan ||, rowspan ^^, multibody, выравнивание.");
    toggle("enableColumns", "Колонки", "::::{grid} + :::{grid-item} и > [!multi-column].");
    toggle("enablePageBreak", "Разрыв страницы ///", "Строка /// → визуальный разделитель.");
    toggle("enableFencedDivs", "Fenced div ::: {.class}", 'Контейнеры ::: → <div class="…">.');
    toggle("enableDefLists", "Списки определений", "«Термин» + «: Определение» → список определений.");
    toggle("enableXrefs", "Кросс-ссылки", "{#fig:label}, [#fig:label], {ref}/{numref} (нумерация локальная).");
    toggle("enableIndex", "Указатель {index}", "Роль {index}`термин` и директива {index}.");
    toggle("enableCitations", "Цитаты CSL (фолбэк)", "{cite}/{bibliography}: numeric или author-date.");
    toggle("enableChips", "Build-time чипы", "{{ … }} и {include}/{openapi}/… как чипы.");
    toggle("enableDirectives", "MyST-директивы", "```{note}```, ```{figure}```, ```{table}```, ```{glossary}```, ```{only}```/```{if}``` и др.");
    toggle("enableMath", "Формулы", "```math и блочные формулы с меткой $$…$$ {#eq:…}.");
    toggle("enableLivePreview", "Live preview", "Виджет «///» и подсветка ::: / {{ }} в редакторе.");
    new import_obsidian6.Setting(containerEl).setName("Путь к .bib").setDesc("Относительно корня vault (для {cite}/{bibliography}).").addText(
      (t) => t.setPlaceholder("references.bib").setValue(this.plugin.settings.bibPath).onChange(async (v) => {
        this.plugin.settings.bibPath = v.trim();
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("Defines (условия и подстановки)").setDesc("Строки key=value (как -oo define=key=value в VaultLine): для {if}/{only} и {{ key }}.").addTextArea(
      (t) => t.setPlaceholder("product=vaultline\nedition=pro").setValue(this.plugin.settings.defines).onChange(async (v) => {
        this.plugin.settings.defines = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("Стиль цитирования").setDesc("numeric или author-date (полный CSL — при сборке VaultLine).").addDropdown(
      (d) => d.addOption("numeric", "numeric").addOption("author-date", "author-date").setValue(this.plugin.settings.cslStyle).onChange(async (v) => {
        this.plugin.settings.cslStyle = v;
        await this.plugin.saveSettings();
      })
    );
  }
};

// src/main.ts
var MarkdownVL = class extends import_obsidian7.Plugin {
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new MarkdownVLSettingTab(this.app, this));
    this.addCommand({
      id: "diagnostics",
      name: "Диагностика: версия и включённые шаги",
      callback: () => {
        const on = (v) => v ? "вкл" : "выкл";
        const s = this.settings;
        new import_obsidian7.Notice(
          [
            `vl-markdown ${this.manifest.version}`,
            `live preview: ${on(s.enableLivePreview)}`,
            `таблицы: ${on(s.enableTables)} · колонки: ${on(s.enableColumns)} · fenced div: ${on(s.enableFencedDivs)} · списки определений: ${on(s.enableDefLists)}`,
            `директивы: ${on(s.enableDirectives)} · формулы: ${on(s.enableMath)} · кросс-ссылки: ${on(s.enableXrefs)} · чипы: ${on(s.enableChips)}`,
            `defines: ${s.defines ? s.defines.replace(/\n+/g, " · ") : "(пусто)"}`
          ].join("\n"),
          15e3
        );
      }
    });
    this.addCommand({
      id: "diagnostics-document",
      name: "Диагностика документа (отчёт в буфер обмена)",
      callback: () => {
        var _a2;
        const report = buildDiagnosticsReport(this.app, this);
        void ((_a2 = navigator.clipboard) == null ? void 0 : _a2.writeText(report).catch(() => {
        }));
        new import_obsidian7.Notice(`VL: отчёт скопирован в буфер обмена
${report.slice(0, 900)}`, 2e4);
      }
    });
    this.registerMarkdownPostProcessor(readingProcessor(this));
    if (this.settings.enableLivePreview) {
      this.registerEditorExtension(livePreviewExtension(this));
    }
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file instanceof import_obsidian7.TFile)
          invalidateCaches(file.path);
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (file instanceof import_obsidian7.TFile)
          invalidateCaches(file.path);
      })
    );
  }
  async loadSettings() {
    const data = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data);
  }
  async saveSettings() {
    await this.saveData(this.settings);
    invalidateCaches();
  }
};
