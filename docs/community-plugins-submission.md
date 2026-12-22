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

- [x] Публичный GitHub-репозиторий с исходниками (`RUV64/vl-markdown`, зеркало GitLab).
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

## Зеркало на GitHub

Каталог Obsidian читает исходники с публичного GitHub-репозитория
`RUV64/vl-markdown`, поэтому GitLab остаётся основной площадкой разработки,
а GitHub — витриной с полным исходником.

- Первичная выгрузка: `git remote add github git@github.com:RUV64/vl-markdown.git`
  и `git push --force github main:main`.
- Автоматически зеркалит job `mirror_github` в `.gitlab-ci.yml` (stage `mirror`):
  он пушит ветку `main` и теги из GitLab в GitHub.
- Job требует **masked** CI-переменной `GITHUB_MIRROR_TOKEN` — fine-grained PAT
  с доступом к репозиторию `RUV64/vl-markdown` и правами:
  - **Contents: Read and write** — push коммитов и тегов (refs);
  - **Workflows: Read and write** — потому что зеркало пушит и
    `.github/workflows/**`; без этого права GitHub отклоняет push
    («refusing to allow a Personal Access Token to create or update workflow …
    without workflow scope»);
  - **Metadata: Read-only** — обязательное, включается автоматически.
  Без переменной job пропускается, пайплайн не падает.
- Альтернатива — классический PAT со scope **`repo`** (или `public_repo` для
  публичного репозитория) **и `workflow`**.
- Если у `RUV64` включён SAML SSO — токен нужно авторизовать для организации
  (Configure SSO у токена).
- Ветка `main` в GitHub должна допускать прямой push этим токеном: при защите
  ветки с обязательным PR зеркало получит отказ. Проще не включать защиту
  `main` либо разрешить обход для владельца токена.
- У fine-grained PAT есть срок действия — ставьте его и обновляйте переменную
  до истечения.
- Важно: GitHub читает `manifest.json` на `HEAD` ветки `main`, поэтому зеркало
  должно быть обновлено до отправки заявки.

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
