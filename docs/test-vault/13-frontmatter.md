---
title: §16–§17 Frontmatter и поведение по форматам
author: Иван Тестов
date: 2026-12-20
version: "1.0"
description: Проверка frontmatter и «viewer-only» разметки.
aliases:
  - Frontmatter test
  - Проверка frontmatter
draft: false
template: ""
glossary:
  ВЛ: Сокращение для VaultLine.
  РАЗМЕТКА: Термин-заполнитель.
options:
  toc_page: true
  autonum_images: true
  autonum_tables: true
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
    odd:
      top_right: "{chapter}"
      bottom_right: "{page}"
document:
  type: Тестовый документ
  version: "1.0"
fields:
  code: АБВГ.123456.789
  literal: О1
  kind: Тестовая заметка
  name: Проверка frontmatter
  system:
    name: VaultLine
  organization:
    name: АО «Тестовая организация»
    department: Отдел документации
  persons:
    developer:
      fio: Иванов И.И.
      date: 2026-12-01
  changes:
    - version: "1.0"
      date: 2026-12-20
      author: Иванов И.И.
      note: Первая редакция
gost:
  title_page: true
  aliases:
    шифр: code
    наименование: name
---

# §16–§17. Frontmatter и поведение по форматам

> **Что проверяем:** доступность любых ключей frontmatter в `{{ }}` (включая
> не-ASCII и вложенные), приоритет `title`, и «viewer-only» разметку из §17.

## Все ключи frontmatter доступны в подстановках

- `{{ title }}` → **{{ title }}** — из frontmatter, а **не** первый H1.
- `{{ author }}` → **{{ author }}**
- `{{ description }}` → **{{ description }}**
- `{{ document.type }}` → **{{ document.type }}**
- `{{ fields.code }}` → **{{ fields.code }}**
- `{{ fields.organization.name }}` → **{{ fields.organization.name }}**
- `{{ fields.persons.developer.fio }}` → **{{ fields.persons.developer.fio }}**
- `{{ gost.aliases.шифр }}` → **{{ gost.aliases.шифр }}**
- `{{ options.autonum_tables }}` → **{{ options.autonum_tables }}**
- `{{ page.size }}` → **{{ page.size }}**
- `{{ glossary.ВЛ }}` → **{{ glossary.ВЛ }}**
- `{{ aliases }}` — список: объект не приводится к строке → остаётся как есть: {{ aliases }}
- `{{ date }}` — встроенный плейсхолдер: чип (не раскрывается в теле).

Списки в frontmatter (`fields.changes`) — массив; подстановка массива не
поддерживается (остаётся как есть):

- `{{ fields.changes }}` → {{ fields.changes }}

## Алиас `title` и первый H1

Первый заголовок ниже: `# Не этот заголовок`. `{{ title }}` выше показывает
значение frontmatter — **проверка приоритета**.

## §17. «Viewer-only» разметка

| Конструкция | HTML/Просмотр | Печать (pdf/docx/odt) |
|---|---|---|
| `#тег` | чип-тег #vl-markdown/test | скрыт (`.tag {display:none}`) |
| `^blockref` | скрытый якорь | только `id`, текста нет |
| `==highlight==` | `<mark>` — ==выделено== | `<mark>` |
| `<mark>…</mark>` | как есть — <mark>raw</mark> | как есть |
| `%% … %%` | удаляется %% вот так %% | удаляется |

Строка с блок-ссылкой:

Печатаемая строка. ^print-block

> В Obsidian мы проверяем только первую колонку (просмотр). Печатное поведение —
> за VaultLine (`-of pdf/docx/odt`), здесь оно приведено как эталон из спеки.

## Ожидаемое поведение

| Режим | Что должно быть |
|---|---|
| Preview | frontmatter **не виден**; `{{ … }}` раскрыты; вложенные ключи по точке работают; не-ASCII ключ `{{ФИО}}` (если задан) работает |
| Preview | `#тег` — чип Obsidian; `^print-block` не виден, якорь есть; `%% … %%` не видно |
| Live | frontmatter-панель Obsidian; подстановки не раскрываются (чипы/текст) |

> [!warning] Расхождения с эталоном
> - `{{ aliases }}` / `{{ fields.changes }}` (списки) не раскрываются: объекты и
>   массивы сознательно не приводятся к строке (иначе `[object Object]`);
> - сквозная автонумерация (`options.autonum_*`) в Obsidian не работает —
>   печать за VaultLine.
