const fs = require("fs");
const path = require("path");

const releaseDir = path.join(__dirname, "release", "vl-markdown");
const filesToCopy = ["manifest.json", "styles.css", "versions.json"];

fs.mkdirSync(releaseDir, { recursive: true });

// main.js (собранный esbuild) уже лежит в корне — копируем его тоже.
if (fs.existsSync(path.join(__dirname, "main.js"))) {
  fs.copyFileSync(path.join(__dirname, "main.js"), path.join(releaseDir, "main.js"));
  console.log("[ok] main.js");
}

for (const file of filesToCopy) {
  const src = path.join(__dirname, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(releaseDir, file));
    console.log(`[ok] ${file}`);
  } else {
    console.warn(`[skip] ${file} не найден`);
  }
}

console.log(`\nПлагин собран: ${releaseDir}`);
