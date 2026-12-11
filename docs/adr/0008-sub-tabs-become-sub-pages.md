# 0008. Sub-tabs become sub-pages

- Status: accepted
- Date: 2026-12-11
- Extends: [0003](0003-page-order-from-filename-prefix.md) (page order), [0007](0007-site-design-hex-atlas.md) (sidebar)

## Context

The Claude Doc now has sub-tabs: "OpenHEXA: data and analysis" and "SNT Explorer: planning" each hold
six numbered step tabs. The sync and the site know only flat tabs. The sync sorts all tabs by their
`order` string, which would put the twelve steps after FAQ and mix the two sections. Sub-tabs of
different parents reuse the same order keys (`b01` to `b06`).

## Decision

- **Files.** One level of sub-tabs is supported. A top-level tab is `NN-<slug>.md` as before; a
  sub-tab is `NN.MM-<slug>.md`, where `NN` is its parent's number and `MM` its position under that
  parent, from `01`. Example: `02-openhexa-data-and-analysis.md`, `02.01-create-and-configure-a-demo-workspace.md`.
  Deeper nesting stops the sync with an error.
- **Order.** The sync numbers top-level tabs by their `order`, then each parent's sub-tabs by theirs.
  The generator sorts by the numbers of the prefix (`02` < `02.01` < `02.10` < `03`).
- **URLs stay flat**: the prefix is dropped as before, so `03.01-create-a-demo-account.md` →
  `create-a-demo-account.html`. Two tabs that would give the same URL stop the sync (existing check).
- **Languages.** Pages pair across languages by the full prefix (`02.01`), as in ADR 0007.
- **Sidebar.** A page with sub-pages and its sub-pages belong to "The SNT steps". Sub-pages are listed,
  always open, under their parent, with their step number as badge. A sub-page shows a link to its
  parent above its title.
- **Old URLs are not redirected.** The step pages published before this change
  (`data-orchestration-and-analysis.html`, `importing-and-reviewing-data.html`, …) return 404 after the
  first sync with the new structure. The site is weeks old and has few inbound links (decided 2026-12-11).

## Consequences

- `build-docs.mjs` gains parent/child links between pages and a nested sidebar; `sync.mjs` reads a
  `parent` field in its manifest.
- A sub-page without its parent page (`05.01-…` with no `05-…`) stops the build.
- The site's step numbering repeats per section (1 to 6 twice); the sidebar nesting and the parent
  link tell them apart.
