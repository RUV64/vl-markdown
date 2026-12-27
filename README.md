# VL Markdown (`vl-markdown`) — Obsidian plugin

**English** · [Русский](#русская-версия)

[![Obsidian](https://img.shields.io/badge/Obsidian-%E2%89%A51.13.0-7C3AED?logo=obsidian&logoColor=white)](https://obsidian.md)
[![Version](https://img.shields.io/badge/version-2.3.0-blue)](manifest.json)
[![Changelog](https://img.shields.io/badge/changelog-CHANGELOG.md-blue)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A524-339933?logo=node.js&logoColor=white)](.nvmrc)

An Obsidian plugin that renders **VL Markdown** constructs
([VL Markdown Pure — рекомендованный диалект](docs/vl-markdown-pure.md)) that Obsidian doesn't
support out of the box — so the author sees the document the same way VaultLine
builds it. Preview only; building and printing stay in VaultLine.
**VL Markdown** supports most of CFM, GFM, mdit-py-plugins, Multimarkdown tables, some Pandoc and most of MYST markdown.

Design and scope: [Плагин Obsidian `vl-markdown` — реализация VL Markdown Pure](docs/vl-markdown-plugin.md).

## Features

- **MultiMarkdown tables** (`caption [ … ]`, `colspan ||`, `rowspan ^^`,
  multibody, alignment) — replaces Obsidian's GFM render with a correct one
  (tables matched DOM↔source by header); the `[ … ]` caption sits **below** the
  table; **Pandoc grid tables** `+---+`.
- **Fenced divs** `::: {.class}` and **columns** `::::{grid} N` + `:::{grid-item}`,
  plus `> [!multi-column]` → CSS grid; alignment `:::{div} text-center` /
  `text-end` / `text-justify`. Blocks are assembled from the source as a whole,
  so they work even when Obsidian splits them into several sections. The alias
  `::: {.page-break}` is the same separator as `///`.
- **Definition lists** `Term` + `: Definition` → `<dl class="vl-deflist">`
  (adjacent lists merge, inline markup is preserved).
- **Hierarchical numbered lists** `:::{numlist} <styles>[,nodot]` + items `;`
  (level by indentation) and heading items `## ; …` (level by `#`). Counter
  styles: `a`/`A`, `б`/`Б`, `i`/`I`, `1`, `x`/`X`; `nodot` drops the trailing dot.
- **Page break `///`** — a visual separator.
- **Attributes/anchors**: `{#id}`/`{#id .class}`/`{.class}`/`{-}` → hidden
  anchors, `^blockref` → block id (headings get an id, so `[[#anchor]]` works).
- **Images**: alt text `![Gradient](…)` becomes the caption under the image;
  `data:image/…` with an embedded `![[file.svg]]` is expanded like in VaultLine.
- **Math**: fenced math ```` ```math ```` and block `$$ … $$ {#eq:label}`
  (the label is carried over from the `$$` line — otherwise Obsidian breaks the
  parse).
- **Cross-references** `{#fig:label}` / `(label)=` / `[#fig:label]` / `{ref}` /
  `{numref}` (numbering is local to the note); `[[#anchor]]` links within the
  current note. The **`{term}`** (glossary term) and **`{doc}`** (document)
  roles render as a neutral marker carrying the target in `data-term`/`data-doc`
  (Obsidian has no glossary or registry).
- **Index** `{index}` (role + directive).
- **Citations** `{cite}` / `{bibliography}` (built-in fallback: numeric /
  author-date, `.bib` from the vault).
- **MyST directives** ```` ```{…} ```` — admonitions (`{note}`, `{tip}`,
  `{warning}`, …, `{admonition}`, `{versionadded}`) → callout; `{figure}` →
  `<figure>`, `{table}`/`{list-table}` → table with a caption, `{code-block}` →
  listing, `{glossary}` → `<dl>`, `{appendix}`; `{only}`/`{if}` — the condition is
  evaluated (the block is hidden in preview when false); `{include}` /
  `{literalinclude}` read a file from the vault; `{review-comment}` — a note in
  live edit; `{index}` — list of terms; `{bibliography}` — reference list;
  `{openapi}`/`{jsonschema}`/… → a “resolved at build time” placeholder.
- **Substitutions** `{{ key }}`/`{{ a.b.c }}`/`{{ key|upper }}`/`{{ snippet("…") }}`
  — from the note's frontmatter and defines (the “Defines” setting, like
  `-oo define=…`); snippets come from
  `<!-- vaultline:snippet name -->…<!-- /vaultline:snippet -->` in the vault.
  Filters: `upper`, `lower`, `title`, `capitalize`, `trim`, `text`, `escape`.
- **Build-time chips** `{{ … }}` and `{include}`/`{openapi}`/…; placeholder
  aliases `{page}`/`{pages}`/`{title}`/`{chapter}`/`{section}`/`{date}`/`{time}`/
  `{name}` are the same chips as `{{ … }}` (cannonical form `{…}` → `{{ … }}`).
- **Block transclusion** `![[Note#^id]]` — including **non-ASCII** identifiers:
  Obsidian only recognizes Latin block anchors, so the plugin finds the rest in
  the note source and renders them itself (`render/embeds.ts`).
- **VL construct insertion:** a palette (`VL: Insert construction`, `vl-insert`)
  groups inline, block, directive, role, label, substitution and grid items with
  live preview; wizards for `::::{grid}` and frontmatter; strip VL markup; smart
  action for the selection. Command mode (`off`/`grouped`/`all`) controls how many
  insertion commands appear in the command list.
- **`vl-tools` panel integration (VL contract, level 1):** publishes toolbar
  buttons — groups “Insert”, “Directives”, “Roles”, “Labels”, “Substitutions”,
  “Grids & containers”, “View” — with icons and localized titles, so no manual
  “External commands” setup is needed. UI language: `auto`/`ru`/`en`.
- **Output mode commands** `vl-mode-reading` / `vl-mode-live` / `vl-mode-source`
  switch the active note between reading, live preview and source.
- **Diagnostics commands:** “VL: Diagnostics” — plugin version and enabled steps
  (confirms that Obsidian loaded this exact build); “VL: Document diagnostics” — a
  report of what the plugin sees in the rendered note (markup counters and DOM
  fragments of places that look like unprocessed constructs), copied to the
  clipboard.
- **Live preview**: **every block construct is a single widget** `.vl-block` —
  a thin outline on hover and a **construct label** in the top-right corner
  (`.vl-block-edit` — `{figure} assets/x.png`, `{grid} 3`, `///`, `::: {.note}`,
  “definition list”, `table · [ Caption ]`); clicking the label puts the cursor
  into the source for editing. Widgets: MMD and grid tables, columns,
  ```` ```math ````, `///`, fenced div (including the `{.page-break}` alias),
  definition lists, MyST directives. VL syntax
  (`{#id}`/`{.class}`/`{-}`/`^ref`, `:::` fence lines, `{{ … }}`) is shown as
  **faint markup** while the cursor is outside; inline roles `{ref}`…`` and
  `[#kind:label]` links are rendered; placing the cursor reveals the source
  (like Obsidian's native constructs); the scroll position is preserved when
  switching modes. Examples inside code blocks are not treated as constructs
  (`code-regions.ts`).

The markdown-it pipeline uses `markdown-it-myst-extras` (`(label)=`, `:::` fences,
`%` comments, `+++`).

**Test vault:** [`docs/etc/test-vault/`](docs/etc/test-vault/) — notes covering every part
of the dialect with the expected Preview and Live Edit behavior (see the
`README.md` there for the checklist).

## Installation

Submission to the Obsidian Community Plugins directory is being prepared
([`docs/community-plugins-submission.md`](docs/community-plugins-submission.md));
until it's published, install the plugin in one of the ways below.

### Via BRAT (beta channel)

1. Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin.
2. In BRAT settings, choose **Add Beta plugin** and enter the repository:
   `https://github.com/RUV64/vl-markdown.git`.
3. Enable `vl-markdown` in the list of installed plugins.

### Manually

1. `pnpm install && pnpm run build`
2. Copy `release/vl-markdown-v.<version>/vl-markdown/` into
   `<vault>/.obsidian/plugins/vl-markdown/`.
3. Enable the plugin in Obsidian.

## Development

```bash
pnpm install
pnpm run dev        # esbuild watch → main.js
pnpm run build      # minified bundle
pnpm run typecheck  # tsc --noEmit
pnpm run lint       # official Obsidian linter (eslint-plugin-obsidianmd)
pnpm test           # node --test (linkedom)
pnpm run smoke:reading  # run the built plugin over the test-vault notes
pnpm run check:vault    # check vault links/anchors/attachments
pnpm run check          # everything: typecheck, tests, lint, smoke, vault links
pnpm run version:bump   # 0.2.1 → 0.2.2 (manifest/package/versions)
pnpm run deploy:vault   # unpack the build into <repo>/docs/.obsidian/plugins/vl-markdown
pnpm run release:local  # bump + build + deploy — one command per iteration
pnpm run submission:check  # validate readiness for the Community directory
```

### Smoke test and vault checks

- **`scripts/smoke-reading.mjs`** — runs the **built** `main.js` over the text of
  the `docs/etc/test-vault` notes with Obsidian API stubs (`scripts/stubs/`),
  linkedom and markdown-it, and asserts via `EXPECT` that the constructs really
  rendered (definition lists, table captions, images, data-URI, roles,
  directives). It catches what unit tests don't: steps crashing on real text and
  the “silent” loss of markup. Useful flags: `--vault=<path>`, `--notes=<dir>`,
  `--bundle=<main.js>`, `--show=<regex>` (print the HTML of matching sections),
  `--section-root=wrapper|element` — what counts as a section: the wrapper or the
  block itself. Obsidian hands the post-processor either one depending on the
  case, so the run is done **twice** (`smoke:reading` and `smoke:reading:element`).
- **`scripts/check-vault-links.mjs`** — checks `[[Note#Heading]]`, `[[#^block]]`
  and image paths in the vault notes: the heading/block must exist and the file
  must be present in the vault.

Both scripts are meant for local runs: if the notes directory is absent (e.g. CI
with just the plugin), they exit successfully with a “skip” message.

### Project layout

- `src/render/*` — pure render functions (tested without Obsidian);
- `src/author/*` — VL construct authoring (catalog, palette, wizards, commands);
- `src/i18n/*` + `locales/{ru,en}.json` — localization;
- `src/vl-tools.ts` — provider for the `vl-tools` toolbar (VL contract, level 1);
- `src/constants/*.json` — catalog and icon maps (data, not code);
- `src/reading.ts` — `registerMarkdownPostProcessor`;
- `src/main.ts` — plugin lifecycle.

## Release

- The version lives in `manifest.json` and is duplicated in `package.json`
  (`version:bump` keeps them in sync); `versions.json` maps versions to
  `minAppVersion`.
- Tags are numeric (`0.2.15`, no `v` prefix) and must match `manifest.json` —
  the release workflow enforces this, otherwise Obsidian won't match the release
  to the plugin.
- The GitHub repository is `RUV64/vl-markdown` (the only remote; no mirrors).
  GitHub Actions builds the plugin and attaches `main.js`, `manifest.json` and
  `styles.css` to the GitHub Release.
- `pnpm run build` produces the versioned layout
  `release/vl-markdown-v.<version>/vl-markdown/` (`main.js`, `manifest.json`,
  `styles.css`, `LICENSE`) next to `release/vl-markdown-v.<version>.zip` — the
  same shape as ruTypographOB.

Details: [`.github/workflows/howto.md`](.github/workflows/howto.md) and
[`docs/community-plugins-submission.md`](docs/community-plugins-submission.md).

## Development documentation

- [`KNOWLEDGE.md`](KNOWLEDGE.md) — knowledge base: architecture, Obsidian DOM
  quirks, diagnostics and the step journal, limitations, version history.
- [`docs/etc/vl-markdown-plugin-plan.md`](docs/etc/vl-markdown-plugin-plan.md) — plan for
  the next stage (P1–P27).
- [`docs/etc/vl-markdown-plugin-review.md`](docs/etc/vl-markdown-plugin-review.md) —
  comparison against the spec and the R0–R6 plan.
- [`docs/etc/test-vault/`](docs/etc/test-vault/) — the test vault with a checklist.
- [`docs/etc/myst-example.md`](docs/etc/myst-example.md) — an example document with every
  supported MyST construct.

## License

[MIT](LICENSE) © 2026 Yuri Rodionov.

Bundled dependencies: [`markdown-it`](https://github.com/markdown-it/markdown-it)
(MIT) and
[`markdown-it-myst-extras`](https://github.com/rowanc1/markdown-it-myst-extras)
(MIT).

---

## Русская версия

Плагин Obsidian, который отображает конструкции **VL Markdown Pure**
([`docs/vl-markdown-pure.md`](docs/vl-markdown-pure.md)), которых нет в штатном
Obsidian, — чтобы автор видел документ так же, как его собирает VaultLine.
Только просмотр; сборка/печать — за VaultLine.

Дизайн и объём: [`docs/vl-markdown-plugin.md`](docs/vl-markdown-plugin.md).

### Возможности

- **MultiMarkdown-таблицы** (`caption [ … ]`, `colspan ||`, `rowspan ^^`,
  multibody, выравнивание) — подмена GFM-рендера Obsidian на корректный
  (сопоставление таблиц DOM↔источник по шапке); подпись `[ … ]` — **под**
  таблицей; **grid-таблицы Pandoc** `+---+`.
- **Fenced divs** `::: {.class}` и **колонки** `::::{grid} N` + `:::{grid-item}`,
  а также `> [!multi-column]` → CSS-сетка; выравнивание `:::{div} text-center`
  / `text-end` / `text-justify`. Блоки собираются из исходника целиком, поэтому
  работают даже когда Obsidian разбивает их на несколько секций. Алиас
  `::: {.page-break}` — тот же разделитель, что `///`.
- **Списки определений** `Термин` + `: Определение` → `<dl class="vl-deflist">`
  (соседние списки сливаются, inline-разметка сохраняется).
- **Иерархические нумерованные списки** `:::{numlist} <стили>[,nodot]` + пункты
  `;` (уровень по отступу) и пункты-заголовки `## ; …` (уровень по `#`). Стили
  счётчиков: `a`/`A`, `б`/`Б`, `i`/`I`, `1`, `x`/`X`; `nodot` — без точки.
- **Разрыв страницы `///`** — визуальный разделитель.
- **Атрибуты/якоря**: `{#id}`/`{#id .class}`/`{.class}`/`{-}` → скрытые якоря,
  `^blockref` → id блока (заголовки получают id — работают `[[#якорь]]`).
- **Изображения**: alt-текст `![Градиент](…)` — подписью под картинкой;
  `data:image/…` с вложением `![[file.svg]]` раскрывается как в VaultLine.
- **Формулы**: fenced math ```` ```math ```` и блочные `$$ … $$ {#eq:label}`
  (метка переносится из строки `$$` — иначе Obsidian ломает разбор).
- **Кросс-ссылки** `{#fig:label}` / `(label)=` / `[#fig:label]` / `{ref}` / `{numref}`
  (нумерация локальная по заметке); ссылки `[[#якорь]]` на текущую заметку.
  Роли **`{term}`** (термин глоссария) и **`{doc}`** (документ) — нейтральный
  маркер с целью в `data-term`/`data-doc` (в Obsidian глоссария/реестра нет).
- **Указатель** `{index}` (роль + директива).
- **Цитаты** `{cite}` / `{bibliography}` (встроенный фолбэк: numeric/author-date,
  `.bib` из vault).
- **MyST-директивы** ```` ```{…} ```` — выноски (`{note}`, `{tip}`, `{warning}`, …,
  `{admonition}`, `{versionadded}`) → callout; `{figure}` → `<figure>`,
  `{table}`/`{list-table}` → таблица с подписью, `{code-block}` → листинг,
  `{glossary}` → `<dl>`, `{appendix}`; `{only}`/`{if}` — условие вычисляется
  (в preview при ложном условии блок скрыт); `{include}`/`{literalinclude}` читают
  файл из vault; `{review-comment}` — врезка в live edit; `{index}` — список
  терминов; `{bibliography}` — список литературы; `{openapi}`/`{jsonschema}`/… →
  плейсхолдер «раскрывается при сборке».
- **Подстановки** `{{ key }}`/`{{ a.b.c }}`/`{{ key|upper }}`/`{{ snippet("…") }}` —
  из frontmatter заметки и defines (настройка «Defines», как `-oo define=…`);
  сниппеты — `<!-- vaultline:snippet name -->…<!-- /vaultline:snippet -->` в vault.
  Фильтры: `upper`, `lower`, `title`, `capitalize`, `trim`, `text`, `escape`.
- **Build-time чипы** `{{ … }}` и `{include}`/`{openapi}`/…; алиасы
  плейсхолдеров `{page}`/`{pages}`/`{title}`/`{chapter}`/`{section}`/`{date}`/
  `{time}`/`{name}` — те же чипы, что `{{ … }}` (канон `{…}` → `{{ … }}`).
- **Трансклюзия блоков** `![[Заметка#^id]]` — включая **не-ASCII** идентификаторы:
  Obsidian распознаёт только латинские якоря блоков, остальные плагин находит в
  исходнике заметки и рендерит сам (`render/embeds.ts`).
- **Вставка VL-конструкций:** палитра (`VL: вставка`, `vl-insert`) группирует
  инлайн, блоки, директивы, роли, метки, подстановки и сетки с живым превью;
  мастера `::::{grid}` и frontmatter; снятие VL-разметки; умное действие по
  выделению. Режим команд (`off`/`grouped`/`all`) задаёт, сколько команд вставки
  попадает в список команд.
- **Интеграция с панелью `vl-tools` (VL-контракт, уровень 1):** публикует кнопки
  панели — группы «Вставка», «Директивы», «Роли», «Метки», «Подстановки»,
  «Сетки/контейнеры», «Вид» — с иконками и локализованными названиями, поэтому
  ручная настройка «Внешних команд» не нужна. Язык интерфейса: `auto`/`ru`/`en`.
- **Команды режимов вывода** `vl-mode-reading` / `vl-mode-live` / `vl-mode-source`
  переключают активную заметку между чтением, Live Preview и исходником.
- **Команды диагностики:** «VL: Диагностика» — версия плагина и включённые шаги
  (проверка, что Obsidian загрузил именно эту сборку); «VL: Диагностика документа» —
  отчёт о том, что плагин видит в отрендеренной заметке (счётчики разметки и
  фрагменты DOM мест, похожих на необработанные конструкции), копируется в буфер.
- **Live preview**: **все блочные конструкции — единый виджет** `.vl-block`:
  тонкая рамка по наведению и **подпись конструкции** в правом верхнем
  углу (`.vl-block-edit` — `{figure} assets/x.png`, `{grid} 3`, `///`,
  `::: {.note}`, «список определений», `таблица · [ Подпись ]`); клик по
  подписи ставит курсор в исходник — правка. Виджеты: MMD- и grid-таблицы,
  колонки, ```` ```math ````, `///`, fenced div (в т.ч. алиас
  `{.page-break}`), списки определений, MyST-директивы. VL-синтаксис
  (`{#id}`/`{.class}`/`{-}`/`^ref`, фенс-линии `:::`, `{{ … }}`) вне курсора
  показывается **слабой разметкой**, инлайн-роли `{ref}`…`` и ссылки
  `[#kind:label]` — рендерятся; при установке курсора — исходник (как нативные
  конструкции Obsidian); при переключении режимов прокрутка сохраняется.
  Примеры в блоках кода не считаются конструкциями (`code-regions.ts`).

Конвейер markdown-it использует `markdown-it-myst-extras` (`(label)=`, `:::` фенсы,
`%`-комментарии, `+++`).

**Проверочный vault:** [`docs/etc/test-vault/`](docs/etc/test-vault/) — заметки по всем
разделам диалекта с ожидаемым поведением в Preview и Live Edit (см. `README.md`
там же).

### Установка

Публикация в каталоге Obsidian Community Plugins готовится
([Публикация в Obsidian Community](docs/community-plugins-submission.md));
до её появления плагин ставится одним из способов ниже.

**Через BRAT (бета-канал).** 1. Установить плагин
[BRAT](https://github.com/TfTHacker/obsidian42-brat). 2. В настройках BRAT выбрать
**Add Beta plugin** и указать репозиторий `https://github.com/RUV64/vl-markdown.git`.
3. Включить `vl-markdown` в списке установленных плагинов.

**Вручную.** 1. `pnpm install && pnpm run build`. 2. Скопировать
`release/vl-markdown-v.<version>/vl-markdown/` в `<vault>/.obsidian/plugins/vl-markdown/`. 3. Включить
плагин в Obsidian.

### Разработка

```bash
pnpm install
pnpm run dev        # esbuild watch → main.js
pnpm run build      # минифицированный бандл
pnpm run typecheck  # tsc --noEmit
pnpm run lint       # официальный линтер Obsidian (eslint-plugin-obsidianmd)
pnpm test           # node --test (linkedom)
pnpm run smoke:reading  # прогон собранного плагина по заметкам тестового vault
pnpm run check:vault    # проверка ссылок/якорей/вложений vault
pnpm run check          # всё подряд: typecheck, тесты, линтер, стенды, ссылки
pnpm run version:bump   # 0.2.1 → 0.2.2 (manifest/package/versions)
pnpm run deploy:vault   # разложить сборку в <repo>/docs/.obsidian/plugins/vl-markdown
pnpm run release:local  # bump + build + deploy — одна команда на итерацию
pnpm run submission:check  # проверка готовности к каталогу Community
```

**Стенд и проверка vault.** `scripts/smoke-reading.mjs` прогоняет **собранный**
`main.js` по тексту заметок `docs/etc/test-vault` с заглушками Obsidian API
(`scripts/stubs/`), linkedom и markdown-it и сверяет по `EXPECT`, что конструкции
действительно отрендерились. Прогон делается **дважды** (`smoke:reading` и
`smoke:reading:element`), потому что Obsidian отдаёт пост-процессору то обёртку, то
сам блок. `scripts/check-vault-links.mjs` проверяет `[[Заметка#Заголовок]]`,
`[[#^блок]]` и пути картинок. Оба скрипта рассчитаны на локальный запуск: если
каталога заметок нет (например, в CI только плагин), они завершаются с успехом и
сообщением «пропуск».

**Структура:** `src/render/*` — чистые функции рендера (тестируются без Obsidian);
`src/reading.ts` — `registerMarkdownPostProcessor`; `src/main.ts` — жизненный цикл.

### Публикация

- Версия задаётся в `manifest.json` и дублируется в `package.json`
  (`version:bump` держит их синхронными); `versions.json` сопоставляет версию с
  `minAppVersion`.
- Теги — числовые (`0.2.15`, без префикса `v`) и обязаны совпадать с
  `manifest.json`: иначе Obsidian не сопоставит релиз с плагином.
- Репозиторий на GitHub — `RUV64/vl-markdown` (единственный remote; зеркал нет).
  GitHub Actions собирает плагин и прикрепляет `main.js`, `manifest.json`,
  `styles.css` к GitHub Release.
- `pnpm run build` собирает версионированную раскладку
  `release/vl-markdown-v.<version>/vl-markdown/` (`main.js`, `manifest.json`,
  `styles.css`, `LICENSE`) и рядом `release/vl-markdown-v.<version>.zip` — как в
  ruTypographOB.

Подробности: [`.github/workflows/howto.md`](.github/workflows/howto.md) и
[Публикация в Obsidian Community](docs/community-plugins-submission.md).

### Документация для разработки

- [База знаний: плагин Obsidian «VL Markdown» (`vl-markdown`)](KNOWLEDGE.md) — база знаний: архитектура, особенности DOM
  Obsidian, диагностика и журнал шагов, ограничения, история версий.
- [План работ: плагин Obsidian `vl-markdown` (следующий этап)](docs/etc/vl-markdown-plugin-plan.md) — план
  следующего этапа (P1–P27).
- [Плагин `vl-markdown`: сверка со спекой, расхождения и план](docs/etc/vl-markdown-plugin-review.md) — сверка
  со спекой и план R0–R6.
- [`docs/etc/test-vault/`](docs/etc/test-vault/) — тестовый vault с чек-листом.

### Лицензия

[MIT](LICENSE) © 2026 Yuri Rodionov. Встроенные зависимости:
[`markdown-it`](https://github.com/markdown-it/markdown-it) (MIT) и
[`markdown-it-myst-extras`](https://github.com/rowanc1/markdown-it-myst-extras) (MIT).
