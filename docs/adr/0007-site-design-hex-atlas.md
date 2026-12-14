# 0007. Site design: "Hex atlas" look, own CSS on the homemade generator

- Status: accepted (light/dark default, rail width and controls changed by [0010](0010-light-default-floating-controls.md))
- Date: 2026-12-08
- Supersedes: [0005](0005-minimal-ui-until-redesign.md)
- Jira: SNT25-735

## Context

ADR 0005 kept the UI minimal until a redesign with Bluesquare's product design system. No such system
exists for the SNT Toolbox (the organisation's Claude design systems are IASO and Console), and the
new official logo (SNT25-714) now gives the site its own colours and type. Three prototypes were
compared; the "Hex atlas" one was chosen, with the always-dark sidebar of another prototype.

Reference prototype (Home page only, light and dark):
https://claude.ai/artifact/VyyDwDiaxkYww5zb244bmL, version `1796716498-9a58` (private to its owner;
an agent reads it with the Claude Artifacts `read_artifact` tool). Where this ADR and the prototype
differ, this ADR wins.

## Decision

**Tooling.** Keep the homemade generator (`docs/scripts/build-docs.mjs`) and write our own HTML, CSS
and a small script. No site framework: the site has about ten pages per language, the look must not
fight a framework theme, and search, the next likely need, can be added with Pagefind without one.
Revisit if versioned docs or many languages arrive.

**Look.**

- Type: Rajdhani (the logo title) for headings, numerals and the brand subtitle; Mulish (the logo
  subtitle) for text. Both from Google Fonts, weights Rajdhani 500/600/700, Mulish 400/600/700/800.
- Colour: the logo purple `#673AB7` leads. Fixed: rail `#2A1758` (dark mode `#1A0F33`).
  Light theme: background `#ffffff`, text `#1D1530`, muted `#5E5670`, lines `#E6E0F0`,
  soft fill `#F5F1FB`, links `#673AB7`, banner `#673AB7`.
  Dark theme: background `#120C1E`, text `#ECE6F7`, muted `#ADA3C2`, lines `#30264A`,
  soft fill `#1C1430`, surface `#18112A`, links `#C3A8F7`, banner `#2E1A5C`.
- Sidebar ("rail"): always dark in both themes, white logo (`logo-white.svg`), "Documentation" under
  it. Pages in three groups: pages before the first numbered tab ("Start here"), the numbered SNT
  steps ("The SNT steps"), pages after them ("Help"). Each page has a small hexagon badge: the step
  number for steps (the number is then dropped from the link text), `•` for Home, `i` for other
  pages of the first group, `?` for the last group. Current page: white pill, purple badge.
  On narrow screens (< 900px) the rail becomes a dark top bar with a menu button that opens it.
- Home page: a purple banner with a hexagon map (cells in five purple shades, fading in from the
  right, drawn by script to the banner's size), a fixed headline, one-line intro and two buttons
  ("Start: what the toolbox does", "Open the demo"). This text is template text, not Claude Doc
  content. Other pages: the page title as H1, with its hexagon badge for steps.
- Footer: "The SNT Toolbox" shown as two components, SNT Stratification + SNT Explorer, each usable on
  its own. Per component, general links first and source code last:
  SNT Stratification: OpenHEXA documentation (docs.openhexa.com), OpenHEXA (app.openhexa.org),
  source BLSQ/snt-stratification. SNT Explorer: demo (demo.snt-toolbox.org), source BLSQ/snt-malaria.
  Then the project website (www.snt-toolbox.org) and the licence line: content CC BY 4.0, site code
  MIT, logo and trademarks covered by neither. This repository is not linked.
- Browser tab: "SNT Toolbox Documentation" on Home, "<page title> · SNT Toolbox Documentation"
  elsewhere.

**Light and dark mode.** The site follows the system setting. A toggle overrides it and the choice
is kept in `localStorage` under `snt-theme`. A small inline script in `<head>` applies a stored
choice before the page is drawn, so there is no flash. Without JavaScript the site still works and
follows the system setting.

**Languages.** Interface text (headline, nav groups, footer, labels) lives in
`docs/templates/i18n/<lang>.json`; a missing key falls back to English. Pages are paired across
languages by their order prefix (`01-…` in English pairs with `01-…` in French), so each language's
Claude Doc must have the same tabs in the same order (see ADR 0004). The language switch shows only
when two or more languages have pages.

## Consequences

- `docs/templates/` gains `site.js`, `hero.html` and `i18n/en.json`; `page.html` and `styles.css`
  are rewritten.
- `logo-black.svg` is no longer used by the site; it stays in the repo for other uses.
- The headline and intro are edited in `i18n/en.json`, not in the Claude Doc.
- Sidebar groups no longer come from folders under `docs/src/<lang>/` (none are used).
