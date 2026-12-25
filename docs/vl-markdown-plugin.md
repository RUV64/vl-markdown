# Плагин Obsidian `vl-markdown` — реализация VL Markdown Pure

> Живые документы: база знаний `obsidian-plugins/obsidian-vl-markdown/KNOWLEDGE.md`,
> план следующего этапа `docs/etc/vl-markdown-plugin-plan.md`,
> обзор кода и история R0–R6 `docs/etc/vl-markdown-plugin-review.md`.

> Краткая база знаний (структура, команды, решения, TODO):
> `obsidian-plugins/obsidian-vl-markdown/KNOWLEDGE.md`.

**Назначение.** Плагин Obsidian Community Plugins, который в **reading view** и
**live preview** отображает конструкции канона `docs/vl-markdown-pure.md`, которых
нет в штатном Obsidian, и приводит их к тому же виду, что даёт сборка VaultLine.

**Идея.** VaultLine понимает больше Obsidian (MultiMarkdown-таблицы, колонки,
`///`, CSL-цитаты, кросс-ссылки, `{index}`). Без плагина заметка «сыреет» в
Obsidian (`==`-подсветка есть, а MMD-таблиц и колонок нет). Плагин даёт **WYSIWYG
в Obsidian**, совместимый с каноном, чтобы автор видел документ до сборки.

> Плагин — **только просмотр** (рендер). Контент и семантика определяются
> каноном; сборка/печать остаётся за VaultLine. Плагин не требует Python и не
> тянет движок VaultLine.

---

## 1. Что Obsidian умеет сам (baseline)

| Конструкция канона | Obsidian нативно |
|---|---|
| CommonMark, GFM-таблицы, задачи, сноски | ✅ |
| Callout `> [!type]`, `==highlight==`, `%%comments%%` | ✅ |
| `[[wikilink]]`, `![[embed]]`, `#tag`, `^blockref` | ✅ |
| Mermaid, `$…$`/`$$…$$` | ✅ |
| Frontmatter (YAML) | ✅ |
| **MultiMarkdown-таблицы** (caption `[ … ]`, colspan `\|\|`, rowspan `^^`, multibody) | ❌ (GFM ломает) |
| **Колонки** `::::{grid}` / `> [!multi-column]` | ❌ |
| **Разрыв `///`** | ❌ |
| **Кросс-ссылки** `[#fig:…]`, `{#fig:…}`, `{ref}/{numref}` | ❌ |
| **CSL-цитаты** `{cite}` / `{bibliography}` | ❌ |
| **`{index}` термин/директив** | ❌ |
| Fenced div `::: {.class}` | ❌ (виден как текст) |
| Директивы `{include}`, `{docstring}`, `{openapi}`… | ❌ (build-time) |
| `{{ подстановки }}` | ❌ (build-time) |

Плагин закрывает **режим просмотра** для строк, помеченных ❌ в первой половине
таблицы. Строки «build-time» (`{include}`, `{{ }}`, `{openapi}`) плагин **не**
подменяет содержимым (нет входных данных) — он может лишь показывать их как
нейтральный «чейзип»/плейсхолдер, если включена опция.

---

## 2. Архитектура

```
vl-markdown/
├── manifest.json          # id: vl-markdown, minAppVersion, isDesktopOnly:false
├── esbuild.config.mjs     # сборка main.ts → main.js (bundle)
├── styles.css             # CSS для .vl-grid, .vl-mmd-table, .vl-pagebreak, …
├── src/
│   ├── main.ts            # Plugin: onload/onunload, регистрация
│   ├── settings.ts        # PluginSettingTab + DEFAULTS
│   ├── render/
│   │   ├── pipeline.ts    # единый markdown-it + VL-плагины
│   │   ├── mmd-table.ts   # multiline/colspan/rowspan/caption (markdown-it plugin)
│   │   ├── columns.ts     # ::: {.grid}, `>` callouts, [!multi-column]
│   │   ├── pagebreak.ts   # строка `///`
│   │   ├── inline.ts      # {index}, {cite}, {ref}/{numref}, ==..==, ^ref
│   │   └── index.ts       # {index} directive + сбор терминов
│   ├── reading.ts         # registerMarkdownPostProcessor
│   ├── livepreview.ts     # ViewPlugin + WidgetType (CM6)
│   ├── vault/
│   │   ├── links.ts       # резолв [[..]] / ![[..]] через metadataCache
│   │   ├── bibliography.ts# .bib + CSL (citeproc-js)
│   │   └── xref.ts        # сбор меток {#fig:}/{sec:} по vault
│   └── util.ts
└── tests/                 # jest + obsidian-mock
```

### 2.1. Жизненный цикл (`main.ts`)

```ts
export default class MarkdownVL extends Plugin {
  settings!: MarkdownVLSettings;
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new MarkdownVLSettingTab(this.app, this));
    registerVLPipeline(this);                       // markdown-it + плагины
    this.registerMarkdownPostProcessor(readingProcessor(this));   // reading view
    this.registerEditorExtension(livePreviewExtension(this));     // live preview
    this.registerMarkdownCodeBlockProcessor("vl", vlBlockProcessor(this)); // escape hatch
  }
}
```

Три точки интеграции:
- **Reading view** (`registerMarkdownPostProcessor`) — основной путь для MD-таблиц,
  колонок, кросс-ссылок; доступ к исходному тексту секции через
  `ctx.getSectionInfo(el)`, поэтому можно переразобрать блок целиком.
- **Live preview / Source** (`registerEditorExtension`, CodeMirror 6) — те же
  конструкции как виджеты (`Decoration.replace` для блочных, `Decoration.mark`
  для инлайн).
- **Code block `vl`** — для нестандартного/escape-hatch рендера.

### 2.2. Единый рендер-пайплайн (`render/pipeline.ts`)

Ключ к совместимости — **один** markdown-it в обоих режимах:

```ts
import MarkdownIt from "markdown-it";
import { colonFencePlugin, mystBlockPlugin } from "markdown-it-myst-extras";
export function buildVL(opts) {
  return new MarkdownIt("commonmark", { html: opts.allowHtml, linkify: true })
    .use(mystBlockPlugin)  // (label)=, %-комментарии, +++
    .use(colonFencePlugin) // фенсы :::
    .use(vlMmdTable)       // MMD-таблицы (caption/colspan/rowspan/multibody)
    .use(vlColumns)        // ::: {.grid} + [!multi-column]
    .use(vlPagebreak)      // строка ///
    .use(vlInline, { app })// {index}/{cite}/{ref}/{numref}/==/^
    .use(vlIndex);         // {index} directive
}
```

Реализовано: `markdown-it-myst-extras` подключён (`render/pipeline.ts`), MMD-таблицы
и колонки — собственные модули (`render/mmd-table.ts`, `render/columns.ts`).

Это даёт **паритет с VaultLine**: то же семейство плагинов markdown-it, что и в
движке (`_core/markdown_pipeline.py`), поэтому разметка читается одинаково.

---

## 3. Реализация по конструкциям

### 3.1. MultiMarkdown-таблицы (BL-B11)

- Reading view: штатный рендер Obsidian ломается на `||`/`^^`/multibody.
  Post-processor получает `<table>`; если рядом есть строка-подпись `[ … ]` или
  в исходнике (через `ctx.getSectionInfo`) есть MMD-синтаксис — блок
  перерисовывается нашим markdown-it (`markdown-it-multimd-table`).
- Live preview: `TableWidget` — CM6-виджет, который на строке-шапке таблицы
  разбирает непрерывный диапазон строк таблицы тем же markdown-it и выводит
  `<table>` с `caption`, `colspan`, `rowspan`, несколькими `<tbody>`.
- CSS: `styles.css` для `.table-wrapper` (скролл), выравнивание столбцов.
- Fallback: если разбор неоднозначен — оставить штатный GFM-рендер.

### 3.2. Колонки `grid` / `multi-column` (BL-B15)

- **MyST-форма** `::::{grid} N` … `:::{grid-item}`: post-processor ищет в исходнике
  секции fenced-контейнер; конвертирует в
  `<div class="vl-grid" style="--vl-cols:N"><div class="vl-grid-item">…</div>…</div>`.
  Содержимое ячеек рендерится нашим markdown-it (блочно).
- **Obsidian-форма** `> [!multi-column]`: внешняя выноска → `.vl-grid` с
  `--vl-cols` = число вложенных выносок; внутренние выноски остаются callout-ами
  внутри ячеек.
- CSS: `display: grid; grid-template-columns: repeat(var(--vl-cols), 1fr); gap`.
  В live preview — виджет для диапазона строк контейнера.
- Инвариант канона: **одна** DOM-структура для обеих форм (см. §18 pure).

### 3.3. Разрыв страницы `///` (BL-B8)

- Строка `///` (колонка 0) → `<div class="vl-pagebreak" aria-hidden="true">`.
- В Obsidian страниц нет: показываем **визуальный разделитель** (пунктир +
  подпись «разрыв страницы»), чтобы автор видел место разрыва.
- Опционально: в статусбаре/маркере — число разрывов.

### 3.4. Кросс-ссылки (BL-B2)

- Метки `{#fig:label}`, `{#tbl:}`, `{#eq:}`, `{#sec:}`, `{#lst:}` и `(label)=`
  собираются по vault: либо из `metadataCache`, либо из собственного дозорного
  индекса (сканирование `.md` при старте и по событиям `vault.on("modify")`).
- Ссылки `[#fig:label]` → «рис. N»; номера — **порядковые по документу**
  (как в VaultLine): при просмотре одной заметки считаем локально; для точных
  сквозных номеров книги — опция «использовать `vl-index.json`», который пишет
  `vaultline`/`vaultline-server` (см. §7).
- `{ref}`/`{numref}` → тот же резолвер. `[#eq:]` — реальный `<a>`.
- Unknown-label → заметный маркер + tooltip «метка не найдена».

### 3.5. CSL-цитаты `{cite}` / `{bibliography}` (BL-B1)

- Парсим `.bib` из vault-файлов; рендер — **citeproc-js** (JS-порт citeproc, MIT),
  стили CSL берём из `citeproc-js`/локальной папки `.obsidian/plugins/vl-markdown/styles/*.csl`.
- `{cite}` → in-text (author-year/numeric по стилю), `{bibliography}` → список.
- Настройки: путь к `.bib`, имя стиля, locale.
- Ограничение: полный pandoc-совместимый результат — только в VaultLine; плагин
  даёт **приблизительно тот же** вид (это preview, не печать).

### 3.6. Задний указатель `{index}` (BL-G15)

- Инлайн-роль `{index}`термин`` → `<span class="vl-index-mark" data-term="…">`.
- Директива `{index}` → собирает термины из текущей заметки (view: локально) или
  из vault (если включён vault-индекс) и выводит список. Номера страниц в
  Obsidian недоступны — показываем **ссылки-якоря** (как HTML-вариант VaultLine).

### 3.7. Fenced div `::: {.class}`

- Показываем как `<div class="…">` (совместимо с VaultLine). Для известных классов
  (`page-break`, `grid`) — семантический виджет; иначе — нейтральный контейнер.

### 3.8. Build-time конструкции (`{{ }}`, `{include}`, `{openapi}`, …)

- По умолчанию **не подменяются** (нет данных). Опция «Показать build-time
  плейсхолдеры» → выделяем их серым «чипом» `{{ … }}`/`{include}`, чтобы автор
  видел, что это раскроется только при сборке, и не путал с текстом.

---

## 4. Настройки (`settings.ts`)

```ts
DEFAULTS = {
  enableTables: true,        // MultiMarkdown-таблицы
  enableColumns: true,       // grid / multi-column
  enablePagebreak: true,     // ///
  enableCrossrefs: true,     // {#…}, [#…], {ref}/{numref}
  enableCitations: false,    // {cite}/{bibliography} (нужен .bib + citeproc-js)
  enableIndex: true,         // {index}
  bibPath: "",               // путь к references.bib
  cslStyle: "gost",          // имя стиля
  cslLocale: "ru-RU",
  showBuildTimeChips: true,  // {{ }} / {include} как чипы
  indexFromServer: "",       // путь к vl-index.json (опционально)
  livePreview: true,         // рендер в live preview (иначе только reading view)
};
```

Переключатели — потому что плагин не должен ломать «обычные» заметки vault и
конфликтовать с другими плагинами (например, Advanced Tables).

---

## 5. Live preview (CodeMirror 6)

- **Блочные** конструкции (таблицы, grid, колонки, ` ```math `, `///`, fenced div,
  списки определений, директивы): единый виджет `BlockWidget` →
  `Decoration.replace({ widget, block: true })` на диапазоне строк блока.
  Виджет рисует `.vl-block`: тонкая рамка по наведению и **подпись конструкции**
  в правом верхнем углу (`.vl-block-edit`), клик по подписи ставит курсор в
  исходник — правка. Курсор внутри блока автоматически показывает исходник
  (стандартный подход Obsidian — как у таблиц).
- **Инлайн** (`{cite}`, `[#fig:]`, `==`, `^ref`): `Decoration.mark` + `WidgetType`
  с `eq()` по исходному тексту для стабильного diff.
- Порядок: сначала **reading view** (проще, весь DOM доступен), затем live preview.

---

## 6. Тестирование

- **Jest** + `obsidian`-mock (`obsidian-mock`/`jest-environment-jsdom`).
- Юнит-тесты рендера: один markdown → ожидаемый DOM (`vl-grid`, MMD-таблица,
  `///`) — набор фикстур, общий с `tests/test_vl_markdown_pure.py` (эталон
  поведения движка).
- Снимок «Obsidian vs VaultLine»: для каждого примера канона проверяем, что DOM
  плагина семантически совпадает с HTML-выводом `vaultline -of html`.
- Ручной smoke: тестовый vault (`docs/user-guide`) + BRAT-релиз.

---

## 7. Связь с VaultLine / `vaultline-server`

Плагин — офлайн и независим, но может **опционально** потреблять артефакты сборки:

- `vl-index.json` — карта `label → number` и `term → pages` (пишет `vaultline` в
  проект, или `vaultline-server` отдаёт по API). Даёт точные сквозные номера
  кросс-ссылок и страницы указателя прямо в Obsidian.
- Тот же формат `HLv-1` — общий с движком, чтобы «в Obsidian» и «в PDF» выглядело
  одинаково.

Плагин **не** использует Python; не требует установленного VaultLine.

---

## 8. Сборка и публикация

- **esbuild** (`esbuild.config.mjs`) → `main.js` (CJS, target es2018), `--watch` для
  разработки; `styles.css` рядом.
- `manifest.json`: `{ id: "vl-markdown", name: "VL Markdown", version, minAppVersion, isDesktopOnly: false }`.
- Установка: вручную в `.obsidian/plugins/vl-markdown/` → включить; для тестеров —
  **BRAT**; публикация в community plugins — через GitHub-репозиторий
  `RUV64/vl-markdown` и портал `community.obsidian.md`
  (`docs/community-plugins-submission.md`).
- Зависимости (bundled): `markdown-it`, `markdown-it-myst-extras`. Цитаты
  `{cite}`/`{bibliography}` — **встроенный фолбэк** (`render/citations.ts`),
  без `citeproc-js`; MMD-таблицы — собственный парсер (`render/mmd-table.ts`),
  без `markdown-it-multimd-table`.

---

## 9. Риски и ограничения

1. **Двойной рендер/конфликты.** Другие плагины (Advanced Tables, Dataview,
   Latex Suite) тоже переопределяют рендер. Смягчение: включение по секции
   (`%% vl:on %%`) и настройки-переключатели; перерисовываем только блоки с
   VL-синтаксисом, остальное не трогаем.
2. **Live preview сложнее reading view.** CodeMirror-декорации требуют аккуратных
   `from/to` и `eq()`; в MVP — только reading view, live preview — вторым этапом.
3. **CSL-паритет.** citeproc-js ≠ citeproc-py на 100% (тонкие различия стилей);
   это preview, печать — за VaultLine.
4. **Номера страниц** в Obsidian не существуют → в указателе и кросс-ссылках
   показываем якоря/локальные номера; точные страницы — из `vl-index.json`.
5. **HTML-санитайзинг.** Obsidian санитизирует вставленный HTML; используем
   `el.createEl`/API, а не `innerHTML` с пользовательским HTML.
6. **Build-time директивы** (`{include}`, `{openapi}`, `{{ }}`) рендерятся как
   чипы, а не как контент.

---

## 10. Дорожная карта

| Этап | Содержание | DoD |
|---|---|---|
| M0 | Скелет: `manifest.json`, esbuild, settings, пустой post-processor | плагин ставится и включается |
| M1 | **Reading view**: MMD-таблицы, `///`, `::: {.class}` | фикстуры совпадают с `-of html` |
| M2 | **Колонки** `grid` + `multi-column` | оба примера из `vl-markdown-pure.md` §18 |
| M3 | **Кросс-ссылки** `{#…}`, `[#…]`, `{ref}/{numref}` | резолв по vault, unknown-маркер |
| M4 | **`{index}`** (локальный) | список терминов со ссылками |
| M5 | **CSL-цитаты** (`.bib` + стиль) | GOST/APA/IEEE in-text + список |
| M6 | **Live preview** (CM6-виджеты) | таблицы/колонки/`///` в редакторе |
| M7 | **Публикация**: BRAT + community PR; опц. `vl-index.json` | релиз + описание |
| M8 | Build-time чипы (`{{ }}`, `{include}`) как подсветка | не «сыреет» |

---

## 12. Статус реализации

Код плагина: **`obsidian-vl-markdown/`** (в этом репозитории).

Сделано ✅:
- **M0** — скелет: `manifest.json` (`id: vl-markdown`), esbuild-сборка, settings
  (переключатели), регистрация `registerMarkdownPostProcessor`;
- **M1** — **MMD-таблицы** в reading view (`caption`, `colspan ||`, `rowspan ^^`,
  `multibody`, выравнивание) — порт `_core/mmd_tables.py`;
- **M2** — **колонки**: `::::{grid} N` + `:::{grid-item}` и
  `> [!multi-column]` → CSS-сетка `.vl-grid`; fenced div `::: {.class}`;
  разрыв `///` (визуальный разделитель);
- **M3** — **кросс-ссылки**: `{#fig:label}` / `(label)=` → якоря, `[#fig:label]`,
  роли `{ref}`/`{numref}` → «рис. N» и т. п. (локальная нумерация по заметке);
- **M4** — **указатель**: роль `{index}`термин`` → `.vl-index-mark`, директива
  `{index}` → список со ссылками;
- **M5** — **цитаты `{cite}` / `{bibliography}`** (встроенный фолбэк: numeric /
  author-date; `.bib` из vault; полный CSL — при сборке VaultLine);
- **M6** — **live preview**: виджеты **MMD-таблиц** и **колонок** `::::{grid}`,
  виджет `///`, подсветка фенс-линий `:::` и чипов `{{ }}` (StateField + replace-
  block widget с учётом курсора; шаблон из `myst-reader`); курсор внутри блока
  показывает исходник;
- **M8** — **build-time чипы**: `{{ … }}` и `{include}`/`{openapi}`/… → `.vl-chip`;
- **M9** — **доработки (17.3.0)**:
  - `:::{div} text-center|text-end|text-justify` → классы выравнивания;
  - fenced divs/сетка собираются из исходника целиком (`render/fences.ts`) —
    работают, даже если Obsidian разбил блок на несколько секций;
  - подпись MMD-таблицы `[ … ]` — **под** таблицей (`caption-side: bottom`);
  - alt-текст изображения — подписью под картинкой (`figure.vl-figure`);
  - `data:image/…` с вложением `![[file]]` раскрывается (как в VaultLine);
  - fenced math ```` ```math ```` и блочные `$$ … $$ {#eq:label}`
    (метка переносится из строки `$$`, иначе Obsidian ломает разбор);
  - ссылки `[[#якорь]]` на текущую заметку (клик — прокрутка к элементу);
  - **MyST-директивы** (`render/directives.ts`): выноски → callout, `{figure}`,
    `{table}`/`{list-table}`, `{code-block}`, `{glossary}`, `{appendix}`,
    `{review-comment}`, `{only}`/`{if}`, `{include}`/`{literalinclude}`;
    `:name:` регистрируется как метка кросс-ссылки;
  - **подстановки** `{{ … }}` из frontmatter (`render/subst.ts`);
  - live preview: VL-синтаксис вне курсора — слабой разметкой (`.vl-cm-attr` /
    `.vl-cm-fence`), при курсоре — исходником; сохранение прокрутки при
    переключении Live Preview ↔ Source (`EditorView.scrollSnapshot`); виджеты
    MyST-директив и ```` ```math ````;
- **M10** — **доработки (3-я волна)**:
  - `{only}`/`{if}` — условие **вычисляется** (`evalCondition`: `==`/`!=`/`<`/`>`,
    `and`/`or`/`not`, имена из frontmatter + defines); в reading при ложном
    условии блок скрыт, в live — показан для правки;
  - live preview: директива — блок `.vl-block` с серой рамкой и кнопкой-
    конструкцией по наведению (`{figure}`, `{include} …`, `{if} …`); клик —
    курсор в исходник (правка); инлайн-роли `{ref}`…`` и `[#kind:label]`
    рендерятся (`InlineWidget`);
  - директивы-источники (`{openapi}`, `{jsonschema}`, `{docstring}`,
    `{command-output}`, `{cli-help}`) → плейсхолдер `.vl-source-directive`;
  - `{index}` — термины по **всей заметке**; `{bibliography}` — из файла (даже без
    `{cite}`); `{review-comment}` — врезка в live edit;
  - подстановки: defines (настройка «Defines», как `-oo define=…`) + сниппеты
    (`<!-- vaultline:snippet … -->`) + фильтры `text`/`escape`;
  - фикс: `{#kind:label}` больше не затирается `attributes`; `resolveLabel`
    (фолбэк `kind:label`→`kind-label`→`label`).
- **Конвейер**: `markdown-it-myst-extras` (`mystBlockPlugin` + `colonFencePlugin`)
  подключён в `render/pipeline.ts` (`(label)=`, `:::`, `%`, `+++`).
- **Волна 0** (`bd3e304`): списки определений (`render/deflist.ts`), роли
  `{term}`/`{doc}` (`render/refs.ts`), алиасы плейсхолдеров (`chips.ts`),
  алиас `::: {.page-break}`.
- **M11 (0.2.0)**: единый блочный виджет `.vl-block` для **всех** блочных
  конструкций (подпись конструкции + правка по клику); добавлены виджеты fenced
  div, списка определений и алиаса `{.page-break}`; маскирование блоков кода
  (`render/code-regions.ts`); `render/labels.ts` (подписи);
  `deflist.ts::parseDefListRanges`; `mmd-table.ts::tableCaption`; бандл —
  `charset: utf8`. Проверочный vault — `docs/etc/test-vault/`.
- **Волна 6 (канон `e90bcba`)**: обтекание и вынос на поля:
  - атрибуты строчных картинок (`attrs_inline`, Pure §6) — `applyImageAttributes`
    / `parseImageAttributes` (`render/images.ts`): `.class`, `#id`, `width`/
    `height`, `align=left|right` (**обтекание**, не выравнивание); `{#kind:label}`
    не трогается (метка кросс-ссылки);
  - `{figure}`/`{image}`: `:align: left|right` — `float`, `:figclass: margin` —
    вынос на поля;
  - директива `{margin}` (и форма `:::{margin}`) → `.vl-margin` (боковое поле);
  - CSS: `.vl-float-left|right`, `.vl-margin`.

Тесты (`pnpm test`, node:test + linkedom):
`tests/{mmd-table,blocks,fences,deflist,refs,math,images,myst,subst,xref,roles,index-term,citations,chips,columns,labels,code-regions,pipeline}.test.ts`
— **125 passed**; `pnpm run typecheck`, `pnpm run build` и официальный линтер
(`pnpm run lint`) — чисто (1 известное предупреждение о декларативных настройках).

Осталось: **M7 (публикация)** — подготовка завершена, заявка подаётся на
`community.obsidian.md` (см. `docs/community-plugins-submission.md`).

> Срез M1 сделан DOM-трансформами (без полного ре-рендера секции): безопасно для
> остальных блоков (callout/wikilink/mermaid не трогаются). MMD-таблицы
> перерисовываются из исходника секции (`ctx.getSectionInfo`).

---

## 11. Итог

Плагин закрывает главный разрыв: **просмотр в Obsidian ≈ вывод VaultLine** для
авторского синтаксиса. Ключевые решения — единый markdown-it-конвейер (паритет с
движком), приоритет reading view, переключатели против конфликтов, офлайн и
независимость от Python. См. `docs/vl-markdown-pure.md` (канон).
