/** Доступ к vault: текст заметки и .bib (с кэшем; сбрасывается на modify). */

import { App, TFile } from "obsidian";
import { invalidateEnvCache } from "./render/env";
import { clearModelCache } from "./render/ir";

import { parseBib, type BibEntry } from "./render/citations";
import { buildNoteIndex, type NoteIndex } from "./render/note-index";
import { parseSnippets } from "./render/myst";

const noteCache = new Map<string, string>();
const bibCache = new Map<string, Map<string, BibEntry>>();
const indexCache = new Map<string, NoteIndex>();
let snippetCache: Map<string, string> | null = null;

export async function readNote(app: App, path: string): Promise<string> {
  const cached = noteCache.get(path);
  if (cached !== undefined) return cached;
  const file = app.vault.getAbstractFileByPath(path);
  const text = file instanceof TFile ? await app.vault.cachedRead(file) : "";
  noteCache.set(path, text);
  return text;
}

/**
 * Метки и ключи цитат заметки — по кэшу на путь (`note-index.ts`).
 * Раньше эти сканы шли по всей заметке **на каждую секцию** (см. P2 плана).
 */
export async function readNoteIndex(app: App, path: string): Promise<NoteIndex> {
  const cached = indexCache.get(path);
  if (cached) return cached;
  const text = await readNote(app, path).catch(() => "");
  const index = buildNoteIndex(text);
  indexCache.set(path, index);
  return index;
}

export async function readBib(
  app: App,
  path: string,
  sourcePath = ""
): Promise<Map<string, BibEntry>> {
  if (!path) return new Map();
  const key = `${path}\u0000${sourcePath}`;
  const cached = bibCache.get(key);
  if (cached) return cached;
  const file =
    app.metadataCache.getFirstLinkpathDest(path, sourcePath) ??
    app.vault.getAbstractFileByPath(path);
  const entries = file instanceof TFile ? parseBib(await app.vault.cachedRead(file)) : new Map<string, BibEntry>();
  bibCache.set(key, entries);
  return entries;
}

/** Читает вложенный файл по имени/пути (`{include}`, `![[file]]` в data-URI). */
export async function readEmbed(app: App, name: string, sourcePath = ""): Promise<string | null> {
  if (!name) return null;
  const dest =
    app.metadataCache.getFirstLinkpathDest(name, sourcePath) ??
    app.vault.getFiles().find((f) => f.name === name);
  if (!(dest instanceof TFile)) return null;
  return app.vault.cachedRead(dest).catch(() => null);
}

/** Тела сниппетов `<!-- vaultline:snippet name -->…` по всему vault (с кэшем). */
export async function loadSnippets(app: App): Promise<Map<string, string>> {
  if (snippetCache) return snippetCache;
  const map = new Map<string, string>();
  for (const file of app.vault.getMarkdownFiles()) {
    const text = await app.vault.cachedRead(file).catch(() => "");
    if (!text.includes("vaultline:snippet")) continue;
    for (const [name, body] of parseSnippets(text)) if (!map.has(name)) map.set(name, body);
  }
  snippetCache = map;
  return map;
}

export function invalidateCaches(path?: string): void {
  invalidateEnvCache();
  clearModelCache();
  if (!path) {
    noteCache.clear();
    bibCache.clear();
    indexCache.clear();
    snippetCache = null;
    return;
  }
  noteCache.delete(path);
  indexCache.delete(path);
  bibCache.clear();
  snippetCache = null;
}
