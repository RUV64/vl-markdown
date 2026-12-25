# Релиз плагина VL Markdown

1. Обновите версию во всех файлах:
   - `package.json` → `"version": "X.Y.Z"`
   - `manifest.json` → `"version": "X.Y.Z"`
   - `versions.json` → добавьте `"X.Y.Z": "1.4.0"` (или актуальный `minAppVersion`)
   Проще одной командой: `pnpm run version:bump` (правит все три файла разом).
2. Добавьте в `CHANGELOG.md` секцию `## [X.Y.Z] — <дата>` с изменениями
   (формат — [Keep a Changelog](https://keepachangelog.com/)). Из неё workflow
   соберёт тело релиза; без секции релиз упадёт.
3. Проверьте сборку и проверки локально:
   ```bash
   pnpm install --frozen-lockfile
   pnpm run check          # typecheck + тесты + линтер + стенды + ссылки vault
   pnpm run build          # собирает release/vl-markdown/
   pnpm run release:notes -- X.Y.Z   # проверка тела релиза → release/notes.md
   pnpm run submission:check
   ```
4. Закоммитьте и отправьте изменения:
   ```bash
   git add manifest.json package.json versions.json CHANGELOG.md
   git commit -m "chore: release X.Y.Z"
   git push
   ```
5. Создайте и отправьте тег (числовой, без префикса `v`):
   ```bash
   git tag X.Y.Z
   git push origin X.Y.Z
   ```

## Что происходит после push и тега

`RUV64/vl-markdown` — основная площадка разработки, поэтому все изменения идут
прямо в GitHub; отдельного зеркала нет.

- На push в `main` и в pull request workflow **CI** (`.github/workflows/ci.yml`)
  гоняет typecheck, линтер, тесты, сборку, стенды и `submission:check`.
- На числовой тег workflow **Release** (`.github/workflows/release.yml`) собирает
  плагин, проверяет, что версия в `manifest.json` совпадает с тегом, генерирует
  тело релиза из `CHANGELOG.md` (`pnpm run release:notes`) и прикрепляет к
  GitHub Release:
  - `release/vl-markdown/main.js`
  - `release/vl-markdown/manifest.json`
  - `release/vl-markdown/styles.css`

  Именно из этого релиза Obsidian ставит плагин, поэтому тег обязан совпадать с
  `version` в `manifest.json`.

## Артефакты релиза

- `pnpm run build` формирует `release/vl-markdown/` (`main.js`, `manifest.json`,
  `styles.css`, `versions.json`).
- `pnpm run release:notes` формирует `release/notes.md` — тело релиза из CHANGELOG.
- Каталог Obsidian доставляет только `main.js`, `manifest.json` и (опционально)
  `styles.css`; `versions.json` едет в репозиторий, но не в релиз.
