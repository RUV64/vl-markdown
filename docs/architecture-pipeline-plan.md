# План: конвейер парсинга/рендеринга VL Markdown (архитектура плагина)

## Цель

Сделать обработку VL-конструкций стройной и единой (по типу конвейера), чтобы:

- новая конструкция **добавлялась просто** и **сама заявляла о себе** ядру (саморегистрация);
- был **явный порядок** парсинга/рендера с возможностью его менять;
- reading view и live preview не расходились по поведению;
- парсинг оставался по возможности чистым (без зависимостей от Obsidian) и тестируемым.

Документ фиксирует целевую архитектуру и план работ (пункты 1–8). Отмечено, что уже сделано.

## Текущее состояние (после реализации 1–8, полный вынос конструкций — итеративно)

Уже есть (фундамент):

- **markdown-it конвейер** (`src/render/pipeline.ts`): плагины саморегистрируются через `registerMdPlugin({id, order, apply})`, собираются по `order`; порядок меняется `setMdPluginOrder()`. Есть `extraPlugins` для расширения.
- **Реестр директив** (`src/render/directive-registry.ts`, чистый): `registerDirective/getDirectiveHandler/listRegisteredDirectives/resetDirectiveRegistry`. `src/render/directives.ts` диспетчеризует по реестру; встроенные директивы саморегистрируются (без switch).
- **Блочные проходы Live Preview** (`src/render/liveplan.ts`): `registerLiveBlockPass({id, order, setting, collect})`, `listLiveBlockPasses()`, `setLiveBlockPassOrder()`. `planLiveBlocks()` исполняет проходы по порядку с общими `covered`/маской кода. Встроенные проходы саморегистрируются.
- **Порядок чтения** (`src/render/reading-order.ts`): `READING_PASS_ORDER` + `setReadingPassOrder()`; `src/reading.ts` выполняет декларативный список проходов в этом порядке.
- **Реестр имён ролей** (`src/render/role-registry.ts`): `registerRoleSpec/listRoleSpecs/allRoleNames/roleNamesByKind`; `src/render/roles.ts` берёт имена из реестра (самозаявление групп ролей).
- **Модуль фаз** (`src/render/order.ts`): `PHASE_ORDER`/`sortOrdered` подключён к сортировке реестров.
- **Единая точка импорта** (`src/render/constructs/index.ts`), **общий `buildEnv`** (`render/env.ts`), **фабрики ролей** (`role-handlers.ts`, `role-inline.ts`).
- **Диагностика реестров** в `src/main.ts` (команда `diagnostics`).
- Тест на инварианты реестров: `tests/registry.test.ts` (проходит вместе со всем набором).

Что осталось (итеративно, без смены поведения):

- полный вынос каждой конструкции в `src/render/constructs/<name>.ts` (сейчас общая инфраструктура выделена, но тела проходов частично живут в оркестраторах);
- единый `buildRenderContext` целиком и `registerRole({renderInline/renderNode})` в самом реестре;
- fixture-тесты паритета reading↔LP на уровне DOM (linkedom).

## Целевая модель

### Ядро (чистое, насколько возможно)

Ядро хранит только реестры и исполняет конвейер; оно **не импортирует** конкретные конструкции.

Единый контракт конструкции (декларация):

```ts
interface ConstructSpec {
  id: string;
  phase: "normalize" | "structure" | "block" | "inline" | "post";
  order: number;                 // приоритет внутри фазы
  after?: string[];              // мягкие зависимости
  enabled?: (s: Settings) => boolean;

  // чем конструкция может заявить о себе (любое подмножество):
  mdPlugin?: MdPluginSpec;                       // markdown-it
  directives?: string[];                         // имена директив
  directiveHandler?: DirectiveHandler;           // рендер директивы
  livePass?: LiveBlockPass;                      // распознавание блока (план)
  liveRender?: LiveBlockRenderer;                // kind -> виджет
  readingPass?: ReadingPassSpec;                 // проход чтения
  roles?: RoleSpec[];                            // роли
}
```

Практически (эволюционно, без большого переписывания за раз): оставить отдельные реестры, но привести их к одному контракту/фазам и сделать единую точку регистрации.

### Реестры (источник правды)

- `md-plugins` — плагины markdown-it (есть).
- `directive-registry` — директивы (есть).
- `role-registry` — имена/виды ролей (есть) → расширить до обработчиков.
- `live-block-registry` — проходы планирования (есть) + рендереры `kind -> widget` (добавить).
- `reading-pass-registry` — проходы чтения (перевести с константного порядка на регистрацию).

Все реестры: `register*`, `list*` (отсортировано по фазе/порядку/after/id), `set*Order` (патч), `reset*` (тесты).

### Порядок (явный, изменяемый)

- Порядок = **фаза** + **order** + мягкие `after` + стабильный `id` (`src/render/order.ts`).
- Жёстко заданных списков в оркестраторах нет: оркестратор берёт `list*()`.
- Изменение порядка — `set*Order({...})` (или конфиг/настройка поверх; по умолчанию — константы по умолчанию в модулях конструкций).

## План работ (1–8)

> Статус: 1, 2, 6, 8 закрыты; 3, 4, 5, 7 закрыты частично (общая инфраструктура и
> дедупликация сделаны, полный вынос всех конструкций в `constructs/*` — итеративно).
> Поведение сохранено: `pnpm run typecheck`, `pnpm run lint`, `pnpm test`,
> `pnpm run stand:live` — зелёные.

### 1. Довести самозаявление до конца (единый контракт) — готово
- [x] Общий тип контракта/фаз (`src/render/order.ts`) используется реестрами (сортировка `sortOrdered`).
- [x] Реестр рендереров блоков LP (`registerBlockRenderer`), `livepreview.ts` диспетчеризует по реестру вместо `switch`.
- [x] Проходы reading: `registerReadingPass`/`listReadingPasses` (исполняемые) + back-compat `ReadingPassSpec`; `reading.ts` исполняет шаги по `READING_PASS_ORDER` из реестра.
- [x] Спец-кейс `fenced-div` вынесен в декларативный `enabled(settings)` прохода.

### 2. Единая точка импорта регистраций — готово
- [x] `src/render/constructs/index.ts` импортирует встроенные регистрации (pipeline, liveplan, roles, directives, reading-order).
- [x] Подключён один раз из `src/main.ts`.
- [x] Идемпотентность обеспечена (реестры на `Map`).

### 3. Разбить монолиты на модули-конструкции — частично
- [x] Выделены общие модули: `role-handlers.ts`, `role-inline.ts`, `env.ts`, реестры/порядок.
- [x] Чистые парсеры сохранены как «движок» конструкций.
- [ ] Полный вынос каждой конструкции в `src/render/constructs/<name>.ts` — итеративно (без смены поведения).

### 4. Общий контекст и фабрики (паритет reading/LP) — частично
- [x] Общий `buildEnv` (`render/env.ts`) для reading и LP (устойчив к отсутствию `app.vault`).
- [x] Единая фабрика role-handlers (`render/role-handlers.ts`) — reading; HTML-рендер ролей общий (`render/role-inline.ts`) — LP.
- [x] Резолвинг меток/цитат общий (role-handlers/role-inline поверх `xref`/`citations`).
- [ ] Единый `buildRenderContext` целиком (структура из плана) — следующий шаг.

### 5. Роли — саморегистрируемые обработчики — частично
- [x] `role-registry` — единый источник имён/видов/порядка (ref/cite/context/simple саморегистрируются).
- [x] Ручные списки в `livepreview.ts` заменены общим `role-inline.ts`; сборка handler-map в `reading.ts` заменена `buildRoleHandlers`.
- [ ] Полный `registerRole({renderInline/renderNode})` в самом реестре — следующий шаг.

### 6. Порядок как фазы + приоритет (+ after) — готово
- [x] `order.ts` (`phase → order → after → id`) подключён к сортировке реестров.
- [x] `table-inline` объявлен пост-проходом с `after: ["mmd-tables","grid-tables"]` в `reading-order.ts`.
- [x] Дефолтный порядок задокументирован ниже и выводится в диагностике.

### 7. Тесты паритета и инварианты конвейера — частично
- [x] Инварианты реестров (не пусты/отсортированы), регистрация «в одном месте» (директива/md-плагин/LP-проход), смена порядка LP и reading.
- [ ] Fixture-тесты паритета reading↔LP на уровне DOM (linkedom) — следующий шаг.

### 8. Чистое/Obsidian-зависимое разделение + диагностика — готово
- [x] Чистые реестры без `obsidian` (`order`, `registry`, `directive-registry`, `role-registry`, `reading-order`, `reading-pass-registry`); Obsidian-рендер остаётся в `directives.ts`.
- [x] Чистые решения (порядок/парсинг/сопоставление) держатся вне Obsidian.
- [x] Диагностическая команда выводит реестры и порядок (md-плагины, директивы, LP-проходы, reading-проходы, роли).
- [ ] Обновить `KNOWLEDGE.md` (раздел об архитектуре) после стабилизации.

## Дефолтный порядок (текущий, целевой)

### markdown-it плагины
`myst-block (10) → colon-fence (20) → mark (30) → mmd-caption (40)`

### Live Preview блоки (план)
`columns (10) → math (20) → fenced-div (30) → directives (40) → tables (50) → def-list (60) → numlist (70) → page-break (80)`

### Reading проходы
`restore-code (10) → page-break (20) → numlist (30) → fences (40) → columns-callout (50) → def-lists (60) → data-uri-images (70) → image-attributes (80) → image-captions (90) → math-fences (100) → block-embeds (110) → attributes (120) → review-notes (130) → roles (140) → directives (150) → xrefs (160) → anchors (170) → substitutions (180) → chips (190) → mmd-tables (200) → grid-tables (210) → table-inline (220, post/after tables)`

## Определение готовности

- Новая конструкция добавляется созданием одного модуля-конструкции + регистрацией (и, при необходимости, настройкой/стилем), без правки switch/жёстких списков в оркестраторах.
- Порядок меняется конфигурацией (`set*Order`/фазы), без переписывания оркестраторов.
- `pnpm test`, `pnpm run typecheck`, smoke/stand проходят; есть тест паритета и тест на регистрацию.
- Диагностика показывает фактический реестр и порядок.

## Риски и ограничения

- **Два контура рендера** (DOM post-processor и CM6) объективно различаются; «одна декларация на оба» возможна только для парсинга/плана и частично для рендера. Полная унификация потребует адаптеров общего рендер-описания — делать итерационно.
- **Совместимость поведения**: рефакторинг менять порядок/перекрытие нельзя; фиксировать тестами на существующих фикстурах (`tests/reading-*.spec.mjs`, `tests/myst-live.spec.mjs`).
- **Саморегистрация и бандлинг**: важна единая точка импорта, иначе tree-shaking/порядок импортов «потеряет» конструкцию.
- **Производительность**: не делать повторные полные проходы по документу без нужды (уже есть кэши индекса/фенсов/numlist/плана); общий контекст должен вычисляться один раз на секцию/ноту.
