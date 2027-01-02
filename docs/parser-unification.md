# Два парсера VL: как объединить или переиспользовать

В проекте фактически **две независимые реализации одного диалекта** (VL/VaultLine
Markdown):

| | VaultLine (Python) | Плагин (TypeScript) |
|---|---|---|
| Путь | `/home/yuri/Документы/vline/src` | `/home/yuri/Документы/vlm/src` |
| Движок | `markdown-it-py` + `mdit_py_plugins` + BeautifulSoup | `markdown-it` (JS) + DOM Obsidian |
| Назначение | сборка документов: PDF/DOCX/ODT/HTML/MD/SITE | preview в Obsidian: reading + Live Preview (CM6) |
| Вход/выход | CLI `vaultline … -of pdf/html/md` | `plugin.api`, постпроцессор reading, CM6-расширение |
| Лицензия | **GPL-2.0-or-later** | **MIT** |
| Ядро разбора | `_core/mmd_tables.py`, `grid_tables.py`, `fenced_divs.py`, `page_break.py`, `crossref.py`, `myst/preprocess.py`, `code_mask.py` | `src/render/*.ts` (порты этих же модулей) |

Модуль TS местами прямо портирует Python: `mmd-table.ts` ← `_core/mmd_tables.py`,
`grid-table.ts` ← `_core/grid_tables.py`, `fences.ts` ← `_core/fenced_divs.py`,
`myst.ts` ← `_core/myst/preprocess.py`. То есть переиспользование уже
происходило — **копированием семантики, вручную**.

## Ключевой вывод

Полное объединение кода **нецелесообразно и рискованно** из-за:
1. **Лицензий**: GPL-2.0 (VaultLine) и MIT (плагин) несовместимы для слияния кода
   в одну кодовую базу без смены лицензии одной из сторон. Копирование
   GPL-кода в MIT-плагин — лицензионное загрязнение.
2. **Разных рантаймов**: Python (bs4, файловая система, WeasyPrint) vs
   Obsidian/JS (DOM, CM6, `app.vault`, `MarkdownRenderer`). Живой preview в
   плагине не может звать Python (латентность, `isDesktopOnly`, доставка).
3. **Разных движков markdown**: `markdown-it-py` и `markdown-it` JS по-разному
   токенизируют (deflist, attrs, сноски, math), хотя оба «markdown-it».
4. **Разного охвата**: Python умеет include/literalinclude, типографику
   (`_core/typo`), math→SVG/KaTeX, экспортные профили; TS — подмножество для
   предпросмотра (директивы-заглушки, `renderMath` Obsidian).

Поэтому «объединить» = **свести к общему контракту (спека + фикстуры + данные),
а не к одному коду**. Ниже — что переиспользуется реально.

## Что реально расходится (доказательства)

- **Роли.** Python: `ref|doc|numref|term|cite|index`
  (`_core/myst/preprocess.py:1084`). TS: `ref|numref|eq|prf:ref|proof:ref`,
  `cite:*` (19 вариантов), `term|doc|index|math`, плюс simple-роли
  (`sub/sup/kbd/…`) — `src/render/roles.ts`, `inline-roles.ts`. TS — надмножество.
- **Admonitions.** Python `_ADMONITION_KINDS` (14 имён,
  `_core/myst/preprocess.py:22`). TS `ADMONITIONS` — шире (hint, success,
  question, failure, bug, dropdown…), `src/render/myst.ts:12`.
- **Crossref kinds** совпадают: `fig|tbl|eq|sec|lst|app`
  (`_core/crossref.py:68` ↔ `src/render/xref.ts:56`), и подписи близки
  («рис.», «табл.», «листинг», «прил.») — хороший кандидат на общие данные.
- **Директивы.** Python рендерит include/literalinclude из ФС; TS показывает
  заглушку `«раскрывается при сборке VaultLine»` (`src/render/directives.ts:89`).
- **Math.** Python → SVG/KaTeX (`_core/math.py`); TS → `renderMath` Obsidian.
- **Типографика.** У Python есть движок `_core/typo`; в TS её нет.

## Варианты переиспользования (матрица)

| Вариант | Что даёт | Усилие | Риск | Вердикт |
|---|---|---|---|---|
| **A. Общий спек + фикстуры** | одинаковое поведение конструкций, ловит дрейф | низкое | низкий | **Делать первым** |
| **B. Общие таблицы данных** (admonitions, роли, crossref kinds→подписи, имена директив) в JSON, импорт/кодоген в оба репо | убирает расхождения без копирования алгоритмов | низкое | низкий | **Делать** |
| **C. Общий IR (JSON-модель документа)** — оба парсера эмитят, рендеры читают | единый контракт, инструменты, диффы | среднее | средний | Делать 2-м этапом |
| **D. Кросс-проверка в CI** (VaultLine CLI как oracle, `<file> -of md/html`) | автоматический контроль расхождений | низкое-среднее | низкий | Делать вместе с A |
| **E. Python как oracle для экспорта** (плагин зовёт CLI) | один парсер для печати | среднее | высокий (платформа/доставка) | Только desktop/CI |
| **F. Общее ядро на WASM (Rust/C)** | настоящая одна реализация | очень высокое | высокий | Не сейчас |
| **G. Слияние кода / транспиляция** | — | очень высокое | **лицензионный + семантический** | **Нет** |

## Рекомендуемый план (этапы)

### Этап 0 — зафиксировать общий «словарь» (вариант B)
Вынести в language-neutral JSON (один файл, оба репо читают/кодогенят):
- `admonitions`: имя → тип callout;
- `roles`: имя → вид (ref/cite/context/simple) и признак;
- `xrefKinds`: `fig|tbl|eq|sec|lst|app` → подпись (`рис.`, `табл.`, …);
- `directiveNames`: список поддерживаемых имён + класс (render/placeholder);
- `numlistStyles`, `math`-маркеры.
Сейчас это дублируется: `src/render/myst.ts`, `roles.ts`, `xref.ts` ↔
`_core/myst/preprocess.py`, `crossref.py`. Данные (не код) переиспользуемы
легально.

### Этап 1 — спек + фикстуры + CI-дифф (варианты A, D)
- Каталог `spec/fixtures/*.md` с эталонными **семантическими** ожиданиями
  (не пиксельный HTML): какие блоки/метки/роли/директивы найдены и как
  пронумерованы.
- Python-сторона: небольшой скрипт, печатающий тот же «семантический» JSON
  (по мотивам `_core/myst/lint.py`/`markdown_pipeline.py`).
- TS-сторона: `api.parseDocument(text)` уже отдаёт структуру
  (`src/api.ts`, см. `docs/parser-api.md`).
- CI: `node scripts/conformance.mjs` сравнивает JSON двух парсеров на корпусе
  и падает при дрейфе. Oracle для HTML — `vaultline <file> -of html` (если
  установлен; иначе skip).

### Этап 2 — общий IR (вариант C)
Определить минимальную JSON-модель документа (блоки с `startLine/endLine` +
payload: `fence`, `directive`, `table`, `grid`, `deflist`, `numlist`, `math`,
`columns`, `label`, `cite`). Оба парсера эмитят IR; рендеры (reading/LP/экспорт)
читают IR. Это же — публичный API (`apiVersion`).

### Этап 3 — выравнивание профилей markdown-it
Согласовать набор плагинов и их порядок (deflist, attrs, front_matter,
dollarmath/math, footnotes, typographer). Это не «общий код», но убирает
различия парсинга на уровне движка.

### Этап 4 (опционально) — Python как oracle экспорта
Для печати PDF/DOCX оставить VaultLine единственным; плагин при экспорте
(desktop) может звать CLI или принимать готовый файл. Для live preview —
только TS.

## Что сделать прямо сейчас (низкое сопротивление)

1. Завести `spec/` с JSON-словарями (admonitions/roles/xrefKinds/directives) и
   подключить TS к нему кодоген-скриптом; на стороне VaultLine — читать тот же
   JSON.
2. Расширить `scripts/conformance.mjs`: `api.parseDocument` ↔ семантический JSON
   из Python на 5–10 фикстурах (таблицы, grid, fenced div, page-break, xref,
   роли, директивы).
3. В `docs/` зафиксировать «диалект VL» (грамматика конструкций + примеры) —
   единый источник истины для обеих реализаций.

## Риски и предостережения

- **Лицензии**: не переносить GPL-код в MIT-плагин; переиспользовать только
  спецификацию, фикстуры и данные (факты/имена/подписи).
- **Оракул ≠ эталон для preview**: HTML VaultLine (Paged/WeasyPrint-профиль) и
  Obsidian-HTML не совпадут побайтово; сравнивать семантику (структура/номера),
  а не разметку.
- **Дрейф неизбежен** без CI-диффа — поэтому этап 1 важнее этапа 2.
- **Кириллические алиасы** (отдельная задача) потребуют общего списка имён в
  `spec/` и widen регэкспов до `\p{L}` в обоих парсерах — это естественно
  ложится на этап 0.

## Итог

Объединять **код** двух парсеров не нужно и опасно (лицензия + рантаймы +
движки). Максимальное переиспользование достигается так:
**общий словарь данных → общий спек и фикстуры → общий IR**, при этом
реализации остаются раздельными (Python — экспорт, TS — preview).

---

## Статус реализации (этапы 1–4)

- **Этап 1 — спек + фикстуры + CI-дифф:** `spec/` (`data/constructs.json`,
  `fixtures/*.md` + `*.expected.json`), `tests/conformance.test.ts`,
  `scripts/conformance.mjs`. Эталоны обновляются `pnpm run conformance:update`.
  Конформанс добавлен в `pnpm run check`.
- **Этап 2 — общий IR:** `src/render/ir.ts` (`toIR`), схема
  `spec/vl-ir.schema.json`; в API добавлен `api.toIR` (`apiVersion: 2`).
- **Этап 3 — профиль markdown-it:** `MARKDOWN_PROFILE` в
  `src/render/pipeline.ts`, `spec/markdown-profile.json`, тест
  `tests/profile.test.ts`; конвейер собирается из профиля.
- **Этап 4 — оракул VaultLine:** `scripts/conformance.mjs` умеет запускать
  `vaultline <file> -of html` и сравнивать HTML-инварианты с IR; контракт и
  инструкция — `spec/oracle/README.md`. Без VaultLine шаг пропускается.

Побочно конформанс выявил и исправил реальный баг: `parseDefListRanges` разбирал
`:name:` внутри код-фенсов как список определений — добавлена code-mask
(`src/render/deflist.ts`).

---

## Level 1 + IR↔IR (реализовано)

- **Кодоген данных:** `spec/data/constructs.json` → `src/render/spec-data.ts`
  (`pnpm run gen:spec`); в VaultLine: `spec/constructs.json` →
  `src/_core/spec_data.py` (`python scripts/gen_spec_data.py`). Модули
  `roles.ts`/`myst.ts`/`inline-roles.ts` берут имена из сгенерированных
  констант; тесты `tests/spec-data.test.ts` и `tests/test_spec_data.py`
  ловят рассинхрон.
- **Эмиттер IR в VaultLine:** `src/_core/vl_ir.py` + `scripts/emit_ir.py`
  (source-скан + MyST preprocess + `build_md_parser().render()` +
  `postprocess_html`; `capabilities` объявляет поддерживаемые поля).
- **IR↔IR конформанс:** `scripts/conformance.mjs` запускает эмиттер VaultLine
  на фикстурах и сравнивает инвентари по общим `capabilities`; осознанные
  расхождения — `spec/oracle/known-divergences.json`, `--strict-oracle` для CI.
- Конформанс выявил и исправил дубль метки `:name: fig:logo` →
  `fig:fig:logo` в `collectLabels` (теперь канонический `kind:label`).

---

## Обновление: возможности оракула и фикстуры (выполнено)

- **VaultLine `capabilities`** расширены: `grids`, `columns`, `numlist` (порт
  парсера `src/_core/numlist.py`) — IR↔IR сравнение теперь по всем 11 полям.
- **Новые фикстуры:** multibody-таблица, вложенные фенсы, `::::{grid}` колонки,
  `literalinclude` (+ `include-sample.txt`).
- **CI:** в VaultLine удалена сборка Obsidian-плагина (job `plugin`), добавлен
  job `spec` (codegen-drift + тесты spec/IR); в плагине добавлен шаг
  `pnpm run conformance`.
- **`parseIR`** (`src/render/ir.ts`) — каноническая точка структурного разбора;
  через неё идут `api.toIR` и конформанс.
- **Дедуп ролей:** Live Preview-ячейки используют общий `buildRoleHandlers`
  (ручной `roleHandlers` удалён).

---

## Пункты 1–6 плана (выполнено)

1. **Профиль VaultLine:** `spec/markdown-profile.json` получил секцию `vaultline`
   (engine/core/enable/plugins); в VaultLine — `MARKDOWN_PROFILE` +
   `tests/test_markdown_profile.py` (сверка со спекой и поведение).
2. **Перф:** кэш `env` по `sourcePath+defines` (`render/env.ts`,
   `invalidateEnvCache` в `invalidateCaches`); мемоизация `JSON.stringify(settings)`
   в `parseNote`; `sortOrdered` → топосортировка (Kahn) с устойчивым тай-брейком.
3. **Issues:** `spec/data/issues.json` → `ISSUE_CODES` (TS/Python кодоген);
   `src/render/issue.ts` (`Diagnostic`, `makeDiagnostic`); необязательное поле
   `issues` в IR (эмиттер VaultLine мапит `ctx.lint_issues`; схема обновлена).
4. **Кириллические алиасы:** `spec/data/aliases.json` → `DIRECTIVE_ALIASES`/
   `ROLE_ALIASES`; `src/render/aliases.ts`; регэкспы директив расширены до
   `[^\s{}]+`/`\p{L}` (`myst.ts`, `reading.ts`, `vl_ir.py`); алиасы ролей в
   `applyRoles`/`buildRoleHandlers`/`role-inline`/`live-inline`; фикстура
   `aliases-cyrillic.md` + тесты.
5. **`defineConstruct`:** `src/render/constructs/define.ts` (md-плагин, live-pass,
   reading-pass, директивы, роли; блочные рендереры — через хук
   `setBlockRendererRegistrar`). Пилот: `constructs/page-break.ts`.
6. **Монолиты:** из `livepreview.ts` вынесены `BlockWidget`
   (`live-block-widget.ts`) и инлайн-виджеты (`live-inline-widgets.ts`);
   `livepreview.ts` 1010 → 762 строк.

---

## Закрытие «Осталось» 1–4

1. **`directives.ts` → `directives/*`:**
   - `directives/types.ts` (типы), `directives/render.ts` (markdown→Obsidian),
     `directives/render-helpers.ts` (figure/code/toc/embed/…),
     `directives/builtins.ts` (саморегистрация);
   - `directives.ts` — 56 строк: только диспетчер `renderDirective`.
2. **`reading.ts` → оркестратор:** 123 строки (данные секции + `runReadingPasses`);
   DOM/Obsidian-хелперы вынесены в `render/reading/helpers.ts`.
3. **Алиасы в препроцессе VaultLine:** `_core/myst/aliases.py` (общие
   `resolve_directive`/`resolve_role`), регэкспы директив/ролей расширены до
   `[^\s{}]+`, `{рисунок}`/`{ссылка}` работают в полном препроцессе;
   `tests/test_myst_aliases.py`.
4. **IR как единый структурный разбор:**
   - `ir.ts` использует `collectLabelsWithNumlist` (метки numlist включены);
   - Live Preview `parseNote` берёт `labels`/`citedKeys` из `parseIR`;
   - `api.parseDocument/collectLabels` — тоже через общий индекс;
   - `tests/ir-labels.test.ts`.
   - Алиасы в `:name:` теперь учитываются и в `collectLabels` (иначе
     конформанс ловил расхождение `aliases-cyrillic.md`; исправлено).

---

## Инверсия liveplan на parseIR (выполнено)

- `ir.ts`: `parseModel(text)` — единый разбор, отдаёт «богатую» модель
  (`fences/directives/math/numlist/tables/grids/defLists/columns`) и
  сериализуемый IR; `maskTexts(text)` — общие маски кода.
- `liveplan.ts`: `planLiveBlocks` вызывает `parseModel` один раз и кладёт
  модель в `LivePassContext.model`; все встроенные проходы (columns, math,
  fenced-div, directives, tables, def-list, numlist) выбирают из модели, а не
  парсят текст. `page-break` — из `model.ir.pageBreaks`.
- `api.parseDocument/parseFences/fenceAt/collectLabels/collectCitedKeys` — тоже
  через `parseModel` (единый разбор).
- Тест: `tests/liveplan-inversion.test.ts` (проход видит `ctx.model`).
