# 0010. Light mode by default; wider rail, bigger logo, floating theme toggle

- Status: accepted
- Date: 2026-12-14
- Amends: [0007](0007-site-design-hex-atlas.md) (site design "Hex atlas")

## Context

After the "Hex atlas" redesign went live, a review of the site found:

- Readers with a dark system setting got the dark theme. The site's look and the screenshots in the
  pages were made for the light theme first.
- The text column is narrow (760px), so wide screens leave a lot of blank space on the right, while
  sidebar entries, sub-pages above all, wrapped over two or three lines in a 290px rail.
- The logo in the rail was small, and "Documentation" under it added little.
- The language and theme controls sat in a 72px band above each page, empty apart from one button.

## Decision

- **Light by default.** The site no longer follows the system setting. It is light unless the reader
  chose dark with the toggle (stored in `localStorage` under `snt-theme`, as before). Without
  JavaScript the site is light.
- **Rail 340px wide** (was 290px), so sidebar entries wrap less.
- **Logo 58px high** in the rail (was 40px; 40px in the narrow-screen drawer, was 32px). The
  "Documentation" line under it is dropped, with its interface string `brandSubtitle`.
- **Floating controls.** The language links and the theme toggle are fixed in the top-right corner
  of the window, with a light shadow, so they stay in the same spot when scrolling and between pages.
  The band they sat in is gone; the Home banner and the page title start 72px from the top instead.
  On narrow screens they sit on the right of the dark top bar.

## Consequences

- `styles.css` loses the `prefers-color-scheme` rules; `site.js` no longer watches the system setting.
- Page content scrolls under the floating controls; the controls have their own background and
  shadow so they stay readable.
