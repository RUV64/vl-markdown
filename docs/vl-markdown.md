# VL Markdown — черновик диалекта

> **Разделение (актуально):** ядро диалекта — `docs/vl-markdown-pure.md`
> (работает всегда); конструкции вне ядра (маркер `[myst]`) —
> `docs/vl-markdown-extras.md` (флаг `-oo extras=true`; прежний `myst` устарел).

> **Статус:** инвентаризация того, что VaultLine **понимает сейчас** (по коду).
> Файл для ревизии: позже решим, что оставить, что убрать, что доделать.
> Источники: `_core/markdown_pipeline.py`, `_core/myst/*`, `_core/crossref.py`,
> `_core/_icons.py`, `_core/document_plan.py`, `src/data/defaults.toml`,
> `plugins/_helpers_links.py`, `docs/user-guide/60.sintaksis/*`.

Легенда: **[ядро]** — стабильный контракт; **[расширение]** — mdit-py-plugins;
**[myst]** — директивы/роли MyST; **[obsidian]** — синтаксис Obsidian;
**[инертно]** — принимается, но не обрабатывается; **[вопрос]** — ревизовать.

---

## 0. Базовый уровень (CommonMark)

- CommonMark + разрешённый inline HTML (`html: True`), типографика (`typographer`).
- ATX-заголовки `#` … `######`; **авто-якоря H1–H3** (`anchors_plugin`) — для ссылок `[[Note#section]]`. **[ядро]**
- Абзацы, жёсткие переносы; `**strong**`, `*em*`, inline-`` `code` ``.
- Ссылки `[text](url)`, автоссылки `<url>`, `linkify` (без `fuzzy_email`).
- Изображения `![alt](src)`, в т.ч. `data:image/*`.
- Цитаты `>`, горизонтальные линии `---`.
- Списки `-/*/+`, нумерованные `1.`, вложенные.

## 1. Расширения Markdown (mdit-py-plugins + свои) **[расширение]**

- **Таблицы**: канон — **MultiMarkdown** (см. `docs/vl-markdown-pure.md`): строки `|`,
  выравнивание `:`, разделитель `----`/`====`, объединение столбцов доп. `|`, объединение
  строк `^^`, пустая строка → новый `<tbody>`, подпись `[ Подпись ]` строкой сразу под
  таблицей (опц. метка). GFM-pipe с подписью `: Caption`/`Table: Caption` и grid-таблицы
  Pandoc `+---+` — **алиасы** (совместимые входы), не канон. **Ячейки**: у pipe/MMD и
  grid `+---+` инлайн-Markdown разбирается.
- **Списки определений**: `Термин` + `: Определение`.
- **Сноски**: `[^1]` и `[^1]: текст`.
- **Зачёркивание** `~~…~~`; `smartquotes`/`replacements` (типографика).
- **Атрибуты** `{#id .class key=val}` (attrs plugin) — на блоках/заголовках.
- **Fenced divs**: `::: {.class}` … `:::` → `<div class="class">`.
- **Заголовки**: `{#id}`, `.unnumbered`, `{-}` (без номера и вне оглавления).
- **Код-блоки** ```` ```lang ```` (подсветка), **Mermaid** ```` ```mermaid ````
  (режимы `image`/`div`/`code`). Диаграмма нумеруется как рисунок: подпись
  `Рис. N` ставится автоматически, текст подписи берётся со следующей строки,
  метка кросс-ссылки `{#fig:label}` — отдельной строкой сразу после блока
  (в отличие от markdown-картинки, у диаграммы нет alt-строки под метку).
- **Формулы**: `$…$`, `$$…$$`, fenced math → MathML (pdf/odt); на `-of html` —
  клиентский KaTeX.

## 2. Obsidian **[obsidian]**

- **Wikilinks**: `[[target]]`, `[[target|label]]`, `[[Note#section]]` (резолв по
  stem/aliases).
- **Вложения**: `![[file]]`; изображения — `![[image.png|300x200]]` (ширина×высота;
  `|300` — только ширина, пропорционально). Трансклюзия заметок `![[Заметка]]` /
  `![[Заметка#^block]]` (канон рисунков — embeds; заменяет MyST `{figure}`).
- **Комментарии**: `%% … %%` — инлайновые и блочные (строка начинается с `%%` и до
  следующего `%%`; может занимать строки). В обычном режиме удаляются, в `--review` —
  видимая врезка. HTML `<!-- … -->` — passthrough.
- **Callout’ы**: `> [!type]` (однострочные и многострочные). Канонические типы:
  `note, abstract, info, tip, important, success, question, warning, attention,
  danger, example, quote`. **Алиасы**: `summary, tldr, hint, check, done, help,
  faq, caution, error, bug, failure, fail, missing, cite`.
- **Frontmatter** — fenced YAML `---` (см. §7).
- **Разметка Obsidian** (обрабатывается): `==highlight==` → `<mark>`; `#tag` → тег-спан;
  `^blockref` → скрытый якорь (для `![[Заметка#^blockref]]`); `<mark>` — raw HTML.
  В print-форматах `#tag`/`^blockref` не выводятся (viewer-only, см. §11).

## 3. MyST-директивы (fenced ```` ```{name} ````) **[myst]**

- **Admonitions**: `note, tip, warning, danger, important, caution, attention,
  example, seealso, abstract, todo, deprecated, versionadded, versionchanged`;
  общая `admonition`; условные `only`/`if`.
- **Вставки**: `include`, `literalinclude`.
- **Медиа/таблицы/код**: `figure`, `table`, `list-table`, `code-block`.
- **Документ**: `appendix`, `glossary`, `bibliography`, `review-comment`.
- **Источники (этап 7):** `openapi`, `jsonschema`, `docstring`, `command-output`,
  `cli-help`.
- **Опции директив** `:key: value`; **метка** `(label)=` в начале тела.

## 4. Роли (inline `{role}`) **[myst]**

`{ref}`, `{doc}`, `{numref}`, `{term}`, `{cite}`.

## 5. Кросс-ссылки и метки **[ядро]**

- Объявления: `![…](…){#fig:label}`, таблица `{#tbl:label}`, формула `$$…$${#eq:label}`,
  заголовок `## … {#sec:label}`, а также `{#lst:label}`.
- Ссылки: `[#fig:label]` → «рис. N», `[#tbl:label]` → «табл. N», `[#eq:label]` → «(N)»
  (**без `<a>`** — доделать), `[#sec:label]` → «разд. N».
- Роли-ссылки: `{ref}`/`{numref}`.

## 6. Подстановки и defines **[myst]**

- Подстановки: `{{ key }}` и `{{ snippet("name") }}` (неразрешённые → диагностика
  `MYST-SUBST-MISS`/`MYST-SNIPPET-MISS`).
- Источники defines: `-oo define=…`, `-oo defines`, `defines` шаблона, env
  `VAULTLINE_DEFINE_*`, реквизиты как namespace.
- Плейсхолдеры колонтитулов (уровень шаблона): `{page}`, `{pages}`, `{title}`,
  `{chapter}`, `{section}`, `{date}`, `{time}`.

## 7. Frontmatter (допустимые ключи)

Список `frontmatter_keys` (`src/data/defaults.toml`):
`fields, gost, gost19, gost34, options, page, document, draft, template,
glossary, title, author, date, version, description, aliases`.

- **`fields`** — реквизиты (ГОСТ): `code, literal, kind, name, subname, system,
  organization, persons, changes`.
- **`page`** — `size`, `orientation`, `margins_mm`, `type`, `headers`
  (`first/even/odd` → `top_left`…`bottom_right`).
- **`document`** — роли/секции документа: `title, approval, annotation, toc, body,
  appendix, bibliography`.
- **`options`** — `autonum_images`, `autonum_tables`, `draft_excludes`,
  `gost_templates`.
- **`template`** — имя шаблона; **`draft`**, **`glossary`** — режим/глоссарий.

## 8. Что ревизовать (открытые вопросы) **[вопрос]**

1. **Разметка Obsidian** `==highlight==`, `#tag`, `^blockref`, `<mark>` — **решено:
   обрабатывать** (не passthrough), см. §8.
2. **Кросс-ссылки**: сделать `[#eq:]` настоящей ссылкой; свести `{ref}`/`{numref}`
   и `[#kind:]` к одному синтаксису.
3. **Дублирование**: `{figure}`/`{table}` vs GFM-таблицы + `{#…}`-атрибуты;
   `{code-block}` vs ```` ```lang ````.
4. **Условные блоки** `only`/`if` — оставить (влияет на детерминизм/профили)?
5. **`review-comment`** — развивать или удалить.
6. **`include`/`literalinclude`** — правила безопасности/абсолютных путей.
7. **Подстановки**: единый синтаксис `{{ }}` vs `{name}`.
8. **Obsidian-специфика** (`^blockref`, датавью-инлайн?) — нужна ли вообще как
   часть диалекта или это passthrough.

### Зафиксированные решения ревизии

- **Выноски** — только Obsidian callout `> [!type]`; MyST-admonitions `{note}` и др. — алиас.
- **Рисунки** — только Obsidian-embed `![[pic.png|300x200]]` (MyST `{figure}` — алиас).
- **Таблицы** — только MultiMarkdown (GFM-pipe/grid — алиасы).
- **Комментарии** — `%% … %%` (как в Obsidian; HTML `<!-- -->` — passthrough).
- **Разметка Obsidian** — `==highlight==`, `#tag`, `^blockref`, `<mark>` обрабатывать.
- **Плейсхолдеры/подстановки** — единый формат **`{{ }}`** (см. §10).
- **Разрыв страницы** — **`///`** (см. §9).
- **Алиасы не отбрасываются** — продолжают обрабатываться; рекомендованный набор — `docs/vl-markdown-pure.md`.

## 9. Разрыв страницы `///` и управление разбиением **[ядро]**

### 9.1. Оператор `///` — принудительный разрыв страницы **(реализовано)**

Строка, состоящая из **трёх и более слэшей** `///` в начале строки (колонка 0),
задаёт принудительный разрыв страницы:

```markdown
Текст до разрыва.

///

Текст после разрыва (с новой страницы).
```

Семантика и правила разбора:

- эквивалент CSS `break-after: page`; в HTML-выводе — `<div class="page-break"></div>`;
- распознаётся **только в начале строки**; `////`+ равнозначны `///`;
- игнорируется внутри fenced/indented code, инлайн-кода, математики `$…$`/`$$…$$`,
  Mermaid и прочих «сырых» блоков;
- не срабатывает внутри цитат и списков (`> ///`, `- ///`) — там это не начало строки;
- не путается с `%%`-комментарием и с `---` (горизонтальная линия).

Поддержка по форматам вывода:

| Формат | Поведение |
|---|---|
| PDF / ODT / FODT / DOCX / ODF | разрыв страницы (`break-after: page`) |
| HTML / SITE | визуальный разделитель; при печати браузера — разрыв страницы |
| EPUB | разрыв страницы (`page-break`) |
| MD | строка `///` сохраняется как есть |

Совместимость: fenced-div `::: {.page-break}` и ролевые секции шаблона
(`document_layout.sections.<role>.page_break_before/after`) продолжают работать как
**алиасы**; канон — `///`.

### 9.2. Управление разбиением (avoid)

Автоматические правила **уже действуют** в базовом print-CSS и трогать их не нужно:

| Селектор | Правило |
|---|---|
| `h1…h6, .vl-h*` | `break-after: avoid` (заголовок не виснет внизу страницы) |
| `h1, h2, h3` | `break-inside: avoid` |
| `p.caption, figcaption, .table-caption, .listing-caption` | `break-before: avoid` (подпись не отрывается от объекта) |
| `figure, .callout, pre/code, li` | `break-inside: avoid` |
| `tr` | `break-inside: avoid` |

Ручного оператора `avoid` нет: неразрывность обеспечивается авто-правилами выше.

**Отклонено:** оператор `\\\` как аналог `break-after: avoid` — семантически неточен
(это не разделитель, а направленное свойство), конфликтует с экранированием CommonMark
(`\\` + конец строки) и с `\\` в LaTeX-математике, и дублирует уже действующие авто-CSS.

### 9.3. Реализация (для задачи)

- Ранний **построчный лексер** до markdown-парсера (рядом с `_core/fenced_divs.py`),
  с защитой «сырых» блоков (`_core/code_mask.py`).
- Порядок проверок в семействе `///` → `//` (последний не используется — зарезервирован).
- Эмит `<div class="page-break"></div>` (переиспользуется существующий класс).
- Lint-правило: `///` внутри code/math/цитаты/списка → предупреждение; тесты.

## 10. Плейсхолдеры: единый формат `{{ }}`

Решение: **единый формат подстановок — `{{ }}`** (двойные фигурные скобки).
Реализовано как ядровая подстановка (работает без `--myst`); колонтитулы принимают
и `{{ page }}` (канон), и `{page}` (алиас).

```markdown
Версия: {{ version }}, стенд: {{ stand | upper }}.
Сниппет: {{ snippet("greeting") }}.
Колонтитул: {{ title }} · {{ page }}/{{ pages }} · {{ date }}.
```

Почему `{{ }}`, а не `{ }`:

- **`{ }` уже перегружены** в диалекте: директивы `{figure}`, роли `{ref}`,
  атрибуты `{#id .class}`, условные `{if} expr`. Одинарные скобки создадут
  неоднозначность и будут конкурировать с ними.
- **`{{ }}` — де-факто стандарт** (Jinja2, Liquid, Handlebars, MyST-substitutions):
  узнаваемо, тривиально парсится, не конфликтует с атрибутами.
- **Единый реестр**: имена, фильтры (`|`), сниппеты — один синтаксис для тела
  и для колонтитулов шаблона.

Миграция: шаблонные `{page}`/`{pages}`/`{title}`/`{chapter}`/`{section}`/`{date}`/`{time}`
и MyST `{name}` приводятся к `{{ page }}` … `{{ name }}`.

**Встроенные (жёстко реализованные) плейсхолдеры** (сейчас в синтаксисе `{…}`):

| Плейсхолдер | Значение |
|---|---|
| `{page}` | номер страницы — `counter(page)` |
| `{pages}` | всего страниц — `counter(pages)` |
| `{title}` | заголовок — `string(doctitle)` |
| `{chapter}` | глава (H1) — `string(chapter)` |
| `{section}` | раздел (H2) — `string(section)` |
| `{date}` | текущая дата (`%x`) |
| `{time}` | текущее время (`%X`) |
| `{name}` | значение из defines/substitutions (плоский ключ) |

Источники значений: env `VAULTLINE_DEFINE_*`, `defines`/`myst.substitutions` шаблона,
**все ключи frontmatter** (top-level и вложенные, включая кириллицу), `-oo define=`,
глоссарий. В подстановках `{{ }}` доступен любой ключ frontmatter, напр. `{{ФИО}}`,
`{{ organization.name }}`, `{{ fields.code }}` (вложенные — по точке).

## 11. Поведение по форматам (print vs html)

В печать (**pdf, docx, odt, fodt, odf**) не должны попадать viewer-only конструкции:
`#tag` — удаляется, `^blockref` — только `id`, `==highlight==`→`<mark>`, `<mark>` —
как есть.

> Итог ревизии станет спецификацией «VL Markdown v1»: набор конструкций с
> гарантированной поддержкой во всех выходных форматах. Рекомендованный набор —
> `docs/vl-markdown-pure.md`; алиасы не отбрасываются.
