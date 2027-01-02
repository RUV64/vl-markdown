# Переиспользование парсера через публичный API

Исследование: насколько парсер VL Markdown можно вынести в публичный API
(`plugin.api`) и переиспользовать в других плагинах / вне Obsidian.

## Что такое «парсер» в проекте

Единого монолитного парсера нет — разбор разложен по слоям:

| Слой | Модули | Зависимости | Переиспользуемость |
|---|---|---|---|
| markdown-it конвейер | `render/pipeline.ts` (+ `registry.ts`) | `markdown-it`, `markdown-it-myst-extras` | **headless**, без Obsidian/DOM |
| Структурные парсеры | `fences`, `myst` (`parseDirectiveFences`), `mmd-table`, `grid-table`, `deflist`, `numlist`, `columns`, `math`, `code-regions`, `blockquote`, `csv` | чистые | **headless** |
| Индексы/резолвинг | `xref` (`collectLabels`), `citations` (`collectCitedKeys`), `note-index`, `roles`, `inline-roles`, `role-inline` | чистые (HTML-строки) | **headless** |
| План Live Preview | `liveplan.ts` | чистый | **headless** |
| DOM-рендеры | `renderMmdTable`, `renderFenceNode`, `buildDefListFromSource`, `buildRoleHandlers`, `buildBibliography`, `buildIndexListFromTerms` … | нужен `Document` | **с переданным Document** |
| Obsidian-рендер | `directives.ts`, `reading.ts`, `livepreview.ts`, `env.ts`, `vault.ts` | `App`, `Component`, `MarkdownRenderer`, CM6 | только **внутри Obsidian** |

Из ~47 модулей `src/render/*` **37 без импорта `obsidian`**, 10 — с ним
(`directives`, `env`, `livepreview`, `reading-context`, `review-live` и т. д.).
Это и есть граница переиспользуемости.

## Текущее состояние API

До исследования `src/api.ts` отдавал только:
- `version`
- `parseFences(text)`
- `fenceAt(text, offset)`

То есть переиспользовался ровно один структурный парсер.

## Оценка по уровням

### Уровень A — headless (реализован)

Чистый разбор/рендер, без Obsidian и DOM. **Фeasible сейчас**, потому что
нужные модули не тянут `obsidian` (подтверждено: тесты `tests/api.test.ts`
исполняются в обычном Node без заглушки Obsidian).

Реализовано в `src/api.ts`:
- `apiVersion` (=2)
- `toIR(text): VlDocumentIR` — сериализуемая языко-независимая модель
  (см. `spec/vl-ir.schema.json`, `docs/parser-unification.md`);
- `parseDocument(text): VlParsedDocument` — агрегирует fences, directives,
  math, numlist, tables, grid, defLists, columns, labels, citedKeys;
- `collectLabels(text)`, `collectCitedKeys(text)`;
- `renderMarkdown(text)` — общий markdown-it конвейер → HTML;
- `renderInline(text)`.

Один экземпляр `MarkdownIt` создаётся на API (не на каждый вызов).
Тесты: `tests/api.test.ts` (+4).

Ограничения уровня A:
- `renderMarkdown` покрывает markdown-it часть (myst-block, colon-fence, mark,
  mmd-caption), но **не** директивы, роли, xref, math-фенсы — это DOM/Obsidian
  шаги (см. уровни B/C);
- `parseDocument` сканирует документ несколькими парсерами (`parseNumlist`,
  `collectLabels`, `collectCitedKeys`, `findTableBlockRanges`…) — O(n·парсеры).
  Для больших заметок стоит кэшировать результат по тексту.

### Уровень B — DOM (возможен, не вынесен)

Функции, которым нужен `Document` (`renderMmdTable(lines, {inline})`,
`renderFenceNode(doc, …)`, `buildDefListFromSource`, `buildRoleHandlers`,
`buildBibliography`, `buildIndexListFromTerms`). Потребитель может передать свой
`Document` (браузер/Obsidian) — API-обёртка возможна, но требует явного
`Document` в сигнатуре и не нужна для headless-сценариев. Рекомендация: не
тащить в `plugin.api` по умолчанию, а дать отдельный `api.renderInto(doc, …)`
при реальном запросе.

### Уровень C — Obsidian (только in-app)

Директивы (`renderDirective` → `MarkdownRenderer`), reading-постпроцессор и
Live Preview требуют `App`, `Component`, CM6. Их нельзя переиспользовать вне
Obsidian. Внутри Obsidian их можно отдать как `api.renderReading(text, el)`, если
`createApi` получит экземпляр плагина (`createApi(version, plugin)`). Сейчас
`createApi(version)` намеренно не тянет плагин, чтобы API оставался чистым.

## Блокеры и риски

1. **`obsidian` — external в сборке.** Прямой импорт `src/api.ts` вне плагина
   потребует пакета `obsidian`; поэтому публичный контракт — это объект
   `plugin.api` в рантайме, а не отдельный npm-пакет.
2. **Смешение слоёв.** Если в `api.ts` случайно импортировать модуль с
   `obsidian`, headless-тесты перестанут работать. Нужен «чистый» барьер:
   `api.ts` импортирует только модули без `obsidian`.
3. **DOM-глобали.** Часть «чистых» модулей опирается на `Document`/`document`
   (util-хелперы) — в Node их нет. Уровень A их не задействует, но при
   расширении легко наступить.
4. **Версионирование.** Формы `VlParsedDocument` и рендера нужно фиксировать;
   добавлен `apiVersion`.
5. **Дублирование сканов.** `collectLabels`/`collectCitedKeys`/`parseNumlist`
   прогоняются по всему тексту; для API лучше единый `buildNoteIndex`.

## Рекомендации

1. **Держать два контура:** «headless» (уровень A) — публичный и тестируемый без
   Obsidian; «in-app» (уровень C) — через `plugin.api` с экземпляром плагина.
2. **Единый `apiVersion`** и неизменяемые формы; при изменениях — инкремент.
3. **Кэш по тексту** для `parseDocument` (как `readNoteIndex`/`fenceCache`).
4. **Не выносить DOM-функции** в общий API, пока нет запроса; при необходимости
   — `api.renderInto(doc, text, el)` с явным `Document`.
5. **Технический долг, связанный с кириллическими алиасами:** парсеры
   (`DIR_OPEN_RE`, `parseDirectiveFences`, `applyFencedDirectives`, роли в
   `live-inline.ts`) завязаны на ASCII-имена. Для алиасов потребуется widen
   регэкспов до `\p{L}` и общий резолвер алиасов — это затронет и публичный
   `parseDocument`/`parseFences`.

## Итог

- Переиспользование **headless-парсера через API — реально и уже реализовано**
  (`parseDocument`, `parseFences`, `renderMarkdown`, `renderInline`, индексы).
- **DOM-рендер** — возможно, но с явным `Document` и отдельным методом.
- **Obsidian-рендер** — только внутри плагина; вынос в headless потребует
  инъекции рендерера в `directives.ts` (крупнее и не окупается сейчас).
