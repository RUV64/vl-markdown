# База знаний: плагин Obsidian «VL Markdown» (`vl-markdown`)

> Документ для преемственности между сессиями. Держать в актуальном состоянии при
> изменениях плагина.
> Дизайн-док: `docs/vl-markdown-plugin.md`.
> Обзор кода и план R0–R6: `docs/etc/vl-markdown-plugin-review.md`.
> План следующего этапа: `docs/etc/vl-markdown-plugin-plan.md`.
> Разбор визуального теста: `docs/etc/vl-markdown-test-findings.md`.
> Сравнение с `mystmd-syntax` (VS Code): `docs/etc/myst-vscode-comparison.md`.
> Канон диалекта: `docs/vl-markdown-pure.md`.
> Родственные плагины: `vl-tools` (`~/Документы/vl-tools`,
> общие утилиты редактора + тулбар) и `vl-collab`
> (`~/Документы/obsidian-plugins/obsidian-vl-collab`, примечания и сообщения).

## 1. Что это

Плагин Obsidian, который **в режиме просмотра (preview) и live edit** отображает
конструкции **VL Markdown Pure** так же, как их собирает VaultLine. Только
просмотр: сборка/печать — за VaultLine, Python не нужен.

- **Каталог:** `vlm/`
- **id / имя:** `vl-markdown` / «VL Markdown» (переименован из `markdown-vl` /
  `obsidian-markdown-vl`)
- **Установленная копия в vault:** `~/Документы/vline/docs/.obsidian/plugins/vl-markdown/`
- **Сборка:** `release/vl-markdown-v.<version>/vl-markdown/` + рядом
  `release/vl-markdown-v.<version>.zip` (gitignore: `release/`, `main.js`, `.tmp/`)
- **Текущая версия:** смотрите `manifest.json` (на момент письма — 2.3.0; каждая
  сборка получает свою версию, см. §2).

## 2. Команды

```bash
cd vlm
pnpm install
pnpm run typecheck   # tsc --noEmit
pnpm run lint        # официальный линтер Obsidian (eslint-plugin-obsidianmd)
pnpm test            # node --test (linkedom) — сейчас 174 passed
pnpm run build       # esbuild production → release/vl-markdown-v.<version>/ + zip
pnpm run dev         # esbuild watch

pnpm run check          # ГЛАВНАЯ проверка: typecheck + тесты + линтер + 4 стенда + ссылки
pnpm run smoke:reading  # стенд: секция = обёртка <div> (vault: docs/etc/test-vault)
pnpm run smoke:reading:element  # стенд: секция = сам блок (Obsidian отдаёт и так)
pnpm run smoke:reading:broken   # стенды с «поломками» (deflists, code)
pnpm run check:vault    # ссылки/якоря/вложения тестового vault

pnpm run version:bump   # поднять патч-версию (manifest/package/versions)
pnpm run deploy:vault   # разложить release/vl-markdown-v.<version> в vault
pnpm run release:local  # bump + build + deploy — одна команда на итерацию
```

### Стенд чтения (`scripts/smoke-reading.mjs`)

Obsidian API заменён заглушками (`scripts/stubs/`), DOM собирает linkedom,
markdown — markdown-it; плагин берётся **собранный**
(`release/vl-markdown-v.<version>/vl-markdown/main.js`), поэтому сначала
`pnpm run build` (или `release:local`). Стенд прогоняет пост-процессор по всем заметкам
`docs/etc/test-vault`, считает разметку в результате и сверяет с
ожиданиями `EXPECT` (минимумы на заметку).

Режимы (важно: Obsidian отдаёт секции по-разному, проверяем оба):

| Ключ | Что эмулирует |
|---|---|
| `--section-root=wrapper` | секция — обёртка `<div>`, внутри абзацы/таблицы |
| `--section-root=element` | секция — сам блок (абзац, таблица, `pre`) |
| `--break=deflists` | в абзаце определения остаётся только строка термина |
| `--break=code` | из блоков кода вырезаны строки с `%%` |

Ещё ключи: `--show=<regex>` (печатать HTML подходящих секций), `--vault=`,
`--notes=`, `--bundle=`. Код возврата 1 — упал шаг или не выполнено ожидание;
если каталога заметок нет (например, в CI) — печатает «пропуск» и выходит с 0.

**Как добавить новый режим поломки:** в `scripts/smoke-reading.mjs` есть
`breakMode` — там же правится DOM до прогона (см. примеры `deflists`/`code`), и
при необходимости добавляется проверка в конце файла.

### Диагностика в самом Obsidian

- **«VL: Диагностика»** — версия плагина и включённые шаги (проверка, что
  загружена именно эта сборка).
- **«VL: Диагностика документа»** (`src/diagnostics.ts`) — отчёт по активной
  заметке в буфер обмена: режим окна, счётчики нашей разметки, фрагменты DOM
  «похоже на необработанное» (с цепочкой предков) и **журнал шагов**.

**Журнал шагов** (`src/debug.ts`) — главный инструмент отладки «не рендерится»:
каждая секция пишет, каким корнем пришла и что нашли шаги. Примеры строк:

```
секция: div.el-p 12-13: Термин : Определение термина.
def-lists: корень DIV, кандидатов 1, <dl> 0; не распознан: «Термин ⏎ »
def-lists: по исходнику: «Термин» → <dl> (1 опр.)
def-lists: ! результат перезаписан: было 1, осталось 0, текст: …
repass: секция 37-39: по исходнику разметка есть, в DOM нет — повтор через кадр
restore-code: восстановлено блоков кода: 1
xrefs: склеено тегов 1, ссылок 0 → 1
math-labels: перерисовка секции …      (шага больше нет, оставлено для истории)
```

Порядок отладки: перезапустить Obsidian (или перевключить плагин) → открыть
заметку в **Reading** → «VL: Диагностика документа» → смотреть журнал и цепочки
предков. Это уже дважды экономило раунд догадок.

### Проверка vault

- `scripts/check-vault-links.mjs` — `[[Заметка#Заголовок]]`, `[[#^блок]]`,
  `[[Заметка#^блок]]`, пути картинок: цель должна существовать.

### Линтер

Официальный — `eslint-plugin-obsidianmd` 0.6.0 (`~/Документы/github/eslint-plugin`),
конфиг `eslint.config.mjs` (`obsidianmd.configs.recommended`); `scripts/` в
`globalIgnores` (Node-инструменты). Предупреждение
`settings-tab/prefer-setting-definitions` снято: настройки декларативные,
`minAppVersion` = 1.13.0 (см. §7).

## 3. Архитектура

Точки интеграции (`src/main.ts`):
- `registerMarkdownPostProcessor(readingProcessor(plugin))` — reading view;
- `registerEditorExtension(livePreviewExtension(plugin))` — live preview (CM6);
- команды «VL: Диагностика» / «VL: Диагностика документа»;
- сброс кэшей по `vault.on("modify"|"delete")`.

### 3.1. Модули

Чистые (тестируются без Obsidian, `tests/*.test.ts`):

| Модуль | Что |
|---|---|
| `render/pipeline.ts` | единый markdown-it + реестр md-плагинов (саморегистрация, `setMdPluginOrder`) |
| `render/registry.ts` | реестры md-плагинов и LP block-pass (`register/list/setOrder`) |
| `render/order.ts` | фазы/сортировка (`phase → order → after → id`) |
| `render/directive-registry.ts` | чистый реестр директив (саморегистрация/диспетчер) |
| `render/reading-order.ts` / `render/reading-pass-registry.ts` | явный порядок/реестр проходов чтения (`setReadingPassOrder`) |
| `render/role-registry.ts` / `render/role-handlers.ts` | реестр имён ролей + общая фабрика role-handlers |
| `render/env.ts` | общий `buildEnv` (frontmatter+defines) для reading/LP |
| `render/constructs/index.ts` | единая точка импорта саморегистраций (подключается из `main.ts`) |
| `render/mmd-table.ts` | MMD-таблицы: caption (в т.ч. алиасы `Table:`/`:` + метка), colspan, rowspan, multibody, `+` в разделителе; `tableCaption`, `parseTableCaption` |
| `render/grid-table.ts` | grid-таблицы Pandoc `+---+` |
| `render/fences.ts` | разбор `:::` и сеток **из исходника**, `renderFenceNode`, `applyFencesToSection` |
| `render/blocks.ts` | `///`, fenced div, `> [!multi-column]`, `queryAll` (выборка с корнем), `restoreCodeBlocks` |
| `render/code-regions.ts` | `codeLineMask`, `parseCodeFences`, `inlineCodeRanges` |
| `render/deflist.ts` | `<dl>`: DOM-путь (`splitIntoLines`/`isDefinitionList`/`buildDl`/`applyDefinitionLists`), исходник (`parseDefListRanges`, `buildDefListFromSource`, `plainInline`) |
| `render/numlist.ts` | иерархический список `:::{numlist}`: разбор по исходнику (`parseNumlist`, `parseNumlistScheme`, `renderCounter`), стили `a/A/б/Б/i/I/1/x/X`, `nodot` |
| `render/numlist-dom.ts` | отрисовка секции `numlist` (скрытие директивы, пункты с номерами, пункты-заголовки) |
| `render/labels.ts` | `constructLabel` — подписи конструкций для Live Edit |
| `render/liveplan.ts` | `planLiveBlocks` — **план блоков** Live Edit (что, где, какая подпись), `tableHasVlMarkup` |
| `render/myst.ts` | MyST: разбор опций/тела, `parseDirectiveFences`, `listTableToMarkdown`, `glossaryEntries`, `ADMONITIONS`, `evalCondition`, `resolveConditional`, `collectIndexTerms`, `parseSnippets`, `directiveConstruct` |
| `render/subst.ts` | подстановки `{{ … }}` (фильтры, сниппеты, `parseDefines`) |
| `render/math.ts` | `parseMathFences` (```` ```math ````) |
| `render/images.ts` | alt-подписи, атрибуты строчных картинок (`attrs_inline`: `.class`/`#id`/`width`/`height`/`align=left\|right`), `resolveDataUriInline` (`data:image/…![[file]]…`) |
| `render/attributes.ts` | `{#id}`/`{.class}`/`{-}`/`^ref` (юникод-идентификаторы, `\p{L}`) |
| `render/xref.ts` | метки `{#kind:label}`/`(label)=`/`:name:`, ссылки `[#…]` (терпимы пробелы), `unwrapBracketTags`, `resolveLabel` |
| `render/roles.ts`, `refs.ts`, `index-term.ts`, `citations.ts`, `chips.ts`, `columns.ts`, `embeds.ts` | роли, указатель, цитаты, чипы, колонки, трансклюзия блоков с не-ASCII id |
| `author/catalog.ts` | каталог конструкций из `src/constants/catalog.json` (типы и чистые функции: `applyInsertable`, `filterInsertables`…, `slugify`) |
| `output-mode.ts` | `outputModeState` — режим вывода (`reading`/`live`/`source`) → патч состояния `MarkdownView` |
| `i18n/core.ts` | локализация: словари `locales/{ru,en}.json`, `t()`, `localizedKey()`, `setLocale()` |
| `vl-tools.ts` | провайдер для панели `vl-tools` (VL-контракт, уровень 1): `buildVlProvider`, `publishProvider`/`unpublishProvider` |

С Obsidian API: `render/directives.ts` (рендер директив через `MarkdownRenderer`),
`render/livepreview.ts` (виджеты и слабая разметка), `reading.ts` (конвейер
чтения), `vault.ts` (заметки/`.bib`/вложения), `diagnostics.ts`, `debug.ts`,
`settings.ts`, `util.ts`, `author/register.ts` (команды, мастера, режимы вывода —
в т.ч. `setOutputMode`), `i18n/index.ts` (`detectLocale` через `getLanguage`).

### 3.2. Порядок шагов reading view (`reading.ts`)

1. `info` = `ctx.getSectionInfo(el)` (нужен почти всем шагам).
2. `restore-code` — возврат текста блоков кода, из которых Obsidian вырезал `%%`.
3. `page-break` (`///`)
4. `numlist` — `applyNumlistToSection`: директива `:::{numlist}` скрывается, пункты
   `;`/`## ;` получают номера (разбор по исходнику — до `fenced-divs`, чтобы
   `:::{numlist}` не стал контейнером)
5. `fenced-divs` — `applyFencesToSection` (сетки/`:::` из исходника целиком)
6. `columns` (`> [!multi-column]`)
7. `def-lists` — `applyDefinitionLists`, при неудаче — по исходнику секции
8. `data-uri-images`, `image-captions`
9. `math-fences` (```` ```math ````)
10. `block-embeds` — `![[Заметка#^id]]`, который Obsidian не разрешил (не-ASCII id)
11. `attributes`, `roles`, `directives` (`{index}`/`{bibliography}` тоже внутри)
12. `xrefs` (`unwrapBracketTags` → `applyXrefs`), `anchors` (`fixInternalAnchors`)
13. `substitutions`, `chips`
14. `mmd-tables`, `grid-tables`, затем `table-inline` — повторный прогон
    ролей/ссылок/подстановок/чипов по **собранным таблицам** (иначе VL-разметка
    в ячейках не обрабатывается, ведь таблицы собираются последними)
15. `repass` — если по исходнику разметка есть, а в DOM наших элементов нет,
    проход повторяется один раз через кадр (шаги идемпотентны; ограничение —
    `el.dataset.vlRepass`). Закрывает класс «Obsidian отдал секцию до того, как
    дозаполнил DOM».

Каждый шаг изолирован: `step()` ловит исключение и пишет в журнал, остальные шаги
продолжают работу.

### 3.3. Live preview (`livepreview.ts`)

`StateField<DecorationSet>` + `Prec.highest`.

- **План блоков** — `planLiveBlocks` (`render/liveplan.ts`, чистая функция,
  покрыта `tests/liveplan.test.ts`); `build()` только превращает план в
  декорации и смотрит на курсор (`isEditing`).
- **Кэш разбора** — `parseNote`: окружение, метки (с номерами строк) и план
  зависят только от текста/настроек/файла, при движении курсора берутся готовыми.
- **Единый блочный виджет** `BlockWidget` → `.vl-block`: рамка по наведению и
  подпись конструкции в правом верхнем углу (`.vl-block-edit`); клик по подписи —
  курсор в исходник. Виджеты: MMD- и grid-таблицы, таблицы с VL-разметкой,
  колонки, ```` ```math ````, `///`, fenced div (в т.ч. алиас `{.page-break}`),
  списки определений, пункты `:::{numlist}`, MyST-директивы.
- **Интерактивные блоки** (`interactive: true` — директивы, таблицы и колонки с
  VL-разметкой): клик по ссылке внутри ведёт к объявлению метки
  (`BlockOptions.resolveLabelLine`), клик мимо ссылок — в исходник блока,
  выделение текста не мешается.
- **Ячейки таблиц и колонок** рендерит `MarkdownRenderer` Obsidian (поэтому
  внутри ячеек живы wikilinks, `==`, `#теги`) + VL-шаги по DOM
  (`fillCells`: `unwrapBracketTags` → `applyXrefs` → `applyRoles` → `applyChips`).
  Причина: Obsidian рисует таблицу своим виджетом и наши инлайн-декорации внутри
  перекрытого диапазона не видны.
- **Картинка `data:image/…![[file]]…`** — `DataUriImageWidget` (иначе Obsidian
  показывает «битую»).
- Вне курсора VL-синтаксис — слабая разметка: `.vl-cm-attr`
  (`{#id}`/`{.class}`/`{-}`/`^ref`), `.vl-cm-fence` (`:::`), `.vl-cm-chip`
  (`{{ … }}` и алиасы `{page}`…); внутри инлайн-кода (`inlineCodeRanges`) ничего
  не подсвечивается. Инлайн-роли `{ref}`…`` и ссылки `[#kind:label]` рендерятся
  (`InlineWidget`), клик — переход к объявлению метки.
- **Директива `:::{numlist}`** — служебная строка: скрывается целиком
  (`Decoration.replace`). Пункты — отдельные виджеты `.vl-numlist-item`; внутри
  виджета `applyXrefs` скрывает `{#sec:…}` и рисует `[#sec:…]`.
- `scrollPreserveExtension` (на `EditorView.scrollSnapshot`) сохраняет прокрутку
  при переключении Live Preview ↔ Source.

## 4. Что реализовано

| Конструкция | Reading | Live | Модуль |
|---|---|---|---|
| MMD-таблицы (caption/`\|\|`/`^^`/multibody/`+`), подпись **под** таблицей | ✅ | ✅ (виджет) | `mmd-table` |
| Подписи-алиасы `Table: …` / `: …`, метка в строке подписи | ✅ | ✅ | `mmd-table` |
| Grid-таблицы Pandoc | ✅ | ✅ (виджет) | `grid-table` |
| `///` и алиас `::: {.page-break}` | ✅ | ✅ (виджет) | `blocks`, `fences` |
| Fenced divs `::: {.class}`, сетка `::::{grid} N` + `:::{grid-item}` | ✅ | ✅ (виджет) | `fences` |
| Список определений `Термин` + `: Определение` | ✅ `<dl>` | ✅ (виджет) | `deflist` |
| Иерархический список `:::{numlist}` + `;` | ✅ | ✅ (виджет) | `numlist`, `numlist-dom` |
| `:::{div} text-center\|text-end\|text-justify` | ✅ | ✅ | `blocks`/`fences` |
| Атрибуты `{#id}`/`{.class}`/`{-}`/`^ref` (кириллица тоже) | ✅ (скрыты) | слабая разметка | `attributes` |
| Картинки: alt-подпись под картинкой | ✅ | — | `images` + CSS `.vl-figure` |
| Атрибуты строчной картинки `{align=… width=… .class #id}` (`float` — обтекание) | ✅ | — | `images` + CSS `.vl-float-*` |
| Вынос на поля: `{figure}:figclass: margin` / `{margin}` / `:::{margin}` | ✅ | — | `directives`, `fences` + CSS `.vl-margin` |
| `data:image/…![[file]]` | ✅ | ✅ (виджет) | `images`, `livepreview` |
| Формулы: `$…$`, `$$…$$`, `$$…$$` + `{#eq:}` отдельной строкой, ```` ```math ```` | ✅ | ✅ (виджет для `MathFence`) | `math`, CSS |
| Кросс-ссылки `{#kind:label}`/`(label)=`/`[#…]`/`{ref}`/`{numref}` | ✅ | ✅ (инлайн, клик → объявление) | `xref`, `roles` |
| Роли `{term}` / `{doc}` | ✅ | ✅ | `refs` |
| Ссылки `[[#якорь]]`, `[[#^блок]]` (клик) | ✅ | — | `fixInternalAnchors` |
| Трансклюзия блока `![[Заметка#^id]]`, в т.ч. не-ASCII id | ✅ (плагин, если Obsidian не смог) | Obsidian | `embeds` |
| Указатель `{index}` (роль + директива) | ✅ | ✅ | `index-term` |
| Цитаты `{cite}`/`{bibliography}` (фолбэк) | ✅ | — | `citations` |
| MyST-директивы (см. §5) | ✅ | ✅ (правка по клику) | `myst`, `directives` |
| Подстановки `{{ … }}` (frontmatter + defines + сниппеты) | ✅ | чипы | `subst` |
| Build-time чипы, алиасы `{page}`…`{name}` | ✅ | чипы | `chips` |
| VL-разметка внутри ячеек **таблиц** | ✅ (`table-inline`) | ✅ (0.2.13) | `reading`, `livepreview` |
| VL-разметка внутри ячеек **колонок** | ✅ | ✅ (0.2.14) | `reading`, `livepreview` |
| Диагностика: версия/шаги, отчёт по документу, журнал | ✅ | ✅ | `diagnostics`, `debug` |
| Редакционные примечания `span.vl-review` (разметку пишет `vl-collab`) | ✅ | — | `render/review`, `reading` |

### 4.1. Редакционные примечания (привязка к `vl-collab`)

Разметку `span.vl-review` (атрибуты `data-author`, `data-note`, `data-to`,
`data-color`, `data-mode="margin"`) **создаёт `vl-collab`**; `vl-markdown` только
**отображает**:

- `src/render/review.ts` — чистое ядро: `reviewInfo` (чтение атрибутов),
  `colorFromName` (детерминированный `hsl` из имени — совпадает между машинами),
  `reviewColor` (`data-color` → иначе из имени), `reviewText` («автор → кому:
  примечание»), `resolveReviewColor`. Тесты: `tests/review.test.ts`.
- `src/reading.ts` — шаг `review-notes`: цвет в CSS-переменную `--vl-review-color`,
  подсказка по наведению, **поповер по клику** (закрытие — клик вне/Esc), кнопки
  «Изменить/Убрать», режим `data-mode="margin"` (вынос на поля).
- `styles.css` — подчёркивание `--vl-review-color`, маргинальный бокс, стиль
  поповера. Без `vl-markdown` текст читается (HTML + подчёркивание), поповер не
  работает.

Владелец цвета — тот, кто знает vault-конфиг: **`vl-collab`** (`_vl-collab.json`,
поле `authors`). `vl-markdown` **не перезаписывает** уже заданный
`--vl-review-color` (`resolveReviewColor`), поэтому итоговый цвет стабилен
независимо от порядка пост-процессоров.

### 4.2. Авторинг VL-конструкций (`src/author/`, миграция из `vl-tools`)

Вставка конструкций переехала из `vl-tools` сюда (знание диалекта — рядом с
рендером).

- `src/author/catalog.ts` — каталог конструкций (`CONSTRUCTS`), `Insertable`,
  `allConstructs`, `filterInsertables`, `applyInsertable`, `previewText`,
  `filterByCategory`, `activeWrapIds`, `slugify`.
- `src/author/palette-modal.ts` — палитра вставки (поиск, превью).
- `src/author/convert.ts` + `grid-modal.ts` + `frontmatter-modal.ts` — мастера.
- `src/author/strip.ts` — `stripVlMarkup`; `src/author/recognize.ts` —
  VL-умные действия (`{figure}`, `{cite}`, метка) + `src/author/suggest-modal.ts`.
- `src/author/register.ts` — команды `vl-insert` (палитра), `vl-grid-wizard`,
  `vl-frontmatter-wizard`, `vl-strip-markup`, `vl-smart-action`, режимы вывода
  `vl-mode-reading`/`vl-mode-live`/`vl-mode-source`; настройка `commandMode`
  (`off`/`grouped`/`all`) — чтобы **не засорять список команд** (`off` = только
  палитра). Названия — через i18n.
- Тесты: `tests/author-*.test.ts`.

**Интеграция с `vl-tools`** (`src/vl-tools.ts`, VL-контракт, уровень 1): при
загрузке (и по `onLayoutReady`) публикуется провайдер групп и обработчиков
(кнопки панели с иконками и локализованными названиями), при выгрузке —
`unregisterHandlers("vl-markdown")`. См. `docs/vlt-recommends.md` (выполнено в
2.3.0). Каталог конструкций и карты иконок вынесены в JSON
(`src/constants/catalog.json`, `src/constants/icons.json`).

## 5. MyST-директивы (`directives.ts`)

- **Выноски** → callout `> [!type]`: `note`, `tip`/`hint`, `important`,
  `warning`/`caution`/`attention`, `danger`/`error`, `seealso`/`info`, `todo`,
  `abstract`/`summary`/`tldr`, `example`, `quote`/`cite`, `success`/`check`/`done`,
  `question`/`help`/`faq`, `failure`/`fail`/`missing`/`bug`, `dropdown`,
  `admonition` (`:class:`), `versionadded`, `versionchanged`.
- **`{only}`/`{if}`** — условие вычисляется (`evalCondition`): `==`/`!=`/`<`/`>`,
  `and`/`or`/`not`, имена из frontmatter + `defines` (настройка). В **reading**
  при ложном условии блок **скрывается** (как VaultLine); в **live** тело
  показывается (чтобы можно было править).
- **`{figure}`/`{image}`** → `<figure class="myst-figure">` (`:alt:`, `:name:` → id,
  `:width:`); `:align: left|right` — **обтекание** (`float`), `:figclass: margin` —
  **вынос на поля**.
- **`{margin}`** → `<div class="vl-margin">` (блок на боковом поле); форма
  `:::{margin}` — через `fences.ts` (класс `vl-margin`).
- **`{table}`** → подпись + таблица; **`{list-table}`** → GFM-таблица из списка.
- **`{code-block}`/`{code}`/`{code-cell}`** → код с подписью.
- **`{appendix}`** → `<section class="myst-appendix">`; **`{glossary}`** → `<dl>`.
- **`{bibliography}`** — список литературы (путь из arg/`:path:`/`:file:`/настройки).
- **`{review-comment}`** — в reading скрыт, в live — врезка.
- **`{include}`/`{literalinclude}`** — читают файл из vault; если файла нет — чип.
- **`{openapi}`/`{jsonschema}`/`{docstring}`/`{command-output}`/`{cli-help}`** —
  плейсхолдер `.vl-source-directive`.
- **`{index}`** — список терминов по **всей заметке**; **`{math}`** — `$$ … $$`.

Аргумент директивы (`{figure} assets/x.png`) берётся из исходника секции
(`ctx.getSectionInfo`), т.к. в DOM у code-блока только `language-{name}`.

## 6. Сборка / публикация

- **Площадка — только GitHub** (`RUV64/vl-markdown`); зеркал (GitLab и т.п.) нет.
  - `.github/workflows/`: `ci.yml` и `release.yml` — release собирает плагин по
    тегу, сверяет версию с `manifest.json` и прикрепляет `main.js`,
    `manifest.json`, `styles.css` к GitHub Release.
  - `scripts/validate-submission.mjs` (`pnpm run submission:check`) — локальная
    проверка готовности к каталогу.
  - `docs/community-plugins-submission.md` — порядок подачи заявки в каталог.
- `esbuild.config.mjs` собирает бандл сразу в версионированный каталог релиза
  (`release/vl-markdown-v.<version>/vl-markdown/main.js`), копирует туда
  `manifest.json`/`styles.css`/`LICENSE` и (в production) пакует каталог в
  `release/vl-markdown-v.<version>.zip` (`scripts/zip.mjs` — zip на `node:zlib`,
  без внешних утилит). `deploy:vault` раскладывает его в vault. `release/` —
  **gitignore** (поставляется через GitHub Releases, не в git).
- Версия: `manifest.json` + `package.json` + `versions.json` (правит `version:bump`).
- **Правило сессии:** каждая сборка, которую отдаём на проверку, имеет свою
  версию (`release:local`), а в тексте отчёта указывается строка из
  «VL: Диагностика» — иначе невозможно понять, какая сборка загружена.

## 7. Решения и ограничения (в т.ч. особенности Obsidian)

### Особенности DOM Obsidian (проверено диагностикой, не догадки)

- **Мягкий перенос** в абзаце — это `<br>` **плюс текст с ведущим `\n`**:
  `<p dir="auto">Термин<br>\n: Определение термина.</p>`. Из-за `\n` в разборе
  появляется лишняя пустая строка → проверки обязаны игнорировать пустые строки
  (`meaningfulLines` в `deflist.ts`).
- **Секция — это либо обёртка, либо сам блок.** Obsidian вызывает пост-процессор
  и с `el` = `<div class="el-p">`/`el-div`/`el-table`/`el-pre`/`el-blockquote`, и
  с `el` = сам абзац/таблица/`pre`. Поэтому все выборки идут через
  `util.queryAll(root, sel)` — с включением корня.
- **DOM может быть не готов** в момент вызова пост-процессора (абзац есть, строк
  определения в нём ещё нет). Отсюда шаг `repass` (см. §3.2) и фолбэки по
  исходнику секции (`def-lists`, `restore-code`).
- **Теги.** Obsidian видит в `[#fig:logo]` тег и рвёт текст узлами. Формы две:
  тег `#fig` + текст `:logo]` **или** тег `#fig:logo` + `]` — `unwrapBracketTags`
  поддерживает обе.
- **`%%` вырезается и внутри блоков кода** (комментарии обрабатываются раньше
  фенсов) — текст восстанавливается из исходника (`restore-code`).
- **data-URI процентно кодируется** — перед разбором `![[file]]` идёт
  `decodeURIComponent`.
- **Идентификаторы блоков у Obsidian ASCII-only**: `^блок-вложения` он не находит
  (`![[Заметка#^блок-вложения]]` → «Не удалось найти»), поэтому такие вложения
  раскрывает сам плагин (`block-embeds`). Для `[[#^блок-id]]` внутри заметки
  якорь ставит `attributes`/`fixInternalAnchors`.
- **Пути картинок в markdown-ссылках** Obsidian разрешает от корня vault, а не от
  заметки — в тестовом vault пути поэтому полные
  (`vl-markdown/test-vault/assets/pixel.svg`); у `![[…]]` и в директивах
  достаточно имени файла.
- **`-`-строки таблиц** Obsidian рисует своим виджетом: любые наши инлайн-штрихи
  внутри перекрытого диапазона не видны → таблицы с VL-разметкой рисуем сами
  (§3.3).
- **Заголовок с `{#id}`**: `metadataCache` Obsidian берёт текст заголовка
  **вместе с `{#…}`** → `[[Заметка#Заголовок]]` не резолвится («не удалось
  найти»). Плагин метаданные не правит. Обход: не ставить `{#id}` на заголовок,
  а `(label)=` **перед** ним (текст заголовка остаётся чистым).
- **`%%` в блок-комментарии** (даже внутри инлайн-кода) **завершает** комментарий
  у Obsidian — остаток строки становится видимым. Плагин это не правит.
- **`%%` внутри `$$…$$`** Obsidian вырезает до рендера — не восстановить
  (в блоках кода восстанавливается). Внутри формул `%%` **не** комментарий.

### Ограничения, принятые сознательно

- **Формула с меткой в строке закрывающего `$$`** (`$$ … $$ {#eq:label}`) —
  Obsidian закрывающий `$$` не признаёт и «съедает» текст до следующей формулы.
  Перерисовка секции это лечила, но ломала вёрстку страницы → **убрана**.
  Канон в заметках: метка **отдельной строкой**. Плагин её видит, нумерует и
  ставит якорь.
- **`%%` внутри формулы** восстановить нельзя (текст вырезан до рендера) — в
  блоках кода восстанавливается, в формулах нет.
- **Списки определений в Live Edit не сливаются**: блоки исходника разделены
  пустой строкой, это разные виджеты. В Preview сливаются.
- **`{only}`/`{if}`**: без `defines` условия ложны (как в VaultLine). В Live Edit
  блок показывается всегда (чтобы править), индикатора ложности пока нет (P14).
- **`{index}`** собирает термины по всей заметке, якорь `#vlidx-<слаг>`.
- **`{table}`/`{list-table}`**: сквозной автонумерации нет — только подпись.
- **`{include}`** нормализует содержимое (CRLF→LF, срез краевых пустых строк).
- **Нумерация кросс-ссылок** — локальная по заметке (порядок объявлений), не как
  автонумерация VaultLine.
- **Рендер тел fenced-div** идёт нашим markdown-it (не `MarkdownRenderer`),
  поэтому Obsidian-специфика внутри таких тел может не отрисоваться; в ячейках
  таблиц и колонок (в Live) используется `MarkdownRenderer` — там она работает.
- **П.11**: `==…==`, `#тег`, `^blockref` в **Source mode** подсвечивает сам
  Obsidian; плагин в source-режиме ничего не делает.
- **`@label`** (короткая кросс-ссылка MyST) **не поддерживаем** — в каноне VL её
  нет (`{#kind:label}`/`[#kind:label]`/`{ref}`/`{numref}`). Решение P25.
- **Настройки — только декларативные (Obsidian 1.13+).** Спецификация в
  `src/settings-spec.ts` (чистая); из неё строится `getSettingDefinitions()`
  (настройки в поиске; значения читает/пишет
  `getControlValue`/`setControlValue` в `plugin.settings`). `minAppVersion` =
  1.13.0; императивный `display()`-фолбэк для более старых версий убран
  (совместимость со старыми версиями не поддерживаем).
- **`{cite}` без библиографии** рендерится нейтральным маркером `<cite>` и в
  Preview, и в Live (раньше Preview показывал сырой `{cite}`…``).
- **`{index}`** — одной колонкой (был двухколоночный grid).
- **Публикация в community plugins** — репозиторий `RUV64/vl-markdown` на GitHub
  (единственный remote, зеркал нет; `docs/community-plugins-submission.md`);
  заявка подаётся на `community.obsidian.md`.

## 8. Что осталось

> Пункты `P1`, `P2`, `P3`, `P13`, `P14`, `P19`, `P21` **закрыты** (см. §9, «Волна 8»).

- Прочее: слияние списков определений в Live — **сделано**
  (`mergeAdjacentDefLists`); декларативные настройки — **сделаны** (только
  декларативный API, Obsidian 1.13+, см. §7); CM-стенд Live — **сделан**
  (`scripts/stand-live.mjs`, `pnpm run stand:live`); автонумерация `Table N.` —
  **не сделана**.
- **Примечания:** закрыто — авторство в `vl-collab`, отображение в Live
  (`review-live.ts`) и кнопки «Изменить/Убрать» в поповере; владелец цвета
  `--vl-review-color` — `vl-collab` (`_vl-collab.json`); `vl-markdown` не
  перезаписывает заданный (`resolveReviewColor`).

## 9. История

- Переименование `obsidian-markdown-vl` → `obsidian-vl-markdown`, id
  `markdown-vl` → `vl-markdown` (`74f98cb`).
- **Волна 1:** div-выравнивание, fences из исходника, caption под таблицей,
  alt-подписи, data-URI, math, якоря, live-разметка и прокрутка (`74f98cb`,
  `844ef67`).
- **Волна 2:** MyST-директивы, подстановки, фикс якоря, метки `:name:` (`173ed08`).
- **Волна 3:** вычисление `{only}`/`{if}`; блок `.vl-block` с кнопкой-конструкцией;
  инлайн-роли и `[#kind:label]` в live; плейсхолдеры директив-источников;
  `{index}` по заметке; `{bibliography}` из файла; `{review-comment}` в live;
  defines + сниппеты + фильтры `text`/`escape`; фикс `{#kind:label}`.
- **Волна 0** (`bd3e304`, закрытие пробелов Pure): `<dl>` для определений,
  роли `{term}`/`{doc}`, алиасы `{page}`…, алиас `::: {.page-break}`.
- **Волна 4** (`2399268`, версия **0.2.0**): единая модель блочного виджета
  (`BlockWidget` + `render/labels.ts`), виджеты fenced div / списка определений /
  алиаса разрыва, `render/code-regions.ts`, `deflist.ts::parseDefListRanges`,
  `mmd-table.ts::tableCaption`, `charset: utf8`.
- **Волна 5 (0.2.1 … 0.2.14):** подписи-алиасы таблиц и метка в подписи, `+` в
  разделителе, VL-разметка в ячейках таблиц (сначала Preview, в 0.2.13 — Live),
  в ячейках колонок (0.2.14), алиасы `{page}` в Live, кириллица в
  `^id`/`{#id}`/`(метка)=`, трансклюзия блоков с не-ASCII id (`embeds.ts`),
  команды диагностики + журнал шагов (`diagnostics.ts`, `debug.ts`),
  восстановление `%%` в блоках кода, склейка Obsidian-тега в двух формах,
  терпимость к пробелу в `[#fig: label]`, процентное кодирование data-URI,
  картинка data-URI в Live, кэш разбора (`parseNote`), шаг `repass`,
  `queryAll` (секция может быть самим блоком), фолбэк определений по исходнику,
  стенд в четырёх режимах + проверка ссылок vault, команды `version:bump` /
  `deploy:vault` / `release:local`. **Убрана** перерисовка секции из-за формулы с
  меткой. Тесты: 110 → 166.
- **Волна 6 (канон e90bcba):** атрибуты строчных картинок (`attrs_inline`,
  Pure §6) — `applyImageAttributes`/`parseImageAttributes`: `.class`/`#id`/
  `width`/`height`/`align=left|right` (обтекание); `{figure}`/`{image}`:
  `:align: left|right` — `float`, `:figclass: margin` — вынос на поля; директива
  `{margin}` (+ `:::{margin}`) → `.vl-margin`; CSS `.vl-float-*`/`.vl-margin`.
  Тесты: 166 → 174.
- **Волна 7 (1.0.1 → 1.1.0, релиз `5c9a641`, тег `1.1.0`):** выполнен план
  P1–P25 (P5/P17 уже были; P20/P24/P25 зафиксированы решениями — см. §7);
  дев-документы и тестовый vault перенесены в `docs/etc/` (gitignore);
  репозиторий переведён на **GitHub-only** (`RUV64/vl-markdown`, зеркал нет).
  Тесты: 197 → 220.
  **T8** — отображение редакционных примечаний `span.vl-review`:
  `render/review.ts` (чистое ядро), шаг `review-notes` в `reading.ts` (цвет,
  подсказка, поповер по клику, `data-mode="margin"`), CSS `.vl-review*`, тесты
  `tests/review.test.ts`. Тесты: 220 → 224.
- **Волна 8 (закрытие §10 п.8, 12–15):** публичный API `vl-markdown`
  (`src/api.ts`, `this.api`); примечания в **Live** (`render/review-live.ts`:
  теги скрыты, подчёркивание цветом автора, `title`); кнопки «Изменить/Убрать» в
  поповере (`review-edit-modal.ts`, `unwrapReviewInSource`/`setReviewNoteInSource`);
  владелец цвета `--vl-review-color` (`resolveReviewColor` — не перезаписывать);
  идемпотентность `applyInlineAttributes`/`applyRoles` (P19). P1/P2/P3/P13/P14/P21
  подтверждены как реализованные (CI, кэш по `sourcePath`, глубина multi-column,
  `title` инлайн-виджетов, бейдж ложного условия, отладочные рамки). Тесты: 224 → 234.
  Слияние списков определений в Live (`mergeAdjacentDefLists`, §10 п.16).
  Тесты: 234 → 237.
  **Декларативные настройки** (`src/settings-spec.ts`, `getSettingDefinitions` +
  `getControlValue`/`setControlValue`, `display()` как фолбэк) и **CM-стенд Live**
  (`scripts/stand-live.mjs`, `pnpm run stand:live`, `livePreviewField`).
  Тесты: 237 → 240.
- **Релиз 1.2.0:** примечания в Live, кнопки правки в поповере, публичный API,
  декларативные настройки, слияние deflists, CM-стенд. Тег `1.2.0` запушен;
  GitHub Release собирает workflow.
- **1.3.0 (миграция авторинга):** VL-конструкции (каталог, палитра, мастера,
  снятие разметки, VL-действия) переехали из `vl-tools` в `src/author/`; настройка
  `commandMode`. Тесты: 240 → 256.
- **2.1.0 (без совместимости со старыми версиями):** убран `display()`-фолбэк
  настроек — только декларативный API Obsidian 1.13+ (`minAppVersion` 1.4.0 →
  1.13.0). Сборка релиза переведена на раскладку ruTypographOB: папка с номером
  версии + zip (`scripts/release-paths.mjs`, `scripts/zip.mjs`; `build.js` удалён).
- **2.2.0 (иерархические списки):** `:::{numlist} <стили>[,nodot]` + пункты
  `;` (уровень по отступу) и пункты-заголовки `## ; …` (уровень по `#`). Стили
  `a/A/б/Б/i/I/1/x/X`, `nodot`; разбор по исходнику. `render/numlist.ts`,
  `render/numlist-dom.ts`, шаг `numlist` в reading view, виджеты пунктов и
  скрытие директивы в Live, настройка `enableNumlist`. **Связка с xref:**
  `{#sec:label}` на пункте → метка с иерархическим номером (`[#sec:…]`/`{ref}`).
  Тесты: 256 → 273.
- **2.3.0 (интеграция с `vl-tools` + i18n):** выполнены рекомендации
  `docs/vlt-recommends.md` — провайдер обработчиков для панели `vl-tools`
  (уровень 1) из `onload()`/`onLayoutReady()` + снятие в `onunload()`
  (`src/vl-tools.ts`, группы «Вставка»/«Директивы»/«Роли»/«Метки»/«Подстановки»/
  «Сетки/контейнеры»/«Вид», по обработчику на элемент каталога); слой локализации
  (`src/i18n/`, `locales/{ru,en}.json`, настройка «Язык интерфейса»); команды
  режимов вывода `vl-mode-*`; константы — в JSON (`src/constants/catalog.json`,
  `icons.json`). Тесты: 273 → 288.
- **Спек-первый шаг (контракт ГОСТ-пакета; реализаций ещё нет):** в общий словарь
  добавлены `xrefKinds.doc` (`"док."`), директивы `objects`/`catalog`, секции
  `headingAttrs` (`subtitle`) и `substFilters` (`pure`/`engine`); кириллические
  алиасы `объекты`/`справочник`; в IR — необязательные поля `headings`/`footnotes`
  (`irVersion` не менялся); новая схема `spec/project-index.schema.json` (шифры/номера
  для превью). Кодоген выводит `HEADING_ATTR_NAMES`/`SUBST_FILTERS_PURE`/
  `SUBST_FILTERS_ENGINE`; тест `tests/spec-data.test.ts` расширен. Копии словарей и
  схем — в `vline/spec/`. Фикстуры под новые конструкции — следующим этапом.
  См. `spec/README.md` (раздел «Контракт „спек-первый“»). Тесты: 368.
- **Реализация IR-полей и заглушек (следующий шаг):** чистые парсеры
  `src/render/headings.ts` (`parseHeadings`) и `src/render/footnotes.ts`
  (`parseFootnotes`); IR `toIR` добавляет `headings`/`footnotes` **только когда
  они есть** (иначе IR не меняется); фикстуры `heading-attrs.md`,
  `footnote-inline.md`, `footnote-group.md`; тесты `tests/headings.test.ts`,
  `tests/footnotes.test.ts`. Заглушки `{objects}`/`{catalog}` — в списке
  плейсхолдеров `sourceBlock` (`directives/builtins.ts`). Осознанное расхождение
  `heading-attrs.md` (`labels`) добавлено в `spec/oracle/known-divergences.json`.
  Тесты: 378.
- **Чтение/Live + CLI + оракул (следующий шаг):** `attributes.ts` вешает `{.class}`
  на заголовок и снимает `key="value"` (`headingAttrs`) → `data-<key>`; новый
  DOM-проход `render/footnotes-dom.ts` (`applyFootnotes`, проход `footnotes`,
  порядок 145) рисует инлайн `^[…]` + `.vl-fn-list`; Live подсвечивает `key="value"`
  и `^[…]`. Оракул (`scripts/conformance.mjs`) сравнивает `headings`/`footnotes`
  (расхождений 0). Формат `project/documents.toml` — `spec/project-documents.schema.json`.
  В движке: команда `vaultline project-index` пишет `project/.vl-index.json`.
  Тесты: 378 (плагин), 17 + 22 (движок).
- **P2 (архитектура):** проходы чтения `footnotes`/`mmd-tables`/`grid-tables` вынесены
  в `constructs/{footnotes,tables}.ts` (`defineConstruct`); `mmd`-таблицы берутся из
  модели; кэш `parseModelCached` по `sourcePath` (+ `clearModelCache` в `invalidateCaches`);
  fuzz (`tests/parse-fuzz.test.ts`) и golden-DOM (`tests/footnotes-dom.test.ts`);
  атрибуты заголовков разбираются из сырого текста (кавычки в `key="…"`).
  В движке: модель проекта `_core/project_data.py` (YAML строгим загрузчиком + TOML-реестр),
  `vaultline project-validate`, индекс — проекция модели. Тесты: 386 (плагин).
- **Хвосты P2:** все проходы чтения вынесены в `constructs/*.ts` (`reading.ts` — только импорты);
  `grid`-таблицы и фолбэк `def-lists` берут данные из модели (`parseModelCached(..., inline)`);
  в движке `{objects}`/`{catalog}` рендерятся из `project_data` (`_core/project_render.py`
  + обработчик в `myst/preprocess.py`). Тесты: 386 (плагин), 77 (движок).
- **Контракт → submodule:** общий `spec/` вынесен в репозиторий `vl-remote`
  и подключён как submodule `spec/shared/` в обоих репозиториях; кодоген/тесты/
  конформанс читают `spec/shared/…`; локальный `spec:sync` и шаг CI убраны;
  CI клонирует submodule (`submodules: recursive` / `GIT_SUBMODULE_STRATEGY`).

## 10. Состояние проекта

- **Репозиторий:** `~/Документы/vlm` (GitHub `RUV64/vl-markdown`), ветка `main`,
  remote — **HTTPS** (`gh` credential helper; SSH-ключ — deploy key без прав).
- **Версия:** 2.3.0 (`manifest.json`/`package.json`/`versions.json`); релиз —
  тег `2.3.0`, Release собирает workflow `.github/workflows/release.yml`.
- **CI:** `.github/workflows/ci.yml` (typecheck + lint + тесты + build + smoke +
  `submission:check`); локально — `pnpm run check` (включая `stand:live`).
- **Тесты:** 288; стенды чтения (4 режима) и Live (`stand:live`).
