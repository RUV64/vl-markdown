VL Markdown — тестовая заметка
================================

Папка содержит одну тестовую заметку и три готовых результата её сборки.

Состав
------

    vl-markdown-test.md            тестовая заметка (все конструкции VL Markdown)
    vl-markdown-test.pdf           результат: PDF
    vl-markdown-test.docx          результат: DOCX
    vl-markdown-test.html          результат: HTML
    vl-markdown-test.css           стили для HTML
    vl-markdown-test.assets/       скопированные ассеты для HTML
    assets/pixel.png               картинка (для ![..], ![[..]], {figure})
    assets/sample.py               цель {literalinclude} и {docstring}
    api.yaml                       цель {openapi}
    schema.json                    цель {jsonschema}
    refs.bib                       цель {bibliography} и роли {cite}
    README.txt                     этот файл

ВАЖНО: в этой папке намеренно только ОДИН .md-файл. VaultLine при сборке
сканирует папку заметки: любой соседний .md (или .md во вложенной папке)
воспринимается как дочерний раздел, и заметка превращается в
«контейнер с детьми» (её собственный текст подавляется). Поэтому
вспомогательные .md-цели вынесены на уровень выше:

    ../other-note.md               цель wikilink [[other-note]]
    ../_shared/intro.md            цель директивы {include}

Obsidian
--------

Каталог docs/ репозитория VaultLine — это Obsidian-хранилище. Откройте его,
и файл samples/vl-markdown-test/vl-markdown-test.md отобразится со встроенной
поддержкой wikilinks, вложений и callouts. Цели ../other-note.md и
../_shared/intro.md находятся в том же хранилище, поэтому ссылки разрешаются.
MyST-директивы Obsidian не обрабатывает — они видны как блоки кода; это
ожидаемо, их разбирает VaultLine.

Сборка PDF / DOCX / HTML
------------------------

    cd /path/to/vline

    uv run vaultline docs/samples/vl-markdown-test/vl-markdown-test.md \
      -if myst -oo myst=true -of pdf \
      -out docs/samples/vl-markdown-test/vl-markdown-test.pdf \
      -oo define=version=1.0 -oo define=product=vaultline

    uv run vaultline docs/samples/vl-markdown-test/vl-markdown-test.md \
      -if myst -oo myst=true -of docx \
      -out docs/samples/vl-markdown-test/vl-markdown-test.docx \
      -oo define=version=1.0 -oo define=product=vaultline

    uv run vaultline docs/samples/vl-markdown-test/vl-markdown-test.md \
      -if myst -oo myst=true -of html \
      -out docs/samples/vl-markdown-test/vl-markdown-test.html \
      -oo define=version=1.0 -oo define=product=vaultline

Ключ -if myst (а также -oo myst=true) обязателен: без него MyST-директивы
не разбираются. Флаг -if myst дополнительно сохраняет сборку как один
документ, а не как статью с дочерними разделами.

Ожидаемые диагностики (это часть теста, а не ошибки заметки)
-----------------------------------------------------------

    MYST-INCLUDE-MISS   директивы {include}: цель вынесена из папки
    MYST-SNIPPET-MISS   подстановка {{ snippet("greeting") }} без источника
    MYST-SUBST-MISS     подстановка {{ version }} (задана через -oo define=version=1.0)
    MYST-EXPR           условия {only} linux / {if} edition == "pro" без defines
    WARNING битая ссылка  wikilinks на несуществующие заметки (в тесте есть намеренно)
    WARNING Mermaid/Math  если mermaidx / latex2mathml не установлены — fallback

Что покрывает заметка
---------------------

    §0  CommonMark: заголовки H1-H6, инлайн, ссылки, автоссылки, картинки,
        data-URI, блоки цитат, HR
    §1  Таблицы GFM с выравниванием и подписями, MultiMarkdown-таблицы с
        объединёнными ячейками (colspan ||, rowspan ^^, multibody, caption [ ]),
        grid-таблица Pandoc, списки (все маркеры, вложенность, задачи),
        определения, сноски, зачёркивание, типографика
    §2  Атрибуты {#id .class}, fenced divs, .unnumbered, {-}, колонки
        (::::{grid} + :::{grid-item} и > [!multi-column]), разрыв страницы ///
    §3  Obsidian: wikilinks, вложения, все канонические callouts и алиасы,
        инлайн ==выделение==/#tag/^blockref, <mark>, комментарии %% .. %%
    §4  Код и подсветка, листинг с меткой {#lst:}
    §5  Mermaid (flowchart, sequence, pie)
    §6  Формулы $..$, $$..$${#eq:}, fenced math
    §7  MyST admonitions, условные {only}/{if}
    §8  {include}, {literalinclude}, {figure}, {table}, {list-table}, {code-block}
    §9  {appendix}, {glossary}, {bibliography} (:style: gost / :locale:), {review-comment}
    §10 {openapi}, {jsonschema}, {docstring}, {command-output}, {cli-help}
    §11 Роли {ref} {numref} {doc} {term} {cite}, метки fig:/tbl:/eq:/sec:/lst:,
        ссылки [#kind:label], указатель {index} (роль + директива)
    §12 Подстановки из frontmatter/defines: {{ key }}, вложенные
        {{ organization.name }}, кириллица {{ФИО}}, фильтры {{ key|upper }},
        {{ snippet("..") }}, {{ document.type }}
    §13 Колонтитулы и плейсхолдеры {page} {pages} {title} {chapter} {section} {date} {time}
