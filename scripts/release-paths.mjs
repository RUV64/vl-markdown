/**
 * Раскладка релиза `vl-markdown` (единый источник путей).
 *
 * Версионированная структура (как в ruTypographOB):
 *   release/vl-markdown-v.<version>/vl-markdown/{main.js,manifest.json,styles.css,LICENSE}
 *   release/vl-markdown-v.<version>.zip  (внутри каталог vl-markdown)
 *
 * Имя каталога версии берётся из `manifest.json`, поэтому скрипты сборки,
 * деплоя и стендов не хардкодят версию.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Корень репозитория плагина (на уровень выше `scripts/`). */
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Пути релиза текущей версии. */
export function releaseLayout(root = ROOT) {
  const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
  const { id, version } = manifest;
  const releaseRoot = join(root, "release");
  const versionDir = join(releaseRoot, `${id}-v.${version}`);
  const pluginDir = join(versionDir, id);
  const zipPath = join(releaseRoot, `${id}-v.${version}.zip`);
  return { id, version, releaseRoot, versionDir, pluginDir, zipPath };
}
