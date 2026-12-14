# Plan: sub-tabs become sub-pages

Status: **in progress** (started 2026-12-11). The previous plan ("Hex atlas" redesign, SNT25-735, merged
as PR #10) is in git history. Still open from it: the user checks the live site and closes SNT25-735.

This file is the hand-off point between agent sessions. Read it fully before doing anything,
then pick up the first unchecked step.

**Goal:** the site shows the Claude Doc's sub-tabs as sub-pages, in the doc's order, so the doc as it
stands (two sections of six numbered steps) can be synced.

**Architecture:** sub-tab files get an `NN.MM-` prefix; the sync numbers tabs per parent; the
generator sorts by the prefix numbers, links each sub-page to its parent and nests the sidebar.
URLs stay flat. No new npm dependency.

**Spec:** `docs/adr/0008-sub-tabs-become-sub-pages.md` (read it first). Also ADR 0003 (page order)
and 0007 (sidebar, languages).

## Working rules for agents

- One step = one PR unless the user groups steps. Finish a step, hand over the git commands
  (`git add` list, commit message, PR title and description), **stop**. Do not edit files for the next
  step until the user confirms the current one is committed. Do not invent branch names.
- **Never change `docs/src/<lang>/` and never run a real sync on the repo.** Steps 2 and 3 are
  tested on a scratch copy with made-up pages (no doc content, no images):
  `S=<session scratchpad>/repo; mkdir -p $S && tar -cf - --exclude=docs/build docs .claude package.json | tar -C $S -xf - && ln -s "$PWD/node_modules" $S/node_modules`.
  (`cp` is refused: the `docs/build/**` deny rule also matches reading from it, so a copy of the build
  is made with `tar -C docs/build -cf - . | tar -C <dest> -xf -`. Use absolute scratch paths in commands:
  a relative `docs/build/…` is checked against the repo.)
  Write test files there with the Write tool. `rm -rf` is denied; the build clears `docs/build/` itself.
- `sync.mjs` reads the OpenHEXA workspace API even in a run without images (API key from
  `~/.openhexa.ini`, see the skill). Running the scratch copy's `sync.mjs` asks for permission: say
  that it is the scratch copy with made-up tabs. `OpenHEXA API: Resolver requires an authenticated user`
  means the key is no longer valid: the user refreshes it (`openhexa workspaces add snt-toolbox-docs`).
- Never stage anything under `ignore/`; never edit `docs/build/`.
- Before claiming a step is done, run `npm run docs:build` (in WSL: `source ~/.nvm/nvm.sh` first) and
  check its output.

## Global constraints

- No new npm dependency; Node >= 20; static output that works on GitHub Pages; works without JavaScript.
- One level of sub-tabs only. Prefix shapes: `NN-` and `NN.MM-`, two digits each (`String(i).padStart(2, "0")`).
- Sub-page numbers `MM` start at `01`; top-level numbers `NN` start at `00` (Home).
- URLs stay flat: `03.01-create-a-demo-account.md` → `create-a-demo-account.html`.
- Translations pair on the full prefix (`02.01`).
- Old URLs are not redirected (ADR 0008).

## Review focus (checked in the step that owns them)

1. Numeric order: `02.10-…` sorts after `02.09-…` and before `03-…` (numbers, not text). Step 2.
2. Same step number in two sections (`02.01` "1. …" and `03.01` "1. …"): distinct URLs, the right
   link marked current, the right parent link. Step 2.
3. Two sub-tabs with the same name under different parents (both "Share results"): the sync stops
   with `Two tabs give the same page name` before writing anything. Step 3.
4. French pairing: `fr/02.01-…` pairs with `en/02.01-…`; an English sub-page with no French
   counterpart links to the French Home. Step 2.
5. Narrow screen and no JavaScript: the nested list shows in the drawer; a 60-character sub-page
   title wraps in the rail and the H1. Step 2.

## Steps

### Step 1 — ADR 0008, this plan

- [x] `docs/adr/0008-sub-tabs-become-sub-pages.md`, ADR index, this `PLAN.md`, `BACKLOG.md`
      (sub-tabs removed from "`/sync-docs` cases not seen yet").
- [x] User: commit.

### Step 2 — Generator: `NN.MM-` prefixes, parents, nested sidebar

**Files:** `docs/scripts/build-docs.mjs`, `docs/templates/styles.css`, `docs/README.md` (sections
"Page order and URLs", "Sidebar (TOC)", "Adding new pages"), `CONTRIBUTING.md` (line "One tab = one
page": a sub-tab is a sub-page under its tab).

**Produces** (in `build-docs.mjs`):
- `ORDER_PREFIX = /^(\d+)(?:\.(\d+))?-/`, used by `stripOrderPrefix` and `pageKey` (key `02.01`).
- `orderOf(fileName: string): number[] | null`: `[2]` for `02-x.md`, `[2, 1]` for `02.01-x.md`, `null`
  without prefix. A name that starts with digits and dots but does not match (`02.01.01-x.md`,
  `02.-x.md`) throws `Bad order prefix in "<sourceRel>": use NN- or NN.MM-`.
- Page objects gain `order`, `parent` (page or `null`) and `children` (pages, in order).
- `linkParents(pages)`: for each `[NN, MM]` page, the parent is the page in the same folder and
  language with order `[NN]`; none → throws `Sub-page "<sourceRel>" has no parent page "NN-…"`.
- Sort: compare `order` arrays number by number, the shorter first when one is a prefix of the other
  (`[2]` < `[2, 1]` < `[2, 10]` < `[3]`); pages without prefix after all others; ties by `sourceRel`.
  Replaces today's `localeCompare` sort.
- `navGroups`: a page is in "The SNT steps" range when `stepNumber(p)`, `p.parent` or `p.children.length`.
- `renderSidebar`: top-level pages as today; a page with children gets, inside its `<li>` after its
  `<a>`, `<ul class="nav__sub">` with one `<li>` per child (badge = `stepNumber(child)` or `•`, link
  text without the number). `aria-current="page"` only on the current page's own link.
- `renderPageHeader`: for a page with a parent, `<p class="page-parent"><a href="…">Parent title</a></p>`
  before the H1, inside `<header class="page-head">` (title escaped, href from `toHref`).
- CSS: `.nav__sub` indented under its parent's text (badges of sub-pages line up with the parent's
  text, not its badge); `.page-parent` small, muted, above the title. Both themes, rail and drawer.

- [x] Before editing: `npm run docs:build`, then copy `docs/build` to `<scratchpad>/before` (with `tar`, see above).
- [x] Implement.
- [x] Repo check: `npm run docs:build` still prints `languages: en; pages: 9`, and
      `diff -r <scratchpad>/before docs/build` reports only `styles.css` (no repo page has a parent,
      so their HTML must not change).
- [x] Scratch check. In `$S/docs/src/en/` (delete the copied pages first with `rm $S/docs/src/en/*.md`)
      write: `00-home.md` (`# Home`), `01-what-the-toolbox-does.md`, `02-openhexa-data-and-analysis.md`
      (`# OpenHEXA: data and analysis`), `02.01-create-a-workspace.md` (`# 1. Create a workspace`),
      `02.02-run-pipelines.md` (`# 2. Run pipelines`), `02.10-tenth-step.md` (`# 10. Tenth step`),
      `03-snt-explorer-planning.md` (`# SNT Explorer: planning`), `03.01-create-a-demo-account.md`
      (`# 1. Create a demo account`), `04-faq.md` (`# FAQ`); in `$S/docs/src/fr/`: `00-accueil.md`,
      `02-openhexa-donnees-et-analyse.md`, `02.01-creer-un-espace.md` (the French `02-` parent was missing
      from the first version of this list: without it the build rightly stops with "no parent page").
      Build in `$S` (`node docs/scripts/build-docs.mjs`). Expected:
      `pages: 12`; flat files `en/create-a-workspace.html`, `en/tenth-step.html`; in
      `en/home.html` the rail lists, in this order: Home, What the toolbox does, OpenHEXA: data and
      analysis [Create a workspace, Run pipelines, Tenth step], SNT Explorer: planning [Create a demo
      account], FAQ, with the bracketed ones inside `ul.nav__sub`; `en/create-a-demo-account.html`
      has `aria-current` on that link only and a `page-parent` link to `snt-explorer-planning.html`;
      `en/create-a-workspace.html` links to `../fr/creer-un-espace.html`; `en/run-pipelines.html`
      (no French `02.02`) links to `../fr/accueil.html`.
- [x] Scratch error checks, one at a time, each build must fail with the message above: add
      `05.01-orphan.md`; add `02.01.01-deep.md` (also tried: `02.-dot.md`).
- [x] Browser check on the scratch build (`npm run docs:serve` from `$S`): light and dark, 1280px and the narrow drawer (no JavaScript too); rename `02.01`'s title to
      60 characters: it wraps in the rail and the H1. Agent describes, user runs the interactive parts.
- [x] User: commit.

### Step 3 — Sync: number tabs per parent

**Files:** `.claude/skills/sync-docs/sync.mjs` (header comment and numbering),
`.claude/skills/sync-docs/SKILL.md` (step 1: keep `subtabOf` as `parent`, no longer "flag it";
manifest example gains `"parent"`; step 6: N = number of tabs, sub-tabs included).

**Consumes:** the `NN.MM-` file shape from step 2.

**Produces:** manifest tab field `parent?: string` (the tab id from `tabs[id].subtabOf`). File names:
top-level tabs sorted by `order` (string compare, as today) get `NN-<slug>.md` from `00`; each one's
sub-tabs sorted by `order` get `NN.MM-<slug>.md` from `01`. Errors, thrown before anything is
uploaded or written:
- `Tab "<name>": parent <id> is not in the manifest`;
- `Tab "<name>" is under a sub-tab; only one level of sub-tabs is supported`;
- `Tabs "<a>" and "<b>" have the same order under the same parent; move one in the doc`
  (for two top-level tabs: `… at the top level; …`).

These checks run before the script's first OpenHEXA call, so they need no API key.

- [x] Implement.
- [x] Scratch check: in a fresh scratch copy `$S2` (made like `$S`, so it holds the repo's 9 pages), write a manifest of made-up tabs that
      mirrors the doc: Home `a0`, What the toolbox does `a1`, OpenHEXA: data and analysis `a2` with
      "1. Create a workspace" `b01` and "2. Run pipelines" `b02`, SNT Explorer: planning `a3` with
      "1. Create a demo account" `b01` and "2. Load data" `b02`, FAQ `a8`. Each `.b64` is a short
      Markdown body (`base64 -w0`), `bytes` its length, no images; give "2. Load data" one ref
      `{"label": "OpenHEXA: data and analysis", "tab": <its id>}` with that label in its text.
      Run `node $S2/.claude/skills/sync-docs/sync.mjs <manifest>` (not `--dry-run`: it must write, into
      `$S2` only). Expected: written (9) `00-home.md`, `01-what-the-toolbox-does.md`,
      `02-openhexa-data-and-analysis.md`, `02.01-create-a-workspace.md`, `02.02-run-pipelines.md`,
      `03-snt-explorer-planning.md`, `03.01-create-a-demo-account.md`, `03.02-load-data.md`,
      `04-faq.md`; deleted (7) `02-data-orchestration-and-analysis.md` to `08-faq.md`; images (0);
      `03.02-load-data.md` contains
      `[OpenHEXA: data and analysis](./openhexa-data-and-analysis.html)`. Then build in `$S2`:
      `pages: 9`, the link resolves to an existing file.
- [x] Scratch error checks, each must stop before writing (no file in `$S/docs/src/en/` changes):
      a sub-tab whose `parent` is another sub-tab; a `parent` id not in the manifest; two sub-tabs of
      one parent with the same `order`; sub-tabs named "Share results" under both parents. Error
      checks in `$S2` too: each must leave `$S2/docs/src/en/` as the previous run wrote it.
- [x] User: commit. Steps 1 to 3 are one PR (branch `sub-pages`, opened at step 1). It changes no
      content, so it can be merged before step 5.

### Step 4 — Placeholders and captions (ADR 0009)

Added 2026-12-14, before the first sync: the new tabs hold `[Image placeholder: …]` blocks, which
would reach the site, and italic captions under pictures. Two pictures in "4. Check and clean routine
data" have no alt text, which stopped the sync (`[image]` not recognised). Branch
`placeholders-and-captions`. Boxes ("Good to know") are deferred to `BACKLOG.md`.

- [x] `sync.mjs`: a paragraph or quote block starting with a `[… placeholder …]` tag is left out and
      listed under "Notes"; `[image]` without alt text is accepted and flagged.
- [x] `build-docs.mjs` + `styles.css`: a picture followed by a one-paragraph, all-italic quote renders
      as `<figure>` + `<figcaption>`.
- [x] ADR 0009, ADR index, `CONTRIBUTING.md` (writing conventions), `SKILL.md` (report the placeholders
      left out), `BACKLOG.md` (boxes).
- [x] Scratch tests: captions (picture + italic quote → figure; plain, partly italic, two-paragraph and
      stand-alone italic quotes stay quotes; picture without alt). Sync on made-up tabs: four placeholder
      blocks left out (in a quote, a plain paragraph, a two-paragraph quote, the last block); a bracketed
      "placeholder" mid-quote kept; `[image]` without alt flagged in the dry run. Real build: 9 pages,
      no page changes (none has a caption yet).
- [ ] User: commit, PR, merge.

### Step 5 — Doc clean-up and first sync with sub-tabs (user)

Content work, in the Claude Doc, by the user. Found on 2026-12-11 (scan of all tabs):
- Repoint the two mention chips to "OpenHEXA (original, to remove)" (Home step list; SNT Explorer ›
  2. Load and review data) at "OpenHEXA: data and analysis". The Home list also misses the new
  OpenHEXA tab and "1. Create a demo account".
- Fix four "point N" references copied from the old single page: OpenHEXA tab ("Point 7"), sub-tab 2
  ("point 6"), sub-tab 3 ("point 2"), sub-tab 6 ("point 7").
- Optionally copy the 5-step first run and the cleaning intro from the old tab; move or resolve its
  open comment threads (DHIS2/HMIS/NMDR naming, data dictionary link); then delete the old tab.
- Sub-tab 2: "Is the data complete?" ends with "For example:" and nothing after it.

- [x] User: clean up the doc (2026-12-14; the old tab, its text and comment threads are kept in the
      private Claude Doc "Archive: OpenHEXA (original, to remove)").
- Before syncing: step 4 merged. Expected in the dry run: the placeholders listed as left out, and
  "no alt text" flags for the two pictures in "4. Check and clean routine data" unless alt text is added.
- [ ] User: run `/sync-docs`, read the dry-run summary, approve. Agent: build, report, hand over git.
- [ ] User: PR, CI build, merge; check the live site (both sections, one step page of each, FAQ).
