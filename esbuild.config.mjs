import esbuild from "esbuild";
import process from "process";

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
  outfile: "main.js",
});

if (prod) {
  await ctx.rebuild();
  process.exit(0);
} else {
  await ctx.watch();
}
