# Contributing to the SNT Toolbox documentation

The site https://docs.snt-toolbox.org is generated from this repository.

## Where the content lives

The content is written in a Claude Doc, **"SNT Toolbox documentation"**:
https://claude.ai/artifact/DqgzieyF4gabME36ftNbsw

That doc is the **single source of truth**. The Markdown files in `docs/src/` are generated from it
and must **not be edited by hand**: any manual change is overwritten at the next sync.

To change the documentation, edit the Claude Doc.

## Writing conventions in the Claude Doc

The site reads a few conventions from the doc (ADR 0009):

| You write in the doc | On the site |
|----------------------|-------------|
| A paragraph or quote block starting with `[Image placeholder: …]` (any bracketed tag with the word "placeholder") | Left out. The sync summary lists what was left out. |
| A quote block, one paragraph, all in italics, right under a picture | The picture's caption, in small text under it |
| A picture with alt text (a short description of what it shows) | Alt text for screen readers. Missing alt text is flagged by the sync. |

## Publishing changes

1. **Edit the Claude Doc.** One tab = one page on the site; a sub-tab is a sub-page, listed under its tab
   (one level of sub-tabs only). Tab order = page order; the first tab is the home page.
2. **Sync.** Once the doc's content is approved for publication, run `/sync-docs` from the repo root,
   in Claude Code. It reads the doc and first shows a summary of what would change (pages added,
   removed or changed, images to upload), and asks before writing anything. On your yes, it uploads new
   images to OpenHEXA (see below), rewrites `docs/src/en/`, then builds the site and lists what did not
   convert cleanly (for example charts and diagrams, which cannot be exported yet). It never commits.
   Only a person can start `/sync-docs`; Claude does not run it on its own.
3. **Review locally.** Check the changed files (`git diff`) and preview the site (see below).
4. **Open a pull request into `main`.** GitHub Actions builds the site to check it, but does not deploy it.
5. **Merge.** Every push to `main` builds the site and deploys it to GitHub Pages.
   A deploy can also be started by hand from the Actions tab (*Run workflow*).

`main` is the only long-lived branch.

## Images

Images are not stored in this repository (ADR 0006). `/sync-docs` uploads them to the public folder of
the OpenHEXA workspace `snt-toolbox-docs` (app.openhexa.org), named by their content, and the pages link
to `https://api.openhexa.org/files/snt-toolbox-docs/public/images/<name>`. Uploaded images are never
overwritten or deleted, so older versions of the site keep working.

To sync, you need editor access to that workspace and its API key in the `openhexa` CLI: run
`openhexa workspaces add snt-toolbox-docs` once (the key is on the workspace's Pipelines page).

## Building locally

Requirements: Node.js 22 (or at least 20).

```bash
npm ci               # install the dependencies listed in package-lock.json
npm run docs:build   # generate the site into docs/build/
```

Then open `docs/build/index.html` in a browser.

## What is where

| Path | What it is |
|------|------------|
| `docs/src/<lang>/` | Generated Markdown pages (do not edit) |
| `.claude/skills/sync-docs/` | The `/sync-docs` skill and its script |
| `docs/templates/` | Site template, Home banner, CSS, script and interface text (`i18n/<lang>.json`) |
| `docs/scripts/build-docs.mjs` | The site generator |
| `.github/workflows/` | Build and deploy pipeline |
| `PLAN.md` | Current work plan |

Changes to the templates, the generator or the workflow go through a normal pull request.
