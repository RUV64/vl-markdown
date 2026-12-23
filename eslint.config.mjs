// ESLint для плагина: официальный линтер Obsidian (eslint-plugin-obsidianmd).
// Запуск из корня проекта: `pnpm exec eslint .`
import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

export default defineConfig([
  // Сборочные артефакты и Node-скрипты — не исходники плагина.
  globalIgnores([
    "node_modules",
    "release",
    ".tmp",
    "main.js",
    "build.js",
    "esbuild.config.mjs",
    // Node-инструменты разработчика: стенд чтения, проверка ссылок vault, заглушки API.
    "scripts",
    // Тестовый vault (в т.ч. установленные сторонние плагины) — не исходники плагина.
    "docs/.obsidian",
  ]),
  ...obsidianmd.configs.recommended,
  {
    // node:test: `test(...)` вызывается без await (CJS-бандл esbuild); касты в ассертах — норма.
    files: ["tests/**"],
    rules: {
      "@typescript-eslint/no-floating-promises": "off",
      "@typescript-eslint/no-unnecessary-type-assertion": "off",
      "@microsoft/sdl/no-inner-html": "off",
    },
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["eslint.config.*"],
        },
      },
    },
  },
]);
