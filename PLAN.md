# Plan: site redesign, "Hex atlas" (Jira SNT25-735)

Status: **in progress** (started 2026-12-08). The previous plan (images out of the repo, ADR 0006, done
2026-12-08 except its optional step 5, now in `BACKLOG.md`) is in git history.

This file is the hand-off point between agent sessions. Read it fully before doing anything,
then pick up the first unchecked step.

**Goal:** give the site the chosen "Hex atlas" look, a light/dark toggle, a proper browser-tab title,
and the groundwork for more languages, without touching page content.

**Architecture:** the homemade generator stays (ADR 0007). It gains interface strings per language
(`docs/templates/i18n/<lang>.json`), pairs pages across languages by order prefix, and fills a new
template, stylesheet and small script. No new npm dependency.

**Spec:** `docs/adr/0007-site-design-hex-atlas.md` (read it first; it holds every colour, string rule
and behaviour). Reference prototype: linked in the ADR.

## Working rules for agents

- One step = one PR (unless the user groups steps). Finish a step, hand over the git commands
  (`git add` list, commit message, PR title and description), **stop**. Do not edit files for the next
  step until the user confirms the current one is committed. The user's branch for this work is
  `SNT25-735_improve-ui`.
- **Never change `docs/src/<lang>/`.** Test anything that needs extra pages (French, long titles) on
  a scratch copy of the repo in the session scratchpad, never in the repo.
- Never stage anything under `ignore/`; never edit `docs/build/`.
- Before claiming a step is done, run `npm run docs:build` and check its output (commands below).

## Global constraints (from ADR 0007)

- No new npm dependency; Node >= 20; output stays static files that work from GitHub Pages.
- Fonts: Rajdhani 500/600/700 (headings, numerals, brand subtitle), Mulish 400/600/700/800 (text),
  one Google Fonts `<link>`; Roboto goes.
- Colours exactly as listed in ADR 0007; the rail is dark in both themes.
- `localStorage` key `snt-theme`, values `light` | `dark`; no stored value = follow the system.
- Interface text only from `i18n/<lang>.json`, falling back to `en.json` per key. Values are trusted
  HTML written by us (the licence line has links): they are inserted unescaped. Page titles from the
  Markdown stay escaped as today.
- The site must work without JavaScript: navigation (drawer included) and the system theme. Only the
  toggle and the banner's hexagons need the script.
- Works at 360px wide with no sideways scroll; touch targets at least 44px; visible keyboard focus.

## Review focus (checked in the step that owns them)

1. Theme flash: a stored `dark` choice must apply before first paint (inline `<head>` script). Step 3.
2. No JavaScript: drawer opens and closes (CSS checkbox, as today), theme follows the system. Step 3.
3. Real content: the 17 OpenHEXA-hosted screenshots, the tables of "What the toolbox does" and the
   `###` headings render well in both themes and at 360px. Step 3.
4. Long titles: a long tab name wraps in the rail and the H1 without overflow (test on a scratch copy
   with a 60-character tab title). Step 3.
5. Language pairing: a French doc with a missing tab falls back to the French Home; an extra French
   tab has no English link and falls back to the English Home. Step 2.

## Steps

### Step 1 — ADR 0007, ADR 0004 update, this plan

- [x] `docs/adr/0007-site-design-hex-atlas.md` (supersedes 0005), ADR index, 0005 status,
      0004 update (one Claude Doc per language, same tabs, same order), `BACKLOG.md` (UI redesign item
      removed; images CI guard and two Home content fixes added), this `PLAN.md`.
- [x] User: commit. Done 2026-12-08 (4a1c332).

### Step 2 — Generator: interface strings, tab title, pairing by order prefix

Old look kept; only the generator and a few template placeholders change.

**Files:** `docs/scripts/build-docs.mjs`, `docs/templates/page.html`, new `docs/templates/i18n/en.json`,
`docs/README.md` (sections "Language switcher", "Page title", new "Interface text"),
`.claude/skills/sync-docs/SKILL.md` (one line: another language's doc must keep the English tab order).

**Produces** (in `build-docs.mjs`, used by step 3):
- `loadStrings(lang: string): Promise<Record<string, string>>`: `en.json` merged with `<lang>.json`
  if it exists (missing file is fine; invalid JSON fails the build).
- `fillStrings(html: string, strings): string`: replaces every `{{t:key}}`; an unknown key throws
  `Missing interface string "<key>"`, so a typo fails the build instead of shipping `{{t:…}}`.
- `pageKey(sourceRel: string): string`: folder plus order prefix (`01-what-the-toolbox-does.md` →
  `01`); a file without prefix keys on its full relative path. Replaces `sourceRel` as the key of
  `pagesByLangAndSourceRel` (rename it `pagesByLangAndKey`).
- `{{pageTitle}}` in `<title>`: `strings.siteName` on the home page, else
  `` `${title} · ${strings.siteName}` `` (escaped).

- [x] `i18n/en.json` with at least `siteName` = `SNT Toolbox Documentation`, `brandSubtitle` =
      `Documentation`, `language` = `Language`; use them in `page.html` (`{{t:brandSubtitle}}` in place
      of the two hard-coded "Documentation", `{{pageTitle}}` in `<title>`).
- [x] Implement the four items above. Also: two pages of one language with the same order prefix
      stop the build (they could not be paired).
- [x] Check in the repo: `npm run docs:build` prints `languages: en; pages: 9`;
      `grep -o '<title>[^<]*' docs/build/en/home.html` → `<title>SNT Toolbox Documentation`;
      same on `what-the-toolbox-does.html` → `<title>What the toolbox does · SNT Toolbox Documentation`;
      `grep -c '{{' docs/build/en/*.html` → 0 for every file.
- [x] Check on a scratch copy: add `docs/src/fr/00-accueil.md` (`# Accueil`), `01-que-fait-la-boite-a-outils.md`
      and `09-page-en-plus.md`, then build:
      `en/what-the-toolbox-does.html` links to `../fr/que-fait-la-boite-a-outils.html`;
      `en/faq.html` (no `08` in French) links to the French home `../fr/accueil.html`;
      `fr/page-en-plus.html` links to `../en/home.html`; `fr/accueil.html` has
      `<title>SNT Toolbox Documentation` (no `fr.json`: English fallback).
      Put `{{t:nope}}` in the scratch `page.html`: the build fails with `Missing interface string "nope"`.
      Done 2026-12-08, all as expected; also checked: a `fr.json` key overrides English, invalid
      JSON and a duplicate prefix stop the build with a clear error.
- [x] User: commit. Done 2026-12-08 (23eed37). No PR yet: steps 1 to 3 go in one PR.

**Hand-off note for step 3 (2026-12-08).** Steps 1 and 2 were done in one session; step 3 starts in a
fresh one. Read ADR 0007 first, then the prototype (`read_artifact` on the link in the ADR) for the
markup and CSS to port: it is plain HTML/CSS/JS in one `index.html`, Home only, with the logos as
sibling files. Port its look, not its code structure: the prototype builds the nav in JavaScript and
opens the menu with `<details>`; the site builds the nav in the generator and keeps the CSS checkbox
drawer (see "Build notes" below). Test pages for long titles and French go in a scratch copy in the
session scratchpad (`cp -r docs package.json <scratch>/` and symlink `node_modules`; Write the test
pages there with the Write tool). `rm -rf` is denied by the settings: the build script clears
`docs/build/` itself.

### Step 3 — The new look: template, CSS, script, Home banner, footer

**Files:** rewrite `docs/templates/page.html` and `docs/templates/styles.css`; new
`docs/templates/site.js` and `docs/templates/hero.html`; `docs/templates/i18n/en.json` (all strings
below); `docs/scripts/build-docs.mjs`; `docs/README.md` (sidebar, templates, output, notes);
`CLAUDE.md` and `CONTRIBUTING.md` folder maps (`docs/templates/`: template, CSS, script, strings).

**Consumes:** `loadStrings`, `fillStrings`, `pageKey`, `{{pageTitle}}` from step 2.

**Produces** (in `build-docs.mjs`):
- `navGroups(pages): Array<{ key: "start" | "steps" | "help", pages }>`: a page is a step when its
  title matches `/^(\d+)[.)]\s+/`; pages before the first step are `start`, from the first to the
  last step `steps`, after it `help`; no steps at all → one `start` group. Empty groups are dropped.
  Group headings from strings `navStart`, `navSteps`, `navHelp`.
- `navBadge(page, groupKey, isHome): string`: step number, else `•` for home, `i` in `start`, `?` in
  `help`, `•` otherwise. Link text drops the step number (`1. Data…` → `Data…`); the H1 keeps it.
- `{{hero}}`: `hero.html` filled with strings on the home page (its "Start" button links to the
  second page in order); on other pages a page header with the H1, and the badge for steps.
- `renderLanguageSwitch`: links, not a `<select>` (works without JS): one `<a>` per language with
  `hreflang`, `lang`, upper-case code, `aria-current="true"` on the current one; still only when
  two or more languages have pages.
- `site.js` copied to `docs/build/site.js`, linked with `defer` through `{{jsHref}}`.

Strings to add to `en.json` (exact copy; the prototype has them in place):
`heroTitle` "SNT Toolbox documentation"; `heroLead` "Run and update subnational tailoring analyses for
malaria: from routine data in OpenHEXA to costed scenarios in SNT Explorer."; `heroStart` "Start: what
the toolbox does"; `heroDemo` "Open the demo"; `navStart` "Start here"; `navSteps` "The SNT steps";
`navHelp` "Help"; `openMenu` "Open navigation"; `closeMenu` "Close navigation"; `themeToDark` "Switch to
dark mode"; `themeToLight` "Switch to light mode"; `kitTitle` "The SNT Toolbox"; `kitIntro` "Two
components: SNT Stratification and SNT Explorer. Use one or both. Each works on its own; together, SNT
Explorer uses the results of the stratification pipelines. Project website: <a
href="https://www.snt-toolbox.org">snt-toolbox.org</a>."; `stratTitle` "SNT Stratification";
`stratDesc` "Data pipelines in OpenHEXA: from routine and global data to SNT indicators";
`explorerTitle` "SNT Explorer"; `explorerDesc` "Web application for stratification, budgets and
scenarios"; `ohDocs` "OpenHEXA documentation"; `ohApp` "OpenHEXA"; `demo` "SNT Explorer demo";
`sourceCode` "Source code"; `licence` "Text and images © 2026 Bluesquare, licensed under <a
href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Site code under the MIT licence. The
SNT Toolbox logo and other trademarks are not covered by these licences.". URLs stay in the template.

Build notes (decisions the prototype does not show):
- Theme CSS: light values on `:root`; dark values on `:root[data-theme=dark]` and inside
  `@media (prefers-color-scheme: dark)` for `:root:not([data-theme=light])`.
- Inline `<head>` script, before the stylesheet: read `snt-theme` in a `try`, set `data-theme` if
  present. `site.js`: toggle (effective theme = `data-theme`, else the media query), its
  `aria-label` from `themeToDark`/`themeToLight` (pass both via `data-` attributes on the button),
  the stacked-table labels (`data-l`) and the banner hexagons (prototype's `drawHex`, redrawn on
  resize and theme change; nothing to do on pages without `.hexmap`).
- Mobile: keep today's checkbox drawer (`#nav-toggle`, overlay, close button); top bar `#2A1758`
  with the white logo. Theme and language controls sit at the top right of the content.
- Prose must style everything the content uses or may use: `h2`, `h3`, lists, tables (wrapped in an
  `overflow-x:auto` box by the generator, stacked under 700px), images (max-width 100%, rounded, thin
  border, no forced `min-width`), `hr`, `blockquote`, inline `code` and `pre`.

- [x] Implement, building often with `npm run docs:serve` (http://localhost:8000/).
- [x] Check build output: `pages: 9`; `grep -c 'class="hexmap"' docs/build/en/*.html` → 1 for
      `home.html`, 0 elsewhere; `docs/build/site.js` exists; `grep -c '{{' docs/build/en/*.html` → 0;
      `grep -c 'Roboto' docs/build/en/home.html` → 0. Done 2026-12-08, all as expected.
- [ ] Check in a browser (agent: describe the checks; user: run them): light and dark at 1280px and
      360px on Home, "What the toolbox does" (tables) and "Building a scenario" (screenshots);
      toggle survives a reload with no flash; with JavaScript disabled the drawer works and the theme
      follows the system; Tab key shows focus on rail links, toggle and footer links.
      Agent, 2026-12-08: headless Chrome screenshots of the static views look right (light and dark,
      1280px and 360px through a 360px iframe, open drawer, stacked tables). OpenHEXA's file API
      answered 502 that day, so page images were checked with a local image on a scratch copy.
      Interactive checks (toggle, reload, no JavaScript, Tab focus) are left to the user.
      User, 2026-12-08: without JavaScript the light/dark toggle disappears, as designed; follow-up in
      `BACKLOG.md`. Phone size not checked: the site is not meant for phone users.
- [x] Check on a scratch copy: a tab renamed to a 60-character title wraps in the rail and the H1;
      the French test pages from step 2 show the EN/FR switch with working links. Done 2026-12-08:
      a 62-character title wraps in both; EN/FR links pair as in step 2 (missing tab → French Home,
      extra French tab → English Home).
- [x] User: commit. Done 2026-12-08; steps 1 to 3 merged as PR #10 (squashed into 95d6b18 on `main`).

Decisions taken in step 3 (not in the text above):
- Stacked-table labels (`data-l`) are written by the generator (a `marked` table renderer), not by
  `site.js`, so phone tables keep their labels without JavaScript (global constraint).
- Template placeholders are filled in one pass (`fillPlaceholders`); an unknown `{{name}}` stops the
  build, like an unknown `{{t:key}}`.
- One extra interface string, `navLabel` ("Documentation navigation"), for the nav's `aria-label`.
- The top bar uses the rail colour, so it is `#1A0F33` in dark mode like the rail (ADR 0007).
- The theme toggle is hidden without JavaScript (a dead button otherwise); the inline `<head>` script
  adds a `js` class that shows it.
- Footer links include their host name (`docs.openhexa.com`, `GitHub`) so each is one 44px target.
- The banner's "Open the demo" button has a solid banner-colour background: on phones it can sit on
  the hexagons.

### Step 4 — Publish and close

- [x] User: PR, review the CI build, merge. Done 2026-12-08 (PR #10).
- [ ] User: check the live site (Home, one step page, dark mode). Close SNT25-735.
