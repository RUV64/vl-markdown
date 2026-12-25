# Публикация в Obsidian Community

Статус: **подготовлено к отправке через developer dashboard** (`community.obsidian.md`).

## Что изменилось в правилах

С мая 2026 Obsidian принимает плагины не через PR в `obsidianmd/obsidian-releases`,
а через портал [community.obsidian.md](https://community.obsidian.md). Запись в
`community-plugins.json` больше не подаётся. Каждая версия плагина проходит
автоматическую проверку на соответствие
[Developer policies](https://docs.obsidian.md/Developer+policies) и
[требованиям к плагинам](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins).

## Чек-лист перед отправкой

- [x] Публичный GitHub-репозиторий с исходниками (`RUV64/vl-markdown`).
- [x] В корне репозитория (на `HEAD` ветки `main`): `README.md`, `LICENSE`,
      `manifest.json`, `versions.json`.
- [x] `id` в `manifest.json` не содержит `obsidian` и не заканчивается на `plugin`
      (сейчас `vl-markdown`).
- [x] `description` короче 250 символов, заканчивается точкой, без эмодзи и без
      слова «Obsidian».
- [x] Версия в `manifest.json` совпадает с тегом GitHub Release.
- [x] В Release приложены `main.js`, `manifest.json` и `styles.css`.
- [x] `pnpm run typecheck`, `pnpm test`, `pnpm run lint`, `pnpm run build`,
      `pnpm run submission:check` проходят.
- [x] CI (GitHub Actions) на Node 24 зелёный.
- [ ] Аккаунт Obsidian и подключённый GitHub-аккаунт на `community.obsidian.md`.
- [ ] `minAppVersion` соответствует реально требуемой версии Obsidian (сейчас `1.4.0`).

## Порядок отправки

1. Войти на [community.obsidian.md](https://community.obsidian.md) под аккаунтом Obsidian.
2. В профиле подключить GitHub (OAuth). Передаётся только имя пользователя и список
   публичных репозиториев — это проверка владения репозиторием.
3. Открыть developer dashboard → **Add plugin or theme** → выбрать репозиторий
   `RUV64/vl-markdown`.
4. Заполнить карточку: название, описание, категории, модель оплаты (**Free**),
   при необходимости ссылки на спонсорство.
5. Нажать **Submit**. Автопроверка запускается сразу; результаты обычно появляются
   в течение нескольких минут.
6. Если ошибок нет — плагин появляется в поиске и в приложении в течение 24 часов.

## Если автопроверка нашла ошибки

1. Внести правки в код и обновить `version` в `manifest.json` (и `versions.json`).
2. Опубликовать новый GitHub Release по тегу, совпадающему с версией, с
   `main.js`, `manifest.json`, `styles.css`.
3. Повторить проверку в dashboard. Версию без изменений повторно не отправляют.

## Репозиторий и CI

`RUV64/vl-markdown` — основная и единственная площадка проекта: исходники и
публикация живут в одном публичном GitHub-репозитории.

- GitHub Actions:
  - **CI** (`.github/workflows/ci.yml`) — на push в `main` и в pull request:
    typecheck, линтер, тесты, сборка, стенды и `submission:check`.
  - **Release** (`.github/workflows/release.yml`) — по числовому тегу: собирает
    плагин, сверяет версию с `manifest.json`, генерирует тело релиза из
    `CHANGELOG.md` и создаёт GitHub Release с `main.js`, `manifest.json`,
    `styles.css`.
- Важно: GitHub читает `manifest.json` на `HEAD` ветки `main`, поэтому изменения
  должны быть отправлены в `main` до отправки заявки.

## Что читает каталог

- `manifest.json` на `HEAD` ветки по умолчанию (`main`);
- файлы `main.js`, `manifest.json`, `styles.css` из GitHub Release, тег которого
  совпадает с `version` в манифесте.

Поэтому релиз нужен даже при корректном манифесте в репозитории. Собрать
артефакты релиза локально: `pnpm run build` → `release/vl-markdown/`.

## Локальная проверка

```bash
pnpm run typecheck
pnpm test
pnpm run lint
pnpm run build
pnpm run submission:check
```

`submission:check` проверяет обязательные файлы, поля `manifest.json`,
согласованность с `versions.json` и наличие собранных артефактов текущей версии.
Дополнительно можно прогнать официальный
[eslint-plugin](https://github.com/obsidianmd/eslint-plugin) Obsidian — он проверяет
код по тем же правилам, что и автопроверка каталога.

## Полезные ссылки

- [Submit your plugin](https://docs.obsidian.md/Plugins/Releasing/Submit+your+plugin)
- [Submission requirements for plugins](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins)
- [Developer policies](https://docs.obsidian.md/Developer+policies)
- [Release your plugin with GitHub Actions](https://docs.obsidian.md/Plugins/Releasing/Release+your+plugin+with+GitHub+Actions)

После публикации новые версии выходят через GitHub Releases: каталог проверяет
каждую версию автоматически, повторно подавать заявку не нужно.
