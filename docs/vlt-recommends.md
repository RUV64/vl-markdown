# Рекомендации: интеграция `vl-markdown` с `vl-tools`

> **Статус: выполнено в `vl-markdown` 2.3.0** (см. `CHANGELOG.md`, `KNOWLEDGE.md`
> §4.2/§9). Ниже — исходный план; пункты отмечены ✅ по мере реализации.
>
> План исправлений для интеграции с универсальным тулбаром **`vl-tools`**
> (`~/Документы/vl-tools`). Контракт — `vl-tools/docs/vl-contract.md`
> (`src/vl-api.ts`). Уровень 0 (реестр команд) уже поддержан в `vl-tools`;
> уровень 1 (провайдер) — рекомендуемый.

## Текущее состояние (до 2.3.0)

- Рендер VL-конструкций (чтение + Live), каталог вставок (~50 команд),
  декларативные настройки.
- id команд: часть с префиксом `vl-` (`vl-insert`, `vl-smart-action`,
  `vl-strip-markup`, `vl-frontmatter-wizard`, `vl-grid-wizard`), часть — без
  (`dir-*`, `role-*`, `label-*`, `grid-2/3`, `table`, `hr`, …).
- Нет i18n-слоя (`locales/`) и констант-JSON.
- Нет команд переключения режимов вывода (чтение/Live/исходник).
- Публичный `api` (`src/api.ts`) отдаёт `parseFences`/`fenceAt` — это **вход** для
  потребителей, а не публикация обработчиков в `vl-tools`.

## План

1. ✅ **Опубликовать провайдер в `vl-tools`** (уровень 1) из `onload()` и
   `onLayoutReady()`; при выгрузке — `unregisterHandlers('vl-markdown')`.
   Группы: «Вставка», «Директивы», «Роли», «Метки», «Подстановки»,
   «Сетки/контейнеры», «Вид». Обработчики — по одному на элемент каталога
   (`src/vl-tools.ts`, `publishVlProvider()` в `src/main.ts`).
2. ✅ **Локализовать названия.** `title` — готовая строка; слой i18n по схеме
   `rutypograph-ob` (плоские ключи, `locales/{ru,en}.json`, `src/i18n/`).
   `titleKey` — задел. Русские названия каталога берутся из данных (без дублей).
3. ✅ **Стабилизировать id команд** и привести к префиксу `vl-`:
   `vl-insert`, `vl-insert-<item>`, `vl-mode-reading|live|source`,
   `vl-strip-markup`, `vl-smart-action`. Голые `dir-*`/`role-*` — только как
   id элементов каталога, не как публичные id команд.
4. ✅ **Команды режимов вывода** — `vl-mode-reading`, `vl-mode-live`,
   `vl-mode-source` (группа «Вид» панели); ядро — `src/output-mode.ts`.
5. ✅ **Вынести константы в JSON** (каталог элементов, карты иконок) —
   `src/constants/catalog.json`, `src/constants/icons.json`, для единообразия с
   `rutyp`/`vl-tools`.

## Пример публикации

```ts
const vt = (app.plugins as any).plugins['vl-tools'];
vt?.api?.registerHandlers({
    pluginId: 'vl-markdown',
    pluginName: 'VL Markdown',
    version: '1.0.0',
    groups: [{ id: 'directives', title: t('groups.directives'), icon: 'file-text' }],
    handlers: [
        { id: 'dir-figure', title: t('insert.figure'), group: 'directives', icon: 'image',
          run: (ctx) => insertConstruct(ctx.editor, 'figure') },
        // …остальной каталог
    ],
});
```

## Замечания

- `vl-tools` уже умеет добавлять `vl-markdown:vl-insert*` в панель кнопкой
  «Добавить команды вставки VL» (уровень 0). После публикации провайдера это
  станет не нужно.
- `README`/`docs` в `vl-tools` ссылаются на рендерер как на владельца диалекта —
  это остаётся верным; меняется только способ отдачи команд.
