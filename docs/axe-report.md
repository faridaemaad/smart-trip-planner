# Accessibility audit (axe-core 4.14.1)

Run against the production build (`npm run build && npm run preview`) with Playwright,
rule tags: wcag2a, wcag2aa, wcag21a, wcag21aa, best-practice.

| Theme | Screen              | Violations | Rules passed |
| ----- | ------------------- | ---------- | ------------ |
| Light | Board               | 0          | 40           |
| Light | Edit activity modal | 0          | 42           |
| Dark  | Board               | 0          | 40           |
| Dark  | Edit activity modal | 0          | 42           |

**Critical / serious issues: 0.**

## Issues found and fixed during development
1. `label-content-name-mismatch` (serious): the InlineEditor buttons used an `aria-label` that did not
   contain the visible text. Fixed by removing the `aria-label` and adding a screen-reader-only hint
   inside the button, so the visible text stays part of the accessible name.
2. `region` (moderate): the toolbar and the developer panel were outside any landmark.
   Fixed by wrapping them in a labelled `<section>` and `<aside>`.

## Not covered by the script
ConfirmDialog and ConflictModal use the same Modal component (same focus trap and ARIA roles),
but were not part of the automated run. Check them with the axe DevTools browser extension
(turn on "Server returns HTTP 409" in Developer tools to open ConflictModal) and add the screenshot here.
