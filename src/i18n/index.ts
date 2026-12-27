/**
 * Локализация: ядро (`./core`) + определение языка Obsidian/системы.
 *
 * Все строки — из `locales/{ru,en}.json` (см. `./core`). Здесь —
 * `detectLocale` (через `getLanguage()` и `navigator.language`) и `resolveLocale`.
 */
import { getLanguage } from "obsidian";

import { type LanguageSetting, type Locale } from "./core";

export * from "./core";

/** Код языка Obsidian → наша локаль. */
const STORED_LOCALE_MAP: Record<string, Locale> = { ru: "ru", en: "en" };

/** Локаль по коду языка (`ru`, `en`, `ru-RU`…) или `null`. */
function localeFromLanguageTag(tag: string): Locale | null {
  const normalized = tag.toLowerCase().replace(/_/g, "-");
  if (hasOwn(STORED_LOCALE_MAP, normalized)) return STORED_LOCALE_MAP[normalized];
  const prefix = normalized.split("-")[0] ?? "";
  return hasOwn(STORED_LOCALE_MAP, prefix) ? STORED_LOCALE_MAP[prefix] : null;
}

/**
 * Определяет язык системы.
 *
 * Приоритет: `getLanguage()` (язык интерфейса Obsidian) → `navigator.language`
 * → `'en'`. Может вызываться вне приложения (тесты) — тогда `'en'`.
 */
export function detectLocale(): Locale {
  try {
    const stored = getLanguage();
    if (stored) {
      const locale = localeFromLanguageTag(stored);
      if (locale) return locale;
    }
  } catch {
    /* вне приложения — идём к navigator */
  }

  try {
    const nav = (typeof navigator === "undefined" ? "" : navigator.language) || "en";
    const locale = localeFromLanguageTag(nav);
    if (locale) return locale;
  } catch {
    /* ignore */
  }

  return "en";
}

/** Преобразует настройку в конкретную локаль (`auto` → `detectLocale()`). */
export function resolveLocale(setting: LanguageSetting): Locale {
  return setting === "auto" ? detectLocale() : setting;
}

/** Только собственные ключи (без `Object.prototype`). */
function hasOwn(object: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(object, key) === true;
}
