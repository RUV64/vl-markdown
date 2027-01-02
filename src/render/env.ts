import { TFile } from "obsidian";
import type { App } from "obsidian";
import type MarkdownVL from "../main";
import { parseDefines } from "./subst";

const ENV_CACHE_LIMIT = 64;
const envCache = new Map<string, Record<string, unknown>>();

/** Сброс кэша `env` (при изменении заметок/настроек). */
export function invalidateEnvCache(): void {
  envCache.clear();
}

/** Контекст подстановок/условий: frontmatter заметки + `defines` из настроек. */
export function buildEnv(app: App, sourcePath: string, plugin: MarkdownVL): Record<string, unknown> {
  const definesKey = plugin.settings.defines ?? "";
  const cacheKey = `${sourcePath}\u0000${definesKey}`;
  const cached = envCache.get(cacheKey);
  if (cached) return { ...cached };

  const env: Record<string, unknown> = {};
  // `app.vault` может отсутствовать в тестовых/стендовых окружениях — тогда
  // ограничиваемся `defines` из настроек.
  const vault = app?.vault;
  const file = sourcePath && vault ? vault.getAbstractFileByPath(sourcePath) : null;
  const fm = file instanceof TFile ? app.metadataCache.getFileCache(file)?.frontmatter : undefined;
  if (fm) {
    for (const [k, v] of Object.entries(fm)) env[k] = v;
    if (fm.defines && typeof fm.defines === "object") Object.assign(env, fm.defines);
  }
  Object.assign(env, parseDefines(plugin.settings.defines));
  if (envCache.size >= ENV_CACHE_LIMIT) envCache.clear();
  envCache.set(cacheKey, env);
  return { ...env };
}
