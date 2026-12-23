# Changelog

All notable changes to **VL Markdown** (`vl-markdown`) are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] — 2026-12-23

First stable release. All MyST built-in roles and directives are covered except
`{eval}`, `{iframe}`, `{mdast}` and `{myst}` (interactive).

### Added

- `{dropdown}` — real `<details>` / `<summary>` (`:open:`; also implied by
  `:class: dropdown` on an admonition).
- `{embed}` — transclude a block `^id` or a section by label (locally); project
  nodes fall back to a build-time placeholder.
- `docs/myst-example.md` — an example document with every supported construct.

### Changed

- Docs: `docs/vl-markdown-extras.md` — MyST compatibility (roles and directives).

## [0.2.19] — 2026-12-23

### Added

- **Directives:**
  - `blockquote` / `epigraph` / `pull-quote` — quote with attribution (`-- Author`
    paragraph or `:source:` / `:page:` / `:url:` options);
  - `aside` / `sidebar` / `topic` — side box with an optional title;
  - `code` / `code-block` / `code-cell` / `sourcecode` — `:caption:`, `:filename:`,
    line numbers (`:linenos:` / `:lineno-start:` / `:number-lines:`) and
    `:emphasize-lines:`;
  - `mermaid` — rendered as a `mermaid` block (drawn by Obsidian);
  - `csv-table` — CSV → table (`:delim:`, `:header:`, `:header-rows:`, `:align:`);
  - `toc` / `tableofcontents` / `table-of-contents` / `toctree` / `contents` — table
    of contents from the note headings (contexts `page` / `section`; `project` /
    `children` need the site build).

### Changed

- Docs: `docs/vl-markdown-extras.md` — directive list and MyST compatibility table.

## [0.2.18] — 2026-12-23

### Added

- **Inline roles (MyST) — all built-in roles except `{eval}`:**
  - formatting: `{sub}`/`{subscript}`, `{sup}`/`{superscript}`, `{u}`/`{underline}`,
    `{kbd}`/`{keyboard}`, `{del}`/`{delete}`/`{strike}`, `{sc}`/`{smallcaps}`,
    `{abbr}`/`{abbreviation}` (`текст (расшифровка)`), `{si}`, `{chem}`/`{chemicalFormula}`;
  - links: `{download}` (`текст <файл>`), `{button}` (`текст (url)`);
  - `{math}` — rendered with Obsidian's math renderer;
  - reference aliases `{eq}`, `{prf:ref}`, `{proof:ref}` (resolved like `{ref}`);
  - citation variants `{cite:p}`, `{cite:t}`, `{cite:author}`, … (fall back to the base citation).
- Roles work in both reading view and live preview.

### Changed

- Lint ignores the test vault's `.obsidian/` (installed third-party plugins).
- Docs: `docs/vl-markdown-extras.md` — inline-roles table and the MyST compatibility
  section updated.

## [0.2.17] — 2026-12-22

### Changed

- **DOM factory.** Every node is now built through a small `createEl` / `createDiv` /
  `createSpan` layer instead of calling `document.createElement` directly — the
  pattern the community plugin review asks for. Behaviour is unchanged (the render
  code stays Obsidian-agnostic and runs on linkedom in tests).
- **CSS.** The `{index}` list is laid out with CSS grid instead of CSS multicolumn,
  and the "missing reference" underline and the weak-markup underline in live preview
  use a dotted bottom border instead of `text-decoration`. Both were only partially
  supported by the minimum Obsidian version (`minAppVersion`).

### Added

- **`CHANGELOG.md`** and automatic release notes: the GitHub Release body is generated
  from this file (`pnpm run release:notes`).

## [0.2.16] — 2026-12-22

### Added

- First release published to the Obsidian Community directory.
- Renders VL Markdown Pure constructs in reading view and live preview: MultiMarkdown
  tables (captions, `||`/`^^`, multibody), Pandoc grid tables, fenced divs and columns,
  definition lists, `///` page breaks, attributes and anchors, images with captions,
  math, cross-references, `{index}`, citations, MyST directives, substitutions,
  build-time chips, and block transclusion.
- Settings with per-construct toggles, using declarative definitions on Obsidian 1.13+
  (`getSettingDefinitions()`) with an imperative fallback for older versions.

[Unreleased]: https://github.com/RUV64/vl-markdown/compare/1.0.0...HEAD
[1.0.0]: https://github.com/RUV64/vl-markdown/compare/0.2.19...1.0.0
[0.2.19]: https://github.com/RUV64/vl-markdown/compare/0.2.18...0.2.19
[0.2.18]: https://github.com/RUV64/vl-markdown/compare/0.2.17...0.2.18
[0.2.17]: https://github.com/RUV64/vl-markdown/compare/0.2.16...0.2.17
[0.2.16]: https://github.com/RUV64/vl-markdown/releases/tag/0.2.16
