# Релиз плагина VL Markdown

1. Обновите версию во всех файлах:
   - `package.json` → `"version": "X.Y.Z"`
   - `manifest.json` → `"version": "X.Y.Z"`
   - `versions.json` → добавьте `"X.Y.Z": "1.4.0"` (или актуальный `minAppVersion`)
   Проще одной командой: `pnpm run version:bump` (правит все три файла разом).
2. Проверьте сборку и проверки локально:
   ```bash
   pnpm install --frozen-lockfile
   pnpm run check          # typecheck + тесты + линтер + стенды + ссылки vault
   pnpm run build          # собирает release/vl-markdown/
   pnpm run submission:check
   ```
3. Закоммитьте и отправьте изменения:
   ```bash
   git add manifest.json package.json versions.json
   git commit -m "chore: release X.Y.Z"
   git push
   ```
4. Создайте и отправьте тег (числовой, без префикса `v`):
   ```bash
   git tag X.Y.Z
   git push origin X.Y.Z
   ```

## Что происходит после тега

- **GitLab** job `mirror_github` (`.gitlab-ci.yml`) пушит ветку `main` и теги в
  GitHub-зеркало `RUV64/vl-markdown`.
- **GitHub Actions** workflow `Release` (`release.yml`) собирает плагин, проверяет,
  что версия в `manifest.json` совпадает с тегом, и прикрепляет к GitHub Release:
  - `release/vl-markdown/main.js`
  - `release/vl-markdown/manifest.json`
  - `release/vl-markdown/styles.css`

  Именно из этого релиза Obsidian ставит плагин, поэтому тег обязан совпадать с
  `version` в `manifest.json`.

## Артефакты релиза

- `pnpm run build` формирует `release/vl-markdown/` (`main.js`, `manifest.json`,
  `styles.css`, `versions.json`).
- Каталог Obsidian доставляет только `main.js`, `manifest.json` и (опционально)
  `styles.css`; `versions.json` едет в репозиторий, но не в релиз.
