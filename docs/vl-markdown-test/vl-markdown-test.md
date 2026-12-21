---
title: VL Markdown — тестовая заметка
author: Иван Тестов
date: 2026-12-10
version: "1.0"
description: Проверка всех конструкций VL Markdown при выводе в Obsidian, PDF, DOCX и HTML.
aliases:
  - VL Markdown Test
  - Проверка диалекта
draft: false
page:
  type: body
  size: A4
  orientation: portrait
  margins_mm:
    top: 20
    right: 15
    bottom: 20
    left: 30
  headers:
    first:
      bottom_center: "{page}"
    even:
      top_left: "{title}"
      top_right: "{page}/{pages}"
      bottom_center: "{date} {time}"
    odd:
      top_right: "{chapter}"
      bottom_right: "{page}"
options:
  toc_page: true
  autonum_images: true
  autonum_tables: true
  draft_excludes: true
fields:
  code: АБВГ.123456.789
  literal: О1
  kind: Тестовая заметка
  name: "VL Markdown: проверка конструкций"
  subname: Диалект разметки VaultLine
  system:
    name: VaultLine
  organization:
    name: АО «Тестовая организация»
    department: Отдел документации
  persons:
    developer:
      fio: Иванов И.И.
      date: 2026-12-01
    checker:
      fio: Петров П.П.
      date: 2026-12-05
    approver:
      fio: Сидоров С.С.
      date: 2026-12-10
  changes:
    - version: "1.0"
      date: 2026-12-10
      author: Иванов И.И.
      note: Первая редакция
document:
  type: Тестовый документ
  version: "1.0"
glossary:
  ВЛ: Сокращение для VaultLine (термин для проверки глоссария).
  РАЗМЕТКА: Термин-заполнитель для проверки глоссария.
gost:
  title_page: true
  aliases:
    шифр: code
    наименование: name
фио: Иванов Сидор Петрович
---

{{фио}} {{date}}  {{version}}
# 1 VL Markdown — тестовая заметка {#sec-top}

> Тестовый документ, собранный, чтобы за один прогон проверить **все**
> конструкции VL Markdown: базовый CommonMark, расширения, Obsidian-синтаксис,
> MyST-директивы и роли, кросс-ссылки, подстановки и колонтитулы.
> Текст всюду произвольный и нужен только для визуальной проверки.

<!-- Служебные команды сборки см. в README.md рядом с заметкой. -->

## 1.1 Базовый уровень (CommonMark) {#sec-commonmark}

### 1.1.1 Заголовки

Ниже — все уровни ATX-заголовков. H1–H3 автоматически получают якоря для
wikilinks вида `[[Заметка#раздел]]`.

#### 1) Заголовок четвёртого уровня

##### 1.1) Заголовок пятого уровня

###### 1.1.1) Заголовок шестого уровня

### 1.1.2 Текст и инлайн-форматирование

Обычный абзац с *курсивом*, **полужирным**, ***жирным курсивом***, `инлайн-кодом`
и комбинацией `**жирный и код**`. Жёсткий перенос строки задаётся двумя пробелами
в конце строки  
— вот такой перенос, а обратный слэш даёт\
второй вариант переноса. 

Автоссылка: <https://example.com>. Ссылка с текстом: [сайт примера](https://example.com "Заголовок ссылки").
Ссылка-«linkify» на голый адрес: https://example.org/path и почта: test@example.org.

Разрешён инлайн-HTML: <b>жирный через HTML</b>, <kbd>Ctrl</kbd>+<kbd>S</kbd>,
<abbr title="Application Programming Interface">API</abbr>.

### 1.1.3 Изображения

Обычное изображение с alt-текстом:

![Градиент](assets/pixel.png)

Изображение через data-URI (крошечный SVG):

![Точка](data:image/svg+xml;utf8,![[svg_1796917911255_0.svg]])

Изображение из Obsidian-вложения (см. §3):

![[pixel.png]]

### 1.1.4 Цитаты

> Обычная цитата первого уровня.
>
> > Вложенная цитата второго уровня.
> >
> > — Автор

> [!note] Это callout, а не просто цитата
> Подробнее см. §3.

### 1.1.5 Горизонтальные линии

Три варианта синтаксиса:

---

***

___

## 1.2 Расширения Markdown {#sec-extensions}

### 1.2.1 GFM-таблицы и выравнивание

| Параметр        | Значение | Ед. | Комментарий     |
| :-------------- | -------: | :-: | :-------------- |
| Ширина страницы |      210 | мм  | по левому краю  |
| Высота страницы |      297 | мм  | по правому краю |
| Колонок         |        2 | шт. | по центру       |
| Пустое поле     |          |  —  | пустая ячейка   |
: Сравнение параметров страницы

Таблица с подписью в стиле MyST:

| Формат | Движок            | Назначение          |
|--------|-------------------|---------------------|
| PDF    | WeasyPrint        | печать              |
| HTML   | браузер + KaTeX   | веб и сайт          |
| DOCX   | конвертер ODF     | офисные документы   |

Table: Поддерживаемые форматы вывода

### 1.2.2 MultiMarkdown-таблицы: объединённые ячейки {#sec-mmd-merged}

**Объединение столбцов** — лишний `|` (`||`) в конце ячейки (число `|` = число
объединяемых столбцов):

| A | B | C |
|:--|:-:|--:|
| x || z |

**Объединение строк** — ячейка `^^` сливается с ячейкой строкой выше:

| Категория  | Показатель | Знач. |
|:-----------|:-----------|------:|
| Физические | Ширина     |  210  |
| ^^         | Высота     |  297  |
| ^^         | Масса      |    5  |

**Несколько `<tbody>`** — пустая строка между группами строк одной таблицы:

| Формат | Движок     |
|--------|------------|
| PDF    | WeasyPrint |

| DOCX   | ODF        |

**Подпись** `[ … ]` строкой сразу под таблицей (сквозная нумерация
`Таблица N.` при `autonum_tables`):

| Параметр | Значение |
|:---------|:--------:|
| Ширина   |   210    |
| Высота   |   297    |
[ Параметры страницы ]

### 1.2.3 Grid-таблица Pandoc (многострочные ячейки)

+----------------+----------------+
| Заголовок A    | Заголовок B    |
+================+================+
| строка 1       | строка 2       |
| продолжение    | ещё текст      |
+----------------+----------------+
| итог           | значение       |
+----------------+----------------+

<!-- Markdown внутри grid-ячеек не разбирается — это осознанный компромисс. -->

### 1.2.4 Списки

Маркеры `-`, `*`, `+` и вложенность:

- Первый пункт
- Второй пункт
  - Вложенный пункт
    - Уровень третий
- Третий пункт

* Вариант со звёздочкой
+ Вариант с плюсом

Нумерованный список:

1. Первый шаг
1. Второй шаг (номер задан как `1.`, но отобразится как 2)
   1. Вложенный шаг
1. Третий шаг

Список с начальным номером:

7. Седьмой
8. Восьмой

Чек-лист (списки задач):

- [x] Выполненная задача
- [ ] Невыполненная задача
- [ ] Ещё одна задача

### 1.2.5 Список определений

VL Markdown
: Диалект разметки, который понимает VaultLine.

CommonMark
: Базовая спецификация Markdown.

MyST
: Расширение с директивами, ролями и подстановками.

### 1.2.6 Сноски

Текст со сноской[^1], ещё один маркер[^note] и повторное использование[^1].

[^1]: Текст первой сноски.
[^note]: Именованная сноска с **форматированием** и [ссылкой](https://example.com).

### 1.2.7 Зачёркивание и типографика

Зачёркнутый текст: ~~это больше не актуально~~.

Кавычки-ёлочки и тире: "двойные кавычки", 'одинарные', дефис -- среднее тире,
длинное тире --- вот, многоточие... (проверяется `smartquotes`/`replacements`).

## 1.3 Атрибуты, блоки и заголовки {#sec-attributes}

### 1.3.1 Атрибуты блоков и заголовков

Параграф с атрибутами задаёт `id` и классы на блоке.
{#p-with-attrs .lead .highlightable}

Заголовок с явным якорем и классом:

### 1.3.2 Раздел с идентификатором {#sec-explicit .custom-class}

Заголовок без автонумерации (не попадает в оглавление):

### 1.3.3 Введение {.unnumbered}

### 1.3.4 Приложение {-}

### 1.3.5 Fenced divs

::: {.warning}
**Важно.** Markdown внутри fenced div разбирается: *курсив*, `код`, списки.

- Пункт *внутри* div.
:::

### 1.3.6 Колонки {#sec-columns}

Сетка MyST `::::{grid} N` с ячейками `:::{grid-item}` (рекомендованный синтаксис):

::::{grid} 2
:::{grid-item}
**Первая колонка.** Текст первой колонки.
:::
:::{grid-item}
**Вторая колонка.** Текст второй колонки.
:::
::::

Obsidian-форма (алиас) — `> [!multi-column]` с вложенными выносками:

> [!multi-column]
>
> > [!note] Колонка 1
> > Текст первой колонки.
>
> > [!warning] Колонка 2
> > Текст второй колонки.

### 1.3.7 Разрыв страницы `///` {#sec-pagebreak}

Строка `///` (колонка 0) — оператор принудительного разрыва страницы:
в PDF/ODT/DOCX → разрыв, в HTML → визуальный разделитель.

Абзац до разрыва.

///

Абзац после разрыва.

## 1.4 Obsidian-синтаксис {#sec-obsidian}

### 1.4.1 Wikilinks

- Внутренняя ссылка: [[other-note|Другая заметка]]
- Ссылка с текстом: [[other-note|Другая заметка]]
- Ссылка на раздел: [[other-note#Раздел]]
- Ссылка на якорь текущей заметки: [[ |{sec-commonmark}]]

### 1.4.2 Вложения (embeds)

- Вложение целиком: ![[other-note|Другая заметка]]
- Картинка с размером: ![[pixel.png|120]]

### 1.4.3 Callouts: канонические типы

> [!note] note
> Заметка общего вида.

> [!abstract] abstract
> Краткое содержание.

> [!info] info
> Справочная информация.

> [!tip] tip
> Полезный совет.

> [!important] important
> Важное замечание.


### 1.4.5 Многоабзацный callout

> [!note] Заголовок многоабзацного callout
> Первый абзац внутри одного `<aside>`.
>
> Второй абзац — отдельный `<p>`, абзацы не слипаются.
>
> - И даже список.
> - Второй пункт.

### 1.4.6 Obsidian inline: выделение, теги, якоря

Реализовано (это уже **не** passthrough):

- `==выделение текста==` → `<mark>` (см. ниже);
- тег `#тег` → `<span class="tag">` (в печатных форматах скрыт);
- блок-ссылка `^blockref` → скрытый якорь `id`;
- raw-HTML `<mark>HTML-выделение</mark>` — как есть.

Проверка: ==важно==, тег #пример, якорь в конце строки ^blk-test

### 1.4.7 Комментарии `%% … %%`

Инлайн-комментарий: текст %% служебная пометка %% текст.

Блочный (от `%%` до следующего `%%`):

%%
Этот блок целиком удаляется из вывода (в режиме `--review` — видимая врезка).
%%

## 1.5 Код и подсветка {#sec-code}

Fenced code с подсветкой:

```python
def greet(name: str) -> str:
    """Поздороваться."""
    return f"Привет, {name}!"

print(greet("VL Markdown"))
```

```bash
vaultline vl-markdown-test.md --myst -of pdf -out out.pdf
```

```json
{"format": "pdf", "myst": true, "autonum_tables": true}
```

Инлайн-код: `vaultline -of docx`, `{page}`, `{{ version }}`.

Фрагмент кода с меткой-листингом:

```python {#lst:snippet}
total = sum(range(1, 11))
print("Сумма:", total)
```

## 1.6 Mermaid {#sec-mermaid}

```mermaid
flowchart LR
    A[Начало] --> B{Условие}
    B -->|Да| C[Действие]
    B -->|Нет| D[Конец]
```

```mermaid
sequenceDiagram
    participant U as Пользователь
    participant V as VaultLine
    U->>V: convert note.md -of pdf
    V-->>U: out.pdf
```

```mermaid
pie title Доли форматов
    "PDF" : 45
    "HTML" : 35
    "DOCX" : 20
```

## 1.7 Формулы (KaTeX / MathML) {#sec-math}

Инлайн-формула: $E = mc^2$ и ещё одна: $a^2 + b^2 = c^2$.

Блочная формула без номера:

$$\int_0^1 x^2\,dx = \frac{1}{3}$$

Блочная формула с меткой (для кросс-ссылок):

$$
e^{i\pi} + 1 = 0
$$ {#eq:euler}

Fenced math:

```math
\frac{d}{dx}\left( \int_{a}^{x} f(t)\,dt \right) = f(x)
```

## 1.8 MyST: admonitions {#sec-admonitions}

```{note}
Это директива `{note}` — аналог callout.
```

```{tip}
Директива `{tip}` с **Markdown** внутри.
```

```{warning}
Директива `{warning}`.
```

```{danger}
Директива `{danger}`.
```

```{important}
Директива `{important}`.
```

```{caution}
Директива `{caution}`.
```

```{attention}
Директива `{attention}`.
```

```{example}
Директива `{example}`.
```

```{seealso}
Директива `{seealso}`.
```

```{abstract}
Директива `{abstract}`.
```

```{todo}
Директива `{todo}`.
```

```{deprecated}
Директива `{deprecated}`.
```

```{versionadded} 1.0
Директива `{versionadded}`.
```

```{versionchanged} 1.1
Директива `{versionchanged}`.
```

```{admonition} Общий admonition
:class: custom-class

Произвольный admonition с опцией `:class:`.
```

### 1.8.1 Условные блоки

```{only} linux
Этот абзац виден только в сборке для Linux.
```

```{if} edition == "pro"
Этот абзац виден только для PRO-издания.
```

## 1.9 MyST: вставки и медиа {#sec-myst-media}

### 1.9.1 include

```{include} _shared/intro.md
```

#### 1) literalinclude

```{literalinclude} assets/sample.py
:language: python
:lines: 1-10
```

### 1.9.2 figure

```{figure} assets/pixel.png
:name: fig-pixels
:alt: Тестовое изображение-градиент
:width: 40%
:align: center

Подпись к рисунку: градиент, заданный программно.
```

### 1.9.3 table (директива)

```{table} Сравнение форматов вывода
:name: tbl-formats

| Формат | Движок          | Назначение        |
|--------|-----------------|-------------------|
| PDF    | WeasyPrint      | печать            |
| HTML   | браузер + KaTeX | веб               |
| DOCX   | ODF-конвертер   | офисные документы |
```

### 1.9.4 list-table

```{list-table} Ключи сборки
:header-rows: 1
:name: tbl-build

* - Ключ
  - Значение
* - `-of`
  - формат вывода: pdf, html, docx, …
* - `--myst`
  - включить MyST
* - `-oo`
  - переопределение опций (autonum_tables и т. п.)
```

### 1.9.5 code-block

```{code-block} python
:name: lst-hello
:caption: Функция приветствия
:linenos: true

def hello(name: str) -> str:
    return f"Привет, {name}!"
```

## 1.10 MyST: документные директивы {#sec-myst-doc}

### 1.10.1 appendix

```{appendix}
Содержимое приложения, сгенерированное директивой `{appendix}`.
```
### 1.10.2 glossary (директива)

```{glossary}
VaultLine
  Генератор печатных документов и сайтов из Markdown.

VL Markdown
  Диалект разметки, поддерживаемый VaultLine.
```

### 1.10.3 bibliography (CSL-стиль)

```{bibliography} refs.bib
:style: gost
:locale: ru-RU
```


### 1.10.4 review-comment (только в режиме `--review`)

```{review-comment} Рецензент
Замечание рецензента: проверить нумерацию таблиц.
```

## 1.11 MyST: директивы-источники {#sec-myst-sources}

### 1.11.1 openapi

```{openapi} api.yaml
```

### 1.11.2 jsonschema

```{jsonschema} schema.json
```

### 1.11.3 docstring

```{docstring} assets/sample.py
:symbol: sample.hello
```

### 1.11.4 command-output

```{command-output} echo "VL Markdown"
:lang: text
```

### 1.11.5 cli-help

```{cli-help} vaultline
```

## 1.12 Роли и кросс-ссылки {#sec-crossref}

### 1.12.1 Роли (inline)

- Роль-ссылка на рисунок: {ref}`fig-pixels`
- Роль-ссылка с текстом: {ref}`подпись <fig-pixels>`
- Роль numref на таблицу: {numref}`tbl-formats`
- Роль doc на заметку: {doc}`other-note`
- Роль term на термин: {term}`VL Markdown`
- Роль cite на источник: {cite}`knuth1984`

### 1.12.2 Объявления меток

Рисунок с меткой `fig:`:

![Схема с меткой](assets/pixel.png){#fig:gradient}

Таблица с меткой `tbl:`:

| A | B |
|---|---|
| 1 | 2 |
{#tbl:data}

Листинг с меткой `lst:` объявлен в §4 как `{#lst:snippet}`,
формула с меткой `eq:` — в §6 как `{#eq:euler}`.

### 1.12.3 Ссылки по меткам `[#kind:label]`

- Рисунок: [#fig:gradient]
- Таблица: [#tbl:data]
- Формула: [#eq:euler]
- Раздел (заголовок `{#sec:top}`): [#sec:top]
- Листинг: [#lst:snippet]

### 1.12.4 Указатель `{index}`

Роль `{index}`термин`` помечает термин, директива `{index}` печатает задний
указатель (в печати — номера страниц, в HTML — ссылки):

Термины: {index}`VaultLine`, {index}`VL Markdown`, {index}`структура <данных>`.

```{index}
```

## 1.13 Подстановки и defines {#sec-substitutions}

**Из frontmatter** (любой ключ, включая вложенные и не-ASCII):

- `{{ title|upper }}` → {{ title|upper }}
- `{{ title }}` → {{title }}
- `{{ author }}` → {{ author }}
- `{{ФИО}}` (кириллица) → {{ФИО}}
- `{{ fields.organization.name }}` (вложенный) → {{ fields.organization.name }}
- `{{ fields.code }}` → {{ fields.code }}

**Из defines/CLI** (`-oo define=…`) с фильтром:

- `{{ version }}` → {{ version }}
- `{{ product|upper }}` (фильтр) → {{ product|upper }}
- `{{ product | upper }}` (пробелы вокруг `|`) → {{ product | upper }}

**Прочее:**

- Через движок сниппетов: {{ snippet("greeting") }}
- Значение из `document`: {{ document.type }}

> Неразрешённые подстановки дают диагностику `MYST-SUBST-MISS`
> или `MYST-SNIPPET-MISS`. Фильтры: `upper`, `lower`, `title`, `capitalize`, `trim`.

## 1.14 Колонтитулы и плейсхолдеры {#sec-headers}

Колонтитулы заданы во frontmatter (`page.headers`) и используют плейсхолдеры
уровня шаблона: `{page}`, `{pages}`, `{title}`, `{chapter}`, `{section}`,
`{date}`, `{time}`. Плюс переменные MyST: `{name}`.

## 1.15 Сводка конструкций {#sec-summary}

| Раздел | Что проверяется | Форматы |
|:-------|:----------------|:--------|
| §0 | CommonMark, инлайн, ссылки, картинки, цитаты, HR | все |
| §1 | GFM-таблицы, **MultiMarkdown** (colspan `\|\|`, rowspan `^^`, multibody, caption), grid, списки, определения, сноски, зачёркивание, типографика | все |
| §2 | атрибуты, fenced divs, `.unnumbered`, `{-}`, **колонки** `grid`/`multi-column`, **разрыв `///`** | html/pdf/docx |
| §3 | wikilinks, embeds, callouts и алиасы, **Obsidian inline** (`==`/`#tag`/`^`), **комментарии `%%`** | Obsidian, все |
| §4 | код и подсветка | все |
| §5 | Mermaid | pdf(png)/html(js) |
| §6 | формулы | pdf(MathML)/html(KaTeX) |
| §7 | MyST admonitions, `only`/`if` | все |
| §8 | include, literalinclude, figure, table, list-table, code-block | все |
| §9 | appendix, glossary, bibliography (CSL-стиль `:style:`/`:locale:`), review-comment | все |
| §10 | openapi, jsonschema, docstring, command-output, cli-help | все |
| §11 | роли, метки, `[#kind:]`, указатель `{index}` | все |
| §12 | подстановки из frontmatter/defines (в т. ч. вложенные, кириллица), фильтры `upper`/`lower`/… | все |
| §13 | колонтитулы, плейсхолдеры | pdf/docx/html |

---

<!-- Конец тестовой заметки. -->
