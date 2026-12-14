# Architecture decision records

Short records of the decisions that shape this repository, and why they were made.

To add one: copy `0000-template.md` to the next number (`NNNN-short-title.md`), fill it in, and
add it to the list below. Do not rewrite an accepted ADR when a decision changes: write a new one
and mark the old one "superseded by NNNN".

| # | Decision | Status |
|---|----------|--------|
| [0001](0001-claude-doc-is-source-of-truth.md) | The Claude Doc is the source of truth; synced by a `/sync-docs` skill | accepted |
| [0002](0002-main-is-the-only-branch.md) | `main` is the only long-lived and publishing branch | accepted |
| [0003](0003-page-order-from-filename-prefix.md) | Page order comes from a numeric filename prefix | accepted |
| [0004](0004-english-first.md) | English only for now; French later | open |
| [0005](0005-minimal-ui-until-redesign.md) | Minimal UI changes until a redesign with the Bluesquare design system | superseded by 0007 |
| [0006](0006-images-in-openhexa-public-folder.md) | Images are hosted in an OpenHEXA public folder, not in git | accepted |
| [0007](0007-site-design-hex-atlas.md) | Site design: "Hex atlas" look, own CSS on the homemade generator | accepted |
| [0008](0008-sub-tabs-become-sub-pages.md) | Sub-tabs become sub-pages (`NN.MM-` prefix, flat URLs, nested sidebar) | accepted |
| [0009](0009-writing-conventions-in-the-claude-doc.md) | Writing conventions in the Claude Doc: placeholders are left out, italic quotes under pictures are captions | accepted |
| [0010](0010-light-default-floating-controls.md) | Light mode by default; wider rail, bigger logo, floating theme toggle | accepted |
