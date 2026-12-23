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
| `{ref}` / `{numref}` | ссылка на метку (при `numref` — с номером) |
| `{doc}` | ссылка на документ |
| `{term}` | ссылка на термин глоссария |
| `{cite}` | CSL-цитата (`citeproc-py`; иначе нумерованный фолбэк) |
| `{index}` | термин заднего указателя |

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

Термин: {index}`сеть`.
```

## Совместимость с MyST

Сверка с **built-in** директивами и ролями MyST. Источники списков —
[Directives](https://mystmd.org/guide/directives) и
[Roles](https://mystmd.org/guide/roles). Сверялись: этот документ (расширения),
`docs/vl-markdown-pure.md` (ядро) и реализация плагина Obsidian
(`src/render/{myst,directives,roles,refs,chips}.ts`).

> **Про плагин.** Неизвестная директива не остаётся «сырой»: она превращается в
> плейсхолдер `.vl-source-directive` («раскрывается при сборке VaultLine»). Поэтому
> «нет» здесь = «содержимое не строится, вместо него — заглушка».

Легенда: **есть** — рендерится/поддержано; **частично** — алиас, упрощение или заглушка; **нет** — не поддержано.

### Директивы

| MyST                                                                                                                 | Канон | Плагин | Примечание                                                                                                |
| -------------------------------------------------------------------------------------------------------------------- | ----- | ------ | --------------------------------------------------------------------------------------------------------- |
| `admonition` (+ `attention`, `caution`, `danger`, `error`, `important`, `hint`, `note`, `seealso`, `tip`, `warning`) | есть    | есть     | именованные выноски — в `ADMONITION_NAMES`                                                                |
| `aside` (`margin`, `sidebar`, `topic`)                                                                               | частично    | частично     | реализован только `{margin}`; `sidebar`/`topic` не поддержаны                                             |
| `bibliography`                                                                                                       | есть    | есть     |                                                                                                           |
| `blockquote` (`epigraph`, `pull-quote`)                                                                              | частично    | частично     | `{quote}` → callout; атрибуция `:source:`/`:page:` не строится; `{epigraph}`/`{pull-quote}` не поддержаны |
| `code` (`code-block`, `sourcecode`)                                                                                  | есть    | частично     | есть `code-block`/`code`/`code-cell`; алиас `sourcecode` не поддержан                                     |
| `code-cell`                                                                                                          | нет    | есть     | в каноне нет; плагин рисует как листинг                                                                   |
| `csv-table`                                                                                                          | нет    | нет     |                                                                                                           |
| `dropdown`                                                                                                           | нет    | частично     | плагин отдаёт callout, а не `<details>` и не `:open:`                                                     |
| `embed`                                                                                                              | нет    | нет     |                                                                                                           |
| `figure`                                                                                                             | есть    | есть     |                                                                                                           |
| `glossary`                                                                                                           | есть    | есть     |                                                                                                           |
| `iframe`                                                                                                             | нет    | нет     |                                                                                                           |
| `image`                                                                                                              | есть    | есть     |                                                                                                           |
| `include` (`literalinclude`)                                                                                         | есть    | есть     |                                                                                                           |
| `list-table`                                                                                                         | есть    | есть     |                                                                                                           |
| `math`                                                                                                               | есть    | есть     |                                                                                                           |
| `mdast`                                                                                                              | нет    | нет     |                                                                                                           |
| `mermaid`                                                                                                            | есть    | нет     | ядро понимает ` ```mermaid `; директива `:::{mermaid}` — заглушка                                         |
| `myst`                                                                                                               | нет    | нет     | интерактивный редактор MyST                                                                               |
| `table`                                                                                                              | есть    | есть     |                                                                                                           |
| `toc` (`tableofcontents`, `table-of-contents`, `toctree`, `contents`)                                                | нет    | нет     |                                                                                                           |

### Роли

| MyST                                                                                                                                                                                                                                                                 | Канон | Плагин | Примечание                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------ | ------------------------------------------------------------------- |
| `abbreviation` (`abbr`)                                                                                                                                                                                                                                              | нет    | нет     |                                                                     |
| `button`                                                                                                                                                                                                                                                             | нет    | нет     |                                                                     |
| `chemicalFormula` (`chem`)                                                                                                                                                                                                                                           | нет    | нет     |                                                                     |
| `cite` (+ `cite:p`, `cite:t`, `cite:ps`, `cite:ts`, `cite:ct`, `cite:cts`, `cite:alp`, `cite:alps`, `cite:label`, `cite:labelpar`, `cite:year`, `cite:yearpar`, `cite:author`, `cite:authors`, `cite:authorpar`, `cite:authorpars`, `cite:cauthor`, `cite:cauthors`) | есть    | частично     | базовая роль `{cite}`; роли-варианты не поддержаны                  |
| `delete` (`del`, `strike`)                                                                                                                                                                                                                                           | нет    | нет     | в ядре — `~~…~~`                                                    |
| `math`                                                                                                                                                                                                                                                               | нет    | нет     | инлайн-формулы — `$…$`                                              |
| `ref` (`eq`, `numref`, `prf:ref`, `proof:ref`)                                                                                                                                                                                                                       | есть    | частично     | есть `ref`/`numref`; `{eq}`/`{prf:ref}`/`{proof:ref}` не поддержаны |
| `doc`                                                                                                                                                                                                                                                                | есть    | есть     |                                                                     |
| `download`                                                                                                                                                                                                                                                           | нет    | нет     |                                                                     |
| `term`                                                                                                                                                                                                                                                               | есть    | есть     |                                                                     |
| `si`                                                                                                                                                                                                                                                                 | нет    | нет     |                                                                     |
| `eval`                                                                                                                                                                                                                                                               | нет    | нет     | вычисляемая роль; для просмотра не нужна                            |
| `smallcaps` (`sc`)                                                                                                                                                                                                                                                   | нет    | нет     |                                                                     |
| `subscript` (`sub`)                                                                                                                                                                                                                                                  | нет    | нет     |                                                                     |
| `superscript` (`sup`)                                                                                                                                                                                                                                                | нет    | нет     |                                                                     |
| `underline` (`u`)                                                                                                                                                                                                                                                    | нет    | нет     |                                                                     |
| `keyboard` (`kbd`)                                                                                                                                                                                                                                                   | нет    | нет     |                                                                     |

### Не охвачено ни каноном, ни плагином

- **Директивы:** `csv-table`, `embed`, `iframe`, `mdast`, `myst`, `toc`
  (+ алиасы), `mermaid` (как `:::{mermaid}`),
  `blockquote`/`pull-quote`/`epigraph`, `aside`/`sidebar`/`topic` (кроме `margin`),
  алиас `sourcecode`.
- **Роли:** `{abbr}`, `{button}`, `{chem}`, `{del}`/`{strike}`, `{math}`,
  `{download}`, `{si}`, `{eval}`, `{sc}`, `{sub}`, `{sup}`, `{u}`, `{kbd}`,
  а также семейства-варианты `{cite:*}` и `{eq}`/`{prf:ref}`/`{proof:ref}`.

### Заметки

1. **Канон держит MyST-расширения вне ядра осознанно:** ядро
   (`docs/vl-markdown-pure.md`) работает всегда, а директивы/роли — «extras»
   (флаг `-oo extras=true`). Расхождения с MyST — это дизайн, а не пропуск.
2. **Плагин местами шире канона:** понимает `{code-cell}`, `{admonition}`,
   `{versionadded}`/`{versionchanged}` — их в списке built-in MyST нет.
3. **Роль `{index}`** (и одноимённая директива) в списке built-in ролей MyST не
   приводится, но поддержана и каноном, и плагином (см. `docs/vl-markdown-pure.md` §7).
4. **Потенциально дёшево закрыть** — инлайн-роли `{sub}`, `{sup}`, `{u}`, `{kbd}`,
   `{del}`, `{sc}`, `{abbr}` (прямое отображение в HTML + имена в резолвере ролей),
   и алиасы `{eq}`/`{prf:ref}`/`{proof:ref}` и `{cite:*}`.

См. также: `docs/vl-markdown-pure.md` (ядро), `docs/vl-markdown.md` (сводный
инвентарь с маркерами `[ядро]`/`[myst]`/`[obsidian]`).
