# VL Spec — общий контракт (submodule) и материалы плагина

Общий контракт (словарь, схемы) живёт в отдельном репозитории **`vl-remote`** и
подключён как git-submodule в `spec/shared/`. Локально здесь — только материалы
плагина.

## Состав

| Путь | Что |
|---|---|
| `shared/` (submodule) | `constructs.json`, `aliases.json`, `issues.json`, `markdown-profile.json`, `vl-ir.schema.json`, `project-index.schema.json`, `project-documents.schema.json` |
| `fixtures/` | IR-фикстуры (`*.md` + `*.expected.json`) |
| `oracle/known-divergences.json` | Осознанные расхождения с движком |

## Кодоген

`pnpm run gen:spec` читает `spec/shared/constructs.json` → `src/render/spec-data.ts`
(файл коммитится). Дрейф ловит `tests/spec-data.test.ts`.

## Конформанс

`pnpm run conformance` — IR↔IR (оракул `vaultline <file> -of html`, если рядом есть
`../vline`). Схема IR — из `spec/shared/vl-ir.schema.json`; эталоны — `fixtures/*`,
осознанные расхождения — `oracle/known-divergences.json`.

## Обновление контракта

```bash
git submodule update --remote spec/shared   # подтянуть свежий контракт
pnpm run gen:spec && pnpm test
```
