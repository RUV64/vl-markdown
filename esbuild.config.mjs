import esbuild from "esbuild";
import process from "process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import { releaseLayout, ROOT } from "./scripts/release-paths.mjs";
import { zipDirectory } from "./scripts/zip.mjs";

const prod = process.argv[2] === "production";

const banner = `/*
VL Markdown (vl-markdown) — Obsidian plugin, built from source.
*/`;

/** Node/Electron builtins stay external (Obsidian provides them). */
const external = [
  "obsidian",
  "electron",
  "@codemirror/state",
  "@codemirror/view",
  "@codemirror/language",
  "@codemirror/commands",
  "@codemirror/search",
  "fs",
  "path",
  "crypto",
  "os",
  "util",
  "stream",
  "events",
  "child_process",
  "http",
  "https",
  "url",
  "zlib",
];

// Версионированная раскладка релиза:
//   release/vl-markdown-v.<version>/vl-markdown/{main.js,manifest.json,styles.css,LICENSE}
//   release/vl-markdown-v.<version>.zip  (внутри каталог vl-markdown)
const { id, pluginDir, zipPath } = releaseLayout(ROOT);

/** Статические файлы, которые кладём рядом с бандлом. */
const STATIC_FILES = ["manifest.json", "LICENSE", "styles.css"];

const ctx = await esbuild.context({
  banner: { js: banner },
  entryPoints: ["src/main.ts"],
  bundle: true,
  external,
  format: "cjs",
  target: "es2018",
  // charset utf8: без него esbuild экранирует кириллицу в подписях
  // конструкций и строках директив в \uXXXX (бандл больше и нечитаем).
  charset: "utf8",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  outfile: join(pluginDir, "main.js"),
  plugins: [
    {
      name: "release-assets",
      setup(build) {
        // Чистим каталог плагина ДО сборки, чтобы в релиз не попадали файлы
        // прошлых сборок. Именно onStart: onEnd удалил бы свежий main.js.
        build.onStart(() => {
          rmSync(pluginDir, { recursive: true, force: true });
          mkdirSync(pluginDir, { recursive: true });
        });

        build.onEnd((result) => {
          if (result.errors.length > 0) return;

          for (const name of STATIC_FILES) {
            const src = join(ROOT, name);
            if (existsSync(src)) cpSync(src, join(pluginDir, name));
          }
          console.log(`[release-assets] → ${pluginDir}`);

          if (prod) {
            zipDirectory(pluginDir, zipPath, { prefix: id });
            console.log(`[release-assets] zip → ${zipPath}`);
          }
        });
      },
    },
  ],
});

if (prod) {
  await ctx.rebuild();
  process.exit(0);
} else {
  await ctx.watch();
}
