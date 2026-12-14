# Documentation site

This repository includes a small **static documentation site generator** that turns Markdown files in `docs/src/` into plain HTML pages in `docs/build/`.

## Quick start

From the repo root:

```bash
npm ci
npm run docs:serve
```

`docs:serve` builds the site into `docs/build/` and serves it at http://localhost:8000/ (Ctrl+C stops it).
Use `PORT=8080 npm run docs:serve` to pick another port. To only build without serving, run `npm run docs:build`.

## Structure

### Sources

- **Languages**: each folder directly under `docs/src/` that contains at least one Markdown page is a language
  (today: `docs/src/en/`). Folders such as `docs/src/fr/` are picked up automatically once they contain pages.
- **Private (not built)**: `docs/src/private/`
- **Shared static assets**: `docs/src/assets/` (the logos: `logo-white.svg` on the site's dark sidebar
  and top bar, `logo-mark.svg` as favicon, `logo-black.svg` kept for other uses). Page images are not in the repo: `/sync-docs`
  uploads them to the OpenHEXA workspace `snt-toolbox-docs` and the pages link to them there (ADR 0006).
  So a local build shows page images only with a network connection.

Files and folders whose name starts with `_` or `.` are ignored by the build, as is `private/`.
Use `_` for drafts you want to keep in the tree without publishing them.

### Templates

The look is described in ADR 0007 ("Hex atlas").

- **HTML template**: `docs/templates/page.html` (every page: sidebar, controls, content, footer)
- **Home banner**: `docs/templates/hero.html` (replaces the page title on the home page only)
- **CSS**: `docs/templates/styles.css` (light and dark themes, phone layout)
- **Script**: `docs/templates/site.js` (theme toggle, banner hexagons; the site works without it)
- **Interface text**: `docs/templates/i18n/<lang>.json` (see below)

### Output

The build generates:

- `docs/build/styles.css` and `docs/build/site.js`
- `docs/build/assets/` (copied from `docs/src/assets/`)
- `docs/build/<lang>/**` for each language that has pages
- `docs/build/index.html` (redirects to `./en/index.html`, or to the first language that has pages)

## Conventions

### Page order and URLs

- Pages are ordered by the **order prefix** of their filename, `NN-` for a page or `NN.MM-` for a sub-page
  (ADR 0008), with numbers compared numerically: `00-home.md` < `02-…` < `02.01-…` < `02.10-…` < `03-…`.
  Titles do not affect the order. Files without a prefix come after all others.
- A sub-page `NN.MM-…` belongs to the page `NN-…` in the same folder, its parent. One level only. A sub-page
  without its parent stops the build (`Sub-page "…" has no parent page "NN-…"`), and so does a name that
  starts like a prefix but is not one, such as `02.01.01-…` or `02.-…` (`Bad order prefix`).
- The order prefix is removed from URLs, so URLs stay flat:
  `00-home.md` → `home.html`, `03.01-create-a-demo-account.md` → `create-a-demo-account.html`,
  `guides/03-install.md` → `guides/install.html`.
- Use names such as `00-home.md`, `01-what-the-toolbox-does.md`, `02-…`, `02.01-…`; the number is only for
  sorting. `/sync-docs` writes them from the doc's tab order.

### Home page

The **first page in that order** is the home page. The language's `index.html` redirects to it, and the
sidebar brand links to it. So `00-home.md` is the landing page.

The home page shows the purple banner (`hero.html`) instead of its own title. The banner's headline,
intro and buttons are interface text, not page content; its "Start" button opens the second page in order.

### Page title

The generator uses the **first H1** (`# ...`) in each Markdown file as the page title and removes that H1 from the rendered content body.

The browser tab shows the site name (`siteName` in the interface text) on the home page, and
`<page title> · <site name>` on the other pages.

### Interface text

Text that belongs to the site rather than to a page (site name, banner text, labels)
lives in `docs/templates/i18n/<lang>.json` and is written into the template wherever it says `{{t:key}}`.
`en.json` is required; another language's file overrides it key by key, so a missing key falls back to
English. A `{{t:key}}` with no value in `en.json` stops the build with `Missing interface string "key"`.
Values are inserted as HTML (they may hold links), so only put trusted text there; some go into
attributes, so do not use `"` in them.

### Sidebar (TOC)

- A page whose title starts with a number (`1. Data…` or `1) Data…`) is an **SNT step**. So is a page with
  sub-pages, and every sub-page.
- Pages fall in three groups: before the first step ("Start here"), from the first to the last step
  ("The SNT steps"), after the last step ("Help"). Empty groups are not shown; with no step at all, every page
  is in "Start here". Group names come from the interface text (`navStart`, `navSteps`, `navHelp`).
- Each link has a hexagon badge: the step number (dropped from the link text; the page's H1 keeps it),
  `•` for the home page, `i` for other pages of "Start here", `?` in "Help".
- Sub-pages are listed under their parent in a nested `ul.nav__sub`, always open, with their step number as
  badge (`•` without one). Step numbers can repeat across sections (1 to 6 twice); the nesting tells them
  apart. A sub-page also shows a link to its parent above its title (`p.page-parent`).
- Folders under `docs/src/<lang>/` do not make groups.

### Tables

Each table is wrapped in a box that scrolls sideways if needed. Under 700px wide each row is shown as a
card, with the column heading above each cell (the generator writes it in a `data-l` attribute).

### Light and dark mode

The site is light by default, whatever the system setting (ADR 0010). The toggle floats in the top-right
corner of every page (in the top bar on narrow screens) and keeps the choice in `localStorage` under
`snt-theme` (`light` or `dark`). A small script in the page `<head>` applies a stored dark choice before
the page is drawn. Without JavaScript the toggle is hidden and the site is light.

### Language switcher

- The language links (`EN`, `FR`, …) appear at the **top-right of the page** only when **two or more languages**
  have pages. With one language (today, English only), they are not shown. They are plain links, so they work
  without JavaScript.
- When switching languages, it opens the page with the **same order prefix** in the other language
  (`01-what-the-toolbox-does.md` ↔ `01-que-fait-la-boite-a-outils.md`, `02.01-…` ↔ `02.01-…`), so page names and URLs can be
  translated. Each language's Claude Doc therefore keeps the same tabs in the same order (ADR 0004).
  A file without an order prefix pairs on its full path. Two pages of one language with the same
  prefix stop the build.
- If that translation does not exist, it falls back to that language’s home page.

## Adding new pages

Pages in `docs/src/en/` are generated from the Claude Doc by `/sync-docs` (see `CONTRIBUTING.md`):
add a tab to the doc and sync. The steps below are for trying the generator locally.

1. Create a Markdown file under `docs/src/en/` (and/or another `docs/src/<lang>/`), named with its order prefix,
   e.g. `docs/src/en/03-configuring-interventions.md`. For a sub-page of it, use `NN.MM-`, e.g.
   `docs/src/en/03.01-choose-interventions.md` (the parent `03-…` must exist).
2. Give it an H1 title as the first heading.
3. Preview it:

```bash
npm run docs:serve
```

## Notes

- The output is plain HTML and CSS plus one small script (`site.js`). Under 900px wide the sidebar becomes a
  dark top bar with a menu button; the menu is a CSS-only drawer (a hidden checkbox), so it works without
  JavaScript.
- Fonts: Rajdhani (headings, numerals) and Mulish (text), from Google Fonts.
- The generator script lives in `docs/scripts/build-docs.mjs`.

## Licence

Copyright © 2026 Bluesquare.

- **Code** (the generator, templates, CSS, workflows and other tooling) is licensed under the
  **MIT License**: see [`LICENSE`](../LICENSE).
- **Documentation content** (the Markdown pages in `docs/src/`, the images they link to, and the
  site built from them) is licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**:
  see [`LICENSE-docs`](../LICENSE-docs).
- Logos and trademarks (such as the `logo-*` files in `docs/src/assets/`) are covered by neither licence.

