/**
 * Ядро локализации (без Obsidian): словари, `t()`, выбор локали.
 *
 * Схема — как в `rutypograph-ob`/`vl-tools`: строки в `locales/{ru,en}.json`
 * (плоские ключи через точку), JSON импортируется и компилируется в бандл.
 * `index.ts` добавляет определение языка Obsidian (`getLanguage`).
 *
 * Русские строки каталога конструкций живут в `src/constants/catalog.json`;
 * в `locales/ru.json` их дублировать не нужно — `localizedKey()` в вызывающем
 * коде падает на исходную строку, если ключ не найден (см. `vl-tools.ts`).
 */
import ruBundled from "../../locales/ru.json";
import enBundled from "../../locales/en.json";

/** Поддерживаемые локали. */
export type Locale = "ru" | "en";

/** Настройка «Язык интерфейса»: `auto` — по языку Obsidian/системы. */
export type LanguageSetting = "auto" | Locale;

/** Тип ключа локализации — выводится из `ru.json`. */
export type MessageKey = keyof typeof enBundled;

/** Плоский словарь: ключ (с точками) → строка (с плейсхолдерами `{name}`). */
type Dictionary = Record<string, string>;

/** Только собственные ключи: не путать `t('toString')` с методом Object.prototype. */
function hasOwn(object: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(object, key) === true;
}

/** Бандл-версии локалей — всегда в `main.js` (импортированы из JSON). */
const bundled: Record<Locale, Dictionary> = { ru: ruBundled, en: enBundled };

/** Рабочие словари (независимая копия бандл-версий). */
const messages: Record<Locale, Dictionary> = { ...bundled };

/** Текущая локаль. До `setLocale()` — `en` (safe default). */
let currentLocale: Locale = "en";

/** Устанавливает текущую локаль (с защитой от повреждённых данных). */
export function setLocale(locale: Locale): void {
  currentLocale = hasOwn(messages, locale) ? locale : "en";
}

/** Текущая локаль (для отладки/тестов). */
export function getLocale(): Locale {
  return currentLocale;
}

/** Есть ли ключ именно в текущей локали (без фолбэка на `en`). */
export function hasMessage(key: string): boolean {
  const dict = messages[currentLocale] ?? messages.en;
  return hasOwn(dict, key);
}

/** Нативное название языка — для выпадающего списка в настройках. */
export function nativeName(locale: Locale): string {
  return { ru: "Русский", en: "English" }[locale];
}

/**
 * Возвращает строку для ключа на текущем языке.
 *
 * Приоритет: текущая локаль → `en` → сам ключ. Интерполяция `{name}`.
 */
export function t(key: string, params?: Record<string, string | number>): string {
  const dict = messages[currentLocale] ?? messages.en;
  const template = hasOwn(dict, key) ? dict[key] : hasOwn(messages.en, key) ? messages.en[key] : key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_: string, k: string) => {
    const value = params[k];
    return value !== undefined ? String(value) : `{${k}}`;
  });
}

/**
 * Локализованная строка с русским исходником как фолбэком.
 *
 * Удобно для данных, чьи русские названия лежат в константах (каталог
 * конструкций): `localizedKey('insert.bold', 'Полужирный')` вернёт перевод,
 * если ключ есть в **текущей** локали, иначе — исходную русскую строку.
 * (Именно текущей, а не `en`-фолбэка `t()`: русские названия берём из данных,
 * чтобы не дублировать их в `locales/ru.json`.)
 */
export function localizedKey(key: string, fallback: string): string {
  return hasMessage(key) ? t(key) : fallback;
}
