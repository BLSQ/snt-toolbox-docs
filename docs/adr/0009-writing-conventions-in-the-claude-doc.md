# 0009. Writing conventions in the Claude Doc: placeholders and captions

- Status: accepted
- Date: 2026-12-14
- Extends: [0001](0001-claude-doc-is-source-of-truth.md) (the Claude Doc is the source of truth)

## Context

Claude Docs has no caption or "note to editors" formatting. Authors already mark these by hand:

- Pictures still to come are written as placeholders, often in a quote block:
  `[Image placeholder: screenshot] A population template opened in a spreadsheet…`. The sync copied
  them to the site as ordinary quotes.
- A caption is written as a quote block in italics right under the picture. On the site it looked like
  any other quote, detached from the picture.

Pictures without alt text were exported as `[image]` instead of `[image: <alt>]`; the sync did not
recognise that form and stopped.

## Decision

The doc's authors follow two conventions; the sync and the generator read them:

- **Placeholder.** A paragraph or quote block that starts with a bracketed tag containing the word
  "placeholder" (`[Image placeholder: diagram] …`, `[Diagram placeholder] …`) is left out of the site.
  `sync.mjs` drops the whole block and lists it under "Notes", so the dry-run summary shows what was
  left out. A bracketed word elsewhere in a block does not count.
- **Caption.** A quote block holding one paragraph, all in italics, directly under a paragraph that holds
  only a picture, is that picture's caption. The `.md` page keeps plain Markdown (image, then
  `> *caption*`); `build-docs.mjs` renders the pair as `<figure>` with `<figcaption>` (small, muted
  text under the picture, no quote bar). Anything else stays an ordinary quote.
- **Alt text.** A picture without alt text no longer stops the sync: it is published with empty alt text
  and listed under "Did not convert cleanly", so the author can add a description in the doc.

Considered and not chosen for captions: a tag such as `[caption: …]`. It shows as raw brackets to readers
of the doc, is easy to mistype, and authors already write captions as italic quotes.

## Consequences

- Placeholders can stay in the doc while it is reviewed; they never reach the public site.
- An italic quote under a picture that is not meant as a caption becomes one. Unlikely; if it happens,
  write the quote without italics or put a paragraph between them.
- A caption has one paragraph. A two-paragraph italic quote under a picture stays a quote.
- Boxes ("Good to know", "Important") are a separate convention, planned in `BACKLOG.md`.
