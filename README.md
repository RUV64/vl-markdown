# VL Markdown (`vl-markdown`) — Obsidian plugin

Плагин Obsidian, который отображает конструкции **VL Markdown Pure**
(`docs/vl-markdown/vl-markdown-pure.md`), которых нет в штатном Obsidian, — чтобы
автор видел документ так же, как его собирает VaultLine. Только просмотр;
сборка/печать — за VaultLine.

Дизайн и объём: `docs/studies/vl-markdown-plugin.md`.

## Что реализовано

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

**Проверочный vault:** `docs/vl-markdown/test-vault/` — заметки по всем разделам
диалекта с ожидаемым поведением в Preview и Live Edit (см. `README.md` там же).

## Документация для разработки

- `KNOWLEDGE.md` — база знаний: архитектура, особенности DOM Obsidian,
  диагностика и журнал шагов, ограничения, история версий.
- `docs/studies/vl-markdown-plugin-plan.md` — план следующего этапа (P1–P11).
- `docs/studies/vl-markdown-plugin-review.md` — сверка со спекой и план R0–R6.
- `docs/vl-markdown/test-vault/` — тестовый vault с чек-листом.

## Установка (вручную)

1. `pnpm install && pnpm run build`
2. Скопировать `release/vl-markdown/` в `<vault>/.obsidian/plugins/vl-markdown/`.
3. Включить плагин в Obsidian.

## Разработка

```bash
pnpm install
pnpm run dev        # esbuild watch → main.js
pnpm run build      # minified bundle
pnpm run typecheck  # tsc --noEmit
pnpm run lint       # официальный линтер Obsidian (eslint-plugin-obsidianmd)
pnpm test           # node --test (linkedom)
pnpm run smoke:reading  # прогон собранного плагина по заметкам тестового vault
pnpm run check:vault    # проверка ссылок/якорей/вложений vault
pnpm run check          # всё подряд: typecheck, тесты, линтер, стенды, ссылки
pnpm run version:bump   # 0.2.1 → 0.2.2 (manifest/package/versions)
pnpm run deploy:vault   # разложить сборку в <repo>/docs/.obsidian/plugins/vl-markdown
pnpm run release:local  # bump + build + deploy — одна команда на итерацию
```

### Стенд и проверка vault

- **`scripts/smoke-reading.mjs`** — прогоняет **собранный** `main.js` по тексту
  заметок `docs/vl-markdown/test-vault` с заглушками Obsidian API
  (`scripts/stubs/`), linkedom и markdown-it, и проверяет по `EXPECT`, что
  конструкции действительно отрендерились (списки определений, подписи таблиц,
  картинки, data-URI, роли, директивы). Ловит то, что не покрывается
  unit-тестами: падение шагов на реальном тексте и «тихую» потерю разметки.
  Полезные ключи: `--vault=<путь>`, `--notes=<каталог>`, `--bundle=<main.js>`,
  `--show=<regex>` (печатать HTML подходящих секций),
  `--section-root=wrapper|element` — что считать секцией: обёртку или сам блок.
  Obsidian в разных случаях отдаёт пост-процессору то одно, то другое, поэтому
  прогон делается **дважды** (`smoke:reading` и `smoke:reading:element`).
- **`scripts/check-vault-links.mjs`** — проверяет `[[Заметка#Заголовок]]`,
  `[[#^блок]]` и пути картинок в заметках vault: заголовок/блок должны
  существовать, файл — находиться в vault.

Оба скрипта рассчитаны на локальный запуск: если каталога заметок нет (например,
в CI только плагин), они завершаются с успехом и сообщением «пропуск».

Структура: `src/render/*` — чистые функции рендера (тестируются без Obsidian);
`src/reading.ts` — `registerMarkdownPostProcessor`; `src/main.ts` — жизненный цикл.
