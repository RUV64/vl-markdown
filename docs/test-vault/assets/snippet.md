---
title: Служебная заметка со сниппетами
tags:
  - vl-markdown/test
  - vl-markdown/служебное
---

# Служебная заметка со сниппетами

Эта заметка не для чтения — в ней объявлены сниппеты для
`{{ snippet("…") }}` (см. `10-подстановки.md`).

<!-- vaultline:snippet greeting -->
Привет из сниппета: **{{ title }}** · стенд `{{ stand }}`.
<!-- /vaultline:snippet -->

<!-- vaultline:snippet signature -->
Подпись: {{ФИО}}
<!-- /vaultline:snippet -->

Проверка: сниппет `greeting` подставляется в `10-подстановки.md`.
