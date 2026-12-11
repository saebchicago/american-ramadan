# Accessibility audit (axe-core)

axe-core (devDependency, `axe-core/axe.min.js` injected with Playwright) against the built preview. Counts are serious plus critical violations. "Before" is the base commit (origin/main before Display mode), default mode only; high contrast did not exist yet. Card page used a mocked `/api/cards/:slug` response, since there is no API in preview.

| Route | Before (default) | After: default | After: high contrast | After: Larger + high contrast + spacing + links + reduce motion, 390px |
|---|---|---|---|---|
| /ramadan | 0 | 0 | 0 | 0 |
| /ramadan + Display dialog open | n/a | 0 | 0 | 0 |
| /ramadan/find | 0 | 0 | 0 | 0 |
| /ramadan/map | 0 | 0 | 0 | 0 |
| /ramadan/learn | 0 | 0 | 0 | 0 |
| /ramadan/c/:slug (mocked) | 0 | 0 | 0 | 0 |
| /ramadan/host (sign in) | 0 | 0 | 0 | 0 |
| 404 | 0 | 0 | 0 | 0 |
| /ramadan/methods | 0 | 0 | 0 | 0 |
| /ramadan/field-guide | 0 | 0 | 0 | 0 |

Also checked:
- AAA contrast (`color-contrast-enhanced`, 7:1): high contrast reports 0 on home, find, map, learn, sign in, 404, methods. Default mode has 12 to 38 nodes between 6.2:1 and 6.8:1 per page (muted text and madder links), which is AA but not AAA.
- Horizontal overflow at 390px in default, Larger, spacing, and all-on: fixed on /ramadan/methods (long source URLs now wrap, which overflowed before in default) and /ramadan/create (grid cells now shrink). No overflow on the routes above after the fixes.

## Remaining
- Card page `heading-order`: fixed. Card sections are h2 under the h1 title (h3 in the create preview, where the title is h2). axe shows 0 violations on the card page and /ramadan/create.
- Default mode AAA contrast (above): not required by AA. High contrast mode meets 7:1.
- Map tiles, popups, and pins are not fully covered by axe (canvas-like SVG and remote tiles blocked in the test sandbox). Pins get a heavier outline in high contrast and system colors in forced-colors mode; verify on a real Windows High Contrast device.
