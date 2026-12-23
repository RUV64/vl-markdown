# VL Markdown Extras — конструкции вне ядра

**Назначение.** Всё, что **не вошло** в ядровый диалект (`docs/vl-markdown-pure.md`),
но поддерживается движком как **расширения**. Ядро работает всегда; расширения
включаются флагом.

## Включение

| Способ | Как |
|---|---|
| CLI | `-oo extras=true` (выключить: `-oo extras=false`) |
| Preset / config / проектный манифест | `extras = true` в options |
| Авто-триггеры | наличие `define`/`defines`/`D`, `profile`, `lint`, `review`, `glossary`, `spell` |

> **`--myst` / `-oo myst=` — устарел (obsolete).** Поддерживается как алиас
> `extras` с предупреждением; используйте `extras`. Ядровый диалект флага не
> требует.

**Поведение без `extras`.** Директивы MyST не исполняются; `:::`-контейнеры
ядро раскрывает как обычные `<div>` (класс из имени). Роли/метки/включения не
обрабатываются, остаются текстом.

## Директивы (fenced `:::` или ``` ```{name} ```)

| Директива | Назначение |
|---|---|
| `{include}` / `{literalinclude}` | вставка файла / фрагмента исходника; `file#anchor` — фрагмент по метке/заголовку |
| `{figure}` / `{image}` | рисунок с подписью и якорем `{#fig:…}`; `:align: left\|right` — **обтекание** текстом, `:figclass: margin` — **вынос на поля**, `:width:`/`:alt:` |
| `{margin}` | блок на боковом поле (вынос на поля) |
| `{table}` / `{list-table}` | таблица с подписью `{#tbl:…}` (list-table — из списка) |
| `{code-block}` | листинг с подписью/языком `{#lst:…}` |
| `{code}` / `{sourcecode}` | алиасы `{code-block}`; `:filename:` / `:linenos:` / `:emphasize-lines:` |
| `{blockquote}` / `{epigraph}` / `{pull-quote}` | цитата с атрибуцией (`-- Автор`, `:source:`/`:page:`/`:url:`) |
| `{aside}` / `{sidebar}` / `{topic}` | боковой блок (aside) с необязательным заголовком |
| `{mermaid}` | диаграмма Mermaid |
| `{csv-table}` | таблица из CSV (`:delim:`, `:header-rows:`, `:align:`) |
| `{toc}` / `{toctree}` / `{contents}` | оглавление по заголовкам заметки (page/section) |
| `{dropdown}` | раскрывающийся блок (`<details>`, `:open:`) |
| `{embed}` | трансклюзия узла (блок `^id`, секция по метке) |
| `{epigraph}` / `{quote}` | цитата с атрибуцией (`:source:`/`:page:`/`:url:`) |
| `{redact}` / `{redacted}` | вырезание контента по изданиям (`:except:`, `:marker:`) |
| `{glossary}` | печатный глоссарий (`dl`) |
| `{bibliography}` | список литературы (`.bib`); CSL-стиль/язык `:style:`/`:locale:` |
| `{docstring}` | docstring из кода |
| `{openapi}` / `{jsonschema}` | генерация из спецификации (путь `#/pointer`) |
| `{command-output}` / `{cli-help}` | вывод команды / справка CLI |
| `{appendix}` | приложение с авто-литерой |
| `{index}` | задний указатель (страницы через CSS `target-counter`) |
| `{review-comment}` | комментарий ревью |
| `{only}` / `{if}` | условное включение блока (профиль/define) |

### Обтекание и вынос на поля

- **Обтекание (`float`).** `:align: left` / `:align: right` у `{figure}`/`{image}`
  включает обтекание: картинка «плавает» у края, а последующий абзац её
  обтекает. Это **не** выравнивание текста (для абзаца — `:::{div} text-center`).
- **Вынос на поля (`margin`).** `:figclass: margin` у `{figure}`/`{image}` или
  директива `{margin}` выносят блок в боковое поле (узкая колонка сбоку).

Строчные картинки используют те же значения через атрибуты
(`docs/vl-markdown-pure.md` §6): `![alt](pic.png){align=right width=200px}`.

## Роли (inline)

| Роль | Назначение |
|---|---|
| `{ref}` / `{numref}` / `{eq}` / `{prf:ref}` / `{proof:ref}` | ссылка на метку (уравнение/доказательство — с номером; алиасы через общий резолвер) |
| `{doc}` | ссылка на документ |
| `{term}` | ссылка на термин глоссария |
| `{cite}` + `{cite:*}` | CSL-цитата (`citeproc-py`; в плагине — фолбэк numeric/author-date; варианты `cite:p`/`cite:t`/… принимаются) |
| `{index}` | термин заднего указателя |
| `{math}` | инлайн-формула (`$…$` в ядре; `{math}` — рендер Obsidian) |
| `{sub}` / `{subscript}` · `{sup}` / `{superscript}` | нижний / верхний индекс |
| `{u}` / `{underline}` | подчёркивание |
| `{kbd}` / `{keyboard}` | клавиши |
| `{del}` / `{delete}` / `{strike}` | зачёркивание |
| `{sc}` / `{smallcaps}` | капитель |
| `{abbr}` / `{abbreviation}` | аббревиатура с расшифровкой (`текст (расшифровка)`) |
| `{si}` | единицы СИ (нейтральный маркер) |
| `{chem}` / `{chemicalFormula}` | химическая формула (нейтральный маркер) |
| `{download}` | ссылка-загрузка (`текст <файл>`) |
| `{button}` | кнопка-ссылка (`текст (url)`) |

## Метки, включения, условия, ревью

- **Метки**: строка `(label)=`; декларации `{#fig:…}`/`{#tbl:…}`/`{#eq:…}`/`{#sec:…}`.
- **Включения**: `include_roots` (по умолчанию `_shared`, `examples`, `snippets`),
  `include_allow_absolute`, глубина/размер (защита от циклов).
- **Условия**: `{only}`/`{if}` с выражениями (`platform == "linux"`, `edition == "pro"`).
- **Ревью**: `-oo review=true`, комментарии `%% … %%` → видимая выноска.
- **Линт**: `-oo lint=true`, профили (`myst_profiles.toml`), правила/severity,
  `lint_report`; см. `-oo lint.examples_run` (прогон примеров).

## Пример

```markdown
:::{note}
Выноска MyST (требует `extras`).
:::

:::{include} _shared/terms.md#intro
:::

:::{note}
Выноска MyST (требует `extras`).
:::

:::{include} _shared/terms.md#intro
:::
Термин: {index}`сеть`. Формула: {math}`e^{i\pi}+1=0`.
Вода: H{sub}`2`O, клавиши: {kbd}`Ctrl`+`C`, см. {ref}`fig:plot`.
```
Термин: {index}`сеть`. Формула: {math}`e^{i\pi}+1=0`.
Вода: H{sub}`2`O, клавиши: {kbd}`Ctrl`+`C`, см. {ref}`fig:plot`.
## Совместимость с MyST

Сверка с **built-in** директивами и ролями MyST. Источники списков —
[Directives](https://mystmd.org/guide/directives) и
[Roles](https://mystmd.org/guide/roles). Сверялись: этот документ (расширения),
`docs/vl-markdown-pure.md` (ядро) и реализация плагина Obsidian
(`src/render/{myst,directives,roles,inline-roles,refs,chips}.ts`).

> **Про плагин.** Неизвестная директива не остаётся «сырой»: она превращается в
> плейсхолдер `.vl-source-directive` («раскрывается при сборке VaultLine»). Поэтому
> «нет» здесь = «содержимое не строится, вместо него — заглушка».

Легенда: **есть** — рендерится/поддержано; **частично** — алиас, упрощение или заглушка; **нет** — не поддержано.

### Директивы

| MyST                                                                                                                 | Канон    | Плагин   | Примечание                                                                                                |
| -------------------------------------------------------------------------------------------------------------------- | -------- | -------- | --------------------------------------------------------------------------------------------------------- |
| `admonition` (+ `attention`, `caution`, `danger`, `error`, `important`, `hint`, `note`, `seealso`, `tip`, `warning`) | есть     | есть     | именованные выноски — в `ADMONITION_NAMES`                                                                |
| `aside` (`margin`, `sidebar`, `topic`) | частично | есть | реализованы `aside`/`sidebar`/`topic` (+ `{margin}`) |
| `bibliography`                                                                                                       | есть     | есть     |                                                                                                           |
| `blockquote` (`epigraph`, `pull-quote`) | частично | есть | цитата + атрибуция (`-- …`, `:source:`/`:page:`/`:url:`) |
| `code` (`code-block`, `sourcecode`) | есть | есть | `code`/`code-block`/`code-cell`/`sourcecode`; `:caption:`/`:filename:`/`:linenos:`/`:emphasize-lines:` |
| `code-cell`                                                                                                          | нет      | есть     | в каноне нет; плагин рисует как листинг                                                                   |
| `csv-table` | нет | есть | CSV → таблица (`:delim:`/`:header:`/`:header-rows:`/`:align:`) |
| `dropdown` | нет | есть | `<details>`/`<summary>`; `:open:`; и admonition с `:class: dropdown` |
| `embed` | нет | частично | блок `^id` и секция по метке — локально; узлы проекта — при сборке |
| `figure`                                                                                                             | есть     | есть     |                                                                                                           |
| `glossary`                                                                                                           | есть     | есть     |                                                                                                           |
| `iframe`                                                                                                             | нет      | нет      |                                                                                                           |
| `image`                                                                                                              | есть     | есть     |                                                                                                           |
| `include` (`literalinclude`)                                                                                         | есть     | есть     |                                                                                                           |
| `list-table`                                                                                                         | есть     | есть     |                                                                                                           |
| `math`                                                                                                               | есть     | есть     |                                                                                                           |
| `mdast`                                                                                                              | нет      | нет      |                                                                                                           |
| `mermaid` | есть | есть | `:::{mermaid}` → блок `mermaid` (рисует Obsidian) |
| `myst`                                                                                                               | нет      | нет      | интерактивный редактор MyST                                                                               |
| `table`                                                                                                              | есть     | есть     |                                                                                                           |
| `toc` (`tableofcontents`, `toctree`, `contents`) | нет | частично | page/section — по заголовкам заметки; project/children — при сборке |

### Роли

| MyST                                                                                                                                                                                                                                                                 | Канон | Плагин | Примечание                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------ | ------------------------------------------------------------------- |
| `abbreviation` (`abbr`) | нет | есть | `текст (расшифровка)` → `<abbr title>` |
| `button` | нет | есть | `текст (url)` → кнопка-ссылка |
| `chemicalFormula` (`chem`) | нет | есть | `<span class="vl-chem">`; VaultLine форматирует |
| `cite` (+ `cite:p`, `cite:t`, …) | есть | есть | базовая и вариантные роли; варианты — фолбэк на базовую метку |
| `delete` (`del`, `strike`) | нет | есть | `<del>` |
| `math` | нет | есть | инлайн-формула; рендер Obsidian |
| `ref` (`eq`, `numref`, `prf:ref`, `proof:ref`) | есть | есть | `{eq}` → `eq:label`, `{prf:ref}`/`{proof:ref}` → `prf:label` |
| `doc`                                                                                                                                                                                                                                                                | есть    | есть     |                                                                     |
| `download` | нет | есть | `текст <файл>` → ссылка-загрузка |
| `term`                                                                                                                                                                                                                                                               | есть    | есть     |                                                                     |
| `si` | нет | есть | `<span class="vl-si">`; VaultLine форматирует |
| `eval` | нет | нет | вычисляемая роль; не поддержана |
| `smallcaps` (`sc`) | нет | есть | капитель (`font-variant`) |
| `subscript` (`sub`) | нет | есть | `<sub>` |
| `superscript` (`sup`) | нет | есть | `<sup>` |
| `underline` (`u`) | нет | есть | `<u>` |
| `keyboard` (`kbd`) | нет | есть | `<kbd>` |

### Не охвачено ни каноном, ни плагином

- **Директивы:** полностью — `iframe`, `mdast`, `myst` (интерактивный); частично —
  `embed` (блок `^id` и секция по метке — локально, узлы проекта — сборка),
  `toc` (контексты `project`/`children`).
- **Роли:** только `{eval}` (вычисляемая роль; сознательно не поддержана).

### Заметки

1. **Канон держит MyST-расширения вне ядра осознанно:** ядро
   (`docs/vl-markdown-pure.md`) работает всегда, а директивы/роли — «extras»
   (флаг `-oo extras=true`). Расхождения с MyST — это дизайн, а не пропуск.
2. **Плагин местами шире канона:** понимает `{code-cell}`, `{admonition}`,
   `{versionadded}`/`{versionchanged}` — их в списке built-in MyST нет.
3. **Роль `{index}`** (и одноимённая директива) в списке built-in ролей MyST не
   приводится, но поддержана и каноном, и плагином (см. `docs/vl-markdown-pure.md` §7).
4. **Реализовано большинство ролей:** форматирование `{sub}`/`{sup}`/`{u}`/`{kbd}`/
   `{del}`/`{sc}`/`{abbr}`/`{si}`/`{chem}` → HTML, `{download}`/`{button}` → ссылки,
   `{math}` → рендер Obsidian, алиасы `{eq}`/`{prf:ref}`/`{proof:ref}` и варианты
   `{cite:*}` — через общий резолвер. Не поддержана только `{eval}`.
5. **Директивы (0.2.19):** реализованы `blockquote`/`epigraph`/`pull-quote` (с
   атрибуцией), `aside`/`sidebar`/`topic`, `code`/`sourcecode` (`:filename:`,
   `:linenos:`, `:emphasize-lines:`), `mermaid`, `csv-table`, `toc` (page/section).
6. **Директивы (1.0.0):** `dropdown` — настоящий `<details>` (`:open:`; и admonition
   с `:class: dropdown`), `embed` — трансклюзия блока `^id` / секции по метке
   локально (узлы проекта — при сборке).

См. также: `docs/vl-markdown-pure.md` (ядро), `docs/vl-markdown.md` (сводный
инвентарь с маркерами `[ядро]`/`[myst]`/`[obsidian]`).
