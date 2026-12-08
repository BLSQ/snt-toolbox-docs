# 0004. English only for now; French later

- Status: open (who owns the French translation is not decided)
- Date: 2026-11-10

## Context

The Claude Doc is written in English. A French version of the site is required, but it is not yet
decided who translates it, or where the translation lives (in the Claude Doc, in a separate French
doc, or elsewhere).

## Decision

- The site is published in English only for now (`docs/src/en/`).
- The generator detects languages from the folders that contain pages, and shows the language
  switcher only when there is more than one.
- `/sync-docs` takes an optional language and doc link, so a French doc can later be synced into
  `docs/src/fr/` the same way.

## Update 2026-12-08: one Claude Doc per language

Decided: each language has its own Claude Doc, with the same tabs in the same order as the English
one (the French doc starts as a copy and is translated tab by tab). Tab titles and page URLs may be
translated: pages are paired across languages by their order prefix, not by their name (ADR 0007).
Interface text is translated in `docs/templates/i18n/<lang>.json`.

## Open question

Who owns the French translation? When this is settled, record it here (or in a new ADR) and set the
status to accepted.

## Consequences

- No French pages until the question is answered; the empty `docs/src/fr/` folder stays in place.
- The work is tracked in `BACKLOG.md`.
