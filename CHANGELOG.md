# Changelog

All notable changes to **VL Markdown** (`vl-markdown`) are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.3.0] — 2026-12-27

### Added

- **Интеграция с панелью `vl-tools` (VL-контракт, уровень 1).** Провайдер
  `{ pluginId, pluginName, version, groups, handlers }` публикуется из `onload()`
  и по `onLayoutReady()`, снимается в `onunload()` (`src/vl-tools.ts`). Группы:
  «Вставка», «Директивы», «Роли», «Метки», «Подстановки», «Сетки/контейнеры»,
  «Вид»; обработчик на каждый элемент каталога, с иконками
  (`src/constants/icons.json`) и локализованными названиями.
- **Слой локализации** (`src/i18n/core.ts`, `src/i18n/index.ts`,
  `locales/{ru,en}.json`) по схеме `rutypograph-ob`/`vl-tools`: плоские ключи,
  JSON компилируется в бандл. Настройка «Язык интерфейса» (`auto`/`ru`/`en`).
- **Команды режимов вывода** `vl-mode-reading`, `vl-mode-live`, `vl-mode-source`
  (группа «Вид»): переключают reading / Live Preview / исходник
  (`src/output-mode.ts` + `author/register.ts`).

### Changed

- **Константы вынесены в JSON:** каталог конструкций — `src/constants/catalog.json`
  (читает `src/author/catalog.ts`), карты иконок — `src/constants/icons.json`.
- **id команд** приведены к префиксу `vl-` (`vl-insert-<item>` — по id, а не по
  транслиту метки); названия команд и палитры — через i18n.

## [2.2.0] — 2026-12-26

### Added

- **Иерархические нумерованные списки** `:::{numlist} <стили>[,nodot]` + пункты
  `;` (уровень по отступу) и пункты-заголовки `## ; …` (уровень по `#`). Стили
  счётчиков: `a`/`A` лат., `б`/`Б` рус., `i`/`I` рим., `1` араб., `x`/`X` hex;
  флаг `nodot` — без завершающей точки. Настройка «Иерархические списки».
  Разбор — по исходнику (уровень не теряется при срезе отступа или код-блоке).
  Отображение в **Reading view** и **Live Preview** (виджеты пунктов, директива
  скрыта).
- **Связка `numlist` с кросс-ссылками:** метка `{#sec:label}` на пункте даёт
  иерархический номер (`I.А`), работают `[#sec:label]` и `` {ref}`label` ``.

## [2.1.0] — 2026-12-26

### Changed

- **Убрана совместимость со старыми версиями Obsidian.** Настройки — только
  декларативные (`getSettingDefinitions()` + `getControlValue`/`setControlValue`);
  императивный `display()`-фолбэк удалён. `minAppVersion`: **1.4.0 → 1.13.0**.

### Internal

- **Сборка релиза — как в ruTypographOB:** `release/vl-markdown-v.<version>/vl-markdown/`
  (`main.js`, `manifest.json`, `styles.css`, `LICENSE`) и рядом
  `release/vl-markdown-v.<version>.zip`. Zip собирается на `node:zlib`
  (`scripts/zip.mjs`) — без внешних утилит; `build.js` удалён, сборку и упаковку
  ведёт `esbuild.config.mjs`. Пути релиза — единый источник
  (`scripts/release-paths.mjs`).

## [1.3.0] — 2026-12-25

### Added

- **Авторинг VL-конструкций** (переехало из `vl-tools`): палитра вставки каталога
  конструкций (`src/author/`), мастера сетки и frontmatter, снятие VL-разметки,
  VL-умные действия (рисунок → `{figure}`, bib-ключ → `{cite}`, метка раздела).
- Настройка **«Команды вставки VL»** (off / по группам / каждый элемент): отдельные
  команды не засоряют список команд Obsidian; «только палитра» — одна команда.

## [1.2.0] — 2026-12-24

### Added

- **Редакционные примечания `span.vl-review`:** отображение в **Live Preview**
  (теги скрыты, содержимое подчёркнуто цветом автора, подсказка), кнопки
  «Изменить/Убрать» в поповере (правка исходника заметки).
- **Публичный API** `vl-markdown` (`this.api`) для других плагинов:
  `parseFences`, `fenceAt`.
- **Декларативные настройки** (Obsidian 1.13+): определения в
  `getSettingDefinitions()`, настройки появляются в поиске; `display()` —
  фолбэк для старых версий.
- Слияние списков определений в Live Edit (`mergeAdjacentDefLists`).

### Changed

- Владелец цвета `--vl-review-color`: `vl-markdown` не перезаписывает уже
  заданный цвет (его знает `vl-tools` из vault-конфига).
- Репозиторий — только GitHub (`RUV64/vl-markdown`), зеркал нет.

### Internal

- CM-стенд Live (`scripts/stand-live.mjs`, `pnpm run stand:live`).
- Тесты: 224 → 240.

## [1.1.0] — 2026-12-24

Live-редактор стал ближе к Preview, плюс набор исправлений по итогам
визуального тестирования.

### Added

- **Live preview:**
  - подстановки `{{ key }}` **раскрываются** (не только подсветка чипом);
  - подпись из alt-текста под картинкой и атрибуты строчной картинки
    (`![…](…){align=… width=… .class #id}`) — как в Preview;
  - сворачивание `:::`-блоков (по стрелке, вложенность по числу двоеточий);
  - `title` с исходником у инлайн-ролей и ссылок-подписей;
  - подсветка опций директив `:key:`.
- Настройка **«Показывать рамки VL-узлов»** (отладка: обводит все элементы плагина).

### Changed

- Метки кросс-ссылок и ключи цитат кэшируются на заметку (быстрее на больших
  документах).
- `{cite}` без библиографии рендерится нейтральным маркером **и в Preview**
  (раньше показывал сырой `{cite}`…``).
- MMD-подпись таблицы (`[ … ]` / `Table:` / `: …`) внутри контейнеров `:::` и
  ячеек больше не попадает лишней строкой в таблицу → `<caption>`.
- `==выделение==` работает внутри контейнеров `:::` и ячеек.
- `<figure>` больше не центрируется по умолчанию; сетка колонок схлопывается по
  **ширине панели** (`@container`), а не окна.
- `{index}` — одной колонкой.
- Директивы `{code-cell}`/`{code-block}`/`{code}`/`{sourcecode}` — в сбор меток
  `:name:` добавлен `sourcecode`.

### Fixed

- `[[Заметка#Заголовок]]` в **Preview** больше не ломается: родные ссылки Obsidian
  на заголовок не перехватываются.
- `{#id}` на заголовке **не перезаписывает** slug Obsidian (иначе `[[Заметка#Заголовок]]`
  не находился).
- Сниппеты `{{ snippet("…") }}`: маркеры внутри блоков кода больше не перекрывают
  настоящие определения; текст, дроблённый по кавычкам, склеивается; поддержаны
  «умные» кавычки.
- `%%` в блоке кода **без языка** восстанавливается (сопоставление `<pre>` с
  фенсом по содержимому, а не по индексу).
- Идемпотентность: чипы `{{ … }}` не вкладываются друг в друга при повторном
  проходе.
- Атрибуты картинки применяются, если `<img>` обёрнут в `<a>`/`<span>`.
- Вложенные `:::` внутри ячеек колонок/таблиц в Live рендерятся.

### Docs

- Dev-материалы (план, разборы тестов, тестовый vault, сравнения) перенесены в
  `docs/etc/` и не публикуются в репозитории.

## [1.0.0] — 2026-12-23

First stable release. All MyST built-in roles and directives are covered except
`{eval}`, `{iframe}`, `{mdast}` and `{myst}` (interactive).

### Added

- `{dropdown}` — real `<details>` / `<summary>` (`:open:`; also implied by
  `:class: dropdown` on an admonition).
- `{embed}` — transclude a block `^id` or a section by label (locally); project
  nodes fall back to a build-time placeholder.
- `docs/myst-example.md` — an example document with every supported construct.

### Changed

- Docs: `docs/vl-markdown-extras.md` — MyST compatibility (roles and directives).

## [0.2.19] — 2026-12-23

### Added

- **Directives:**
  - `blockquote` / `epigraph` / `pull-quote` — quote with attribution (`-- Author`
    paragraph or `:source:` / `:page:` / `:url:` options);
  - `aside` / `sidebar` / `topic` — side box with an optional title;
  - `code` / `code-block` / `code-cell` / `sourcecode` — `:caption:`, `:filename:`,
    line numbers (`:linenos:` / `:lineno-start:` / `:number-lines:`) and
    `:emphasize-lines:`;
  - `mermaid` — rendered as a `mermaid` block (drawn by Obsidian);
  - `csv-table` — CSV → table (`:delim:`, `:header:`, `:header-rows:`, `:align:`);
  - `toc` / `tableofcontents` / `table-of-contents` / `toctree` / `contents` — table
    of contents from the note headings (contexts `page` / `section`; `project` /
    `children` need the site build).

### Changed

- Docs: `docs/vl-markdown-extras.md` — directive list and MyST compatibility table.

## [0.2.18] — 2026-12-23

### Added

- **Inline roles (MyST) — all built-in roles except `{eval}`:**
  - formatting: `{sub}`/`{subscript}`, `{sup}`/`{superscript}`, `{u}`/`{underline}`,
    `{kbd}`/`{keyboard}`, `{del}`/`{delete}`/`{strike}`, `{sc}`/`{smallcaps}`,
    `{abbr}`/`{abbreviation}` (`текст (расшифровка)`), `{si}`, `{chem}`/`{chemicalFormula}`;
  - links: `{download}` (`текст <файл>`), `{button}` (`текст (url)`);
  - `{math}` — rendered with Obsidian's math renderer;
  - reference aliases `{eq}`, `{prf:ref}`, `{proof:ref}` (resolved like `{ref}`);
  - citation variants `{cite:p}`, `{cite:t}`, `{cite:author}`, … (fall back to the base citation).
- Roles work in both reading view and live preview.

### Changed

- Lint ignores the test vault's `.obsidian/` (installed third-party plugins).
- Docs: `docs/vl-markdown-extras.md` — inline-roles table and the MyST compatibility
  section updated.

## [0.2.17] — 2026-12-22

### Changed

- **DOM factory.** Every node is now built through a small `createEl` / `createDiv` /
  `createSpan` layer instead of calling `document.createElement` directly — the
  pattern the community plugin review asks for. Behaviour is unchanged (the render
  code stays Obsidian-agnostic and runs on linkedom in tests).
- **CSS.** The `{index}` list is laid out with CSS grid instead of CSS multicolumn,
  and the "missing reference" underline and the weak-markup underline in live preview
  use a dotted bottom border instead of `text-decoration`. Both were only partially
  supported by the minimum Obsidian version (`minAppVersion`).

### Added

- **`CHANGELOG.md`** and automatic release notes: the GitHub Release body is generated
  from this file (`pnpm run release:notes`).

## [0.2.16] — 2026-12-22

### Added

- First release published to the Obsidian Community directory.
- Renders VL Markdown Pure constructs in reading view and live preview: MultiMarkdown
  tables (captions, `||`/`^^`, multibody), Pandoc grid tables, fenced divs and columns,
  definition lists, `///` page breaks, attributes and anchors, images with captions,
  math, cross-references, `{index}`, citations, MyST directives, substitutions,
  build-time chips, and block transclusion.
- Settings with per-construct toggles, using declarative definitions on Obsidian 1.13+
  (`getSettingDefinitions()`) with an imperative fallback for older versions.

[Unreleased]: https://github.com/RUV64/vl-markdown/compare/1.0.0...HEAD
[1.0.0]: https://github.com/RUV64/vl-markdown/compare/0.2.19...1.0.0
[0.2.19]: https://github.com/RUV64/vl-markdown/compare/0.2.18...0.2.19
[0.2.18]: https://github.com/RUV64/vl-markdown/compare/0.2.17...0.2.18
[0.2.17]: https://github.com/RUV64/vl-markdown/compare/0.2.16...0.2.17
[0.2.16]: https://github.com/RUV64/vl-markdown/releases/tag/0.2.16
