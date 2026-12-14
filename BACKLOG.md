# Backlog

Ideas and follow-ups that are not scheduled yet. When one is picked up, move it into `PLAN.md`
as a step (and remove it from here).

- **French version.** Publish the documentation in French (`docs/src/fr/`). Decided: a French Claude
  Doc with the same tabs in the same order, synced with `/sync-docs fr <link>` (ADR 0004). Still open:
  who owns the translation. Also needed: `docs/templates/i18n/fr.json` (interface text, ADR 0007).
- **Guard against images coming back.** CI check that fails the build when a PR adds an image under
  `docs/src/` (or over a size limit). Allow `docs/src/assets/` (the site logos live there). From the
  images plan (ADR 0006), step 5, left optional.
- **Search.** Client-side search across pages.
- **"Last synced" date per page.** Show when each page was last synced from the Claude Doc.
- **Content fixes in the Claude Doc** (for the doc's authors, then re-sync). Found in the first sync:
  11 images have a file name as alt text ("Screenshot 2026-11-09 at …png"); "see Setting up the budget"
  in tabs "What the toolbox does", 4 and 6 is plain text, not a tab link, so it is not a link on the site.
  Found 2026-12-08: Home links the old pipelines repo `BLSQ/snt_development`; the official public repo
  is now `BLSQ/snt-stratification`. Home names the first component "OpenHEXA" while the site footer
  calls it "SNT Stratification" (data pipelines in OpenHEXA): align the wording.
- **Diagrams on the site.** The export drops widgets, so Home's "Main workflow" diagram is missing.
  Options: an image of it in the doc, or teaching `/sync-docs` to render widgets.
- **Restrict merges to `main` to Bluesquare.** A push to `main` deploys the site. Add a ruleset on
  `main`: PR required, at least 1 approval, build check passing, no force-push or deletion, admin-only
  bypass. Who can merge comes from repo permissions: a Bluesquare org team (e.g. `blsq-docs-maintainers`,
  3+ people so leave is covered) gets write; outside contributors get read/triage. Optional on top:
  CODEOWNERS pointing at the team (`* @BLSQ/blsq-docs-maintainers`) with "require code owner review".
- **Content checks in CI.** Content arrives via `/sync-docs` PRs, so check the PR diff (human review
  from the item above stays the main safeguard). Options: a wordlist check (`alex`, `woke` or a small
  script; needs lists per language), Vale (custom rules, also usable for style: product names, banned
  phrases), or an LLM review of the diff (catches tone, costs money, varies between runs, so warn only).
  Suggested: start with Vale or a wordlist as a warning, make it blocking once false positives are tuned.
- **`/sync-docs` cases not seen yet.** Code blocks, task lists and pending suggestions have not appeared
  in the doc; check the output the first time they do. (Sub-tabs appeared in December 2026: `PLAN.md`,
  ADR 0008.)
- **Theme toggle without JavaScript.** With JavaScript off, the light/dark toggle is hidden and the site
  follows the system setting (ADR 0007, by design: the choice is stored by the script). Noted 2026-12-08
  to revisit. Options: keep as is; or a CSS-only toggle (hidden checkbox) that switches the theme for the
  current page but cannot remember it across pages.
- **Phone layout.** The site has a phone layout (ADR 0007: 360px, drawer menu) but the site is not meant
  for phone users and it was not checked on a phone (2026-12-08). Decide whether to keep supporting it
  or drop the 360px requirement from ADR 0007.
- **Boxes ("Good to know", "Important").** Proposed 2026-12-14, after ADR 0009: a quote block whose
  first words are a bold label from a fixed list becomes a box. `**Good to know:**` → info box,
  `**Important:**` or `**Be aware:**` → warning box, `**Tip:**` → tip box; the label is kept as the box
  title, any other quote stays a quote. The sync writes GitHub's alert syntax (`> [!NOTE]`,
  `> [!WARNING]`, `> [!TIP]`) so the `.md` files show as boxes on GitHub too; the generator renders
  them. Labels per language (French doc). Needs a new ADR (or an update of 0009 by a new one).
- **Link checker in CI.** Fail the PR build on broken internal (and possibly external) links.
