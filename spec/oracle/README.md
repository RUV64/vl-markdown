# Оракул VaultLine (IR↔IR, реализовано)

Цель: сравнить модель документа TS-парсера плагина (`api.toIR`) с IR, который
строит VaultLine (Python) из своего реального конвейера.

## Как это работает

`scripts/conformance.mjs`:

1. **Регрессия** (всегда): `toIR(fixture)` ↔ `fixtures/*.expected.json`.
2. **IR↔IR оракул** (если доступен VaultLine): для каждой фикстуры запускает
   `PYTHONPATH=src python scripts/emit_ir.py <file>` и сравнивает
   нормализованные **инвентари** (без номеров строк/номеров):
   `fences`, `directives`, `math`, `pageBreaks`, `tables(+grids)`, `defLists`,
   `labels`, `citedKeys`.

Расхождения оракула — предупреждения; `--strict-oracle` делает их ошибками.
Осознанные расхождения диалекта перечислены в `known-divergences.json` и не
считаются дрейфом.

## Включение

По умолчанию ищется сиблинг-репозиторий `../vline` (и его `.venv`). Иначе:

```bash
VAULTLINE_REPO=/путь/к/vline VAULTLINE_PY=/путь/к/python pnpm run conformance
```

Если репозиторий/интерпретатор недоступен — шаг печатает «оракул пропущен» и
не влияет на код возврата.

## Эмиттер (сторона VaultLine)

- `src/_core/vl_ir.py` — `emit_ir(text, source_file)`.
  Источник данных: source-скан (fences/directives/math/pageBreaks) +
  `preprocess_myst_markdown` → `build_md_parser().render()` →
  `postprocess_html`/`postprocess_myst_html` (tables/defLists/labels/citedKeys).
- `scripts/emit_ir.py` — CLI, печатает JSON (`spec/vl-ir.schema.json`).

`capabilities` в IR оракула перечисляет, какие поля VaultLine заполняет
надёжно; сравнение идёт только по ним. Сейчас VaultLine заполняет все поля,
включая `grids`, `columns`, `numlist` (порт `src/_core/numlist.py`).

## Дальнейшее развитие

- Добавлять IR-поля в `capabilities` по мере реализации в VaultLine
  (numlist, columns, раздельные grids).
- Расширять `known-divergences.json` только осознанно (с записью причины).
