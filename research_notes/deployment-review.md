# Ramadan Map release review, December 12, 2026

## Decision

Hold the public submission. The Replit deployment reported success, but the public application served index-Byiz7F_M.js and the older Atlas. A successful HTML response masked an in-app missing page at both /ramadan/field-guide and /ramadan/learn. Do not use those URLs in a public demo until a new deployment passes a rendered check.

## Reviewer scores

Separate AI reviewers performed the guest and host walkthroughs. These are judgments on the observed paths, not human expert endorsements, official judging, adoption measurements or predictions. Each criterion carries five points. A five requires a complete observed journey with no material friction, three indicates a usable path with material gaps, and one means the primary task was blocked. Unobserved tasks receive no independent rating.

| Build and reviewer | Useful | Works | Clear | Creative | Total |
|---|---:|---:|---:|---:|---:|
| Live, mobile guest | 3 | 3 | 3 | 4 | 13/20 |
| Live, desktop host and judge | 4 | 2 | 3 | 4 | 13/20 |
| Local candidate, host and judge retest | 4 | 4.5 | 4 | 4.5 | 17/20 |

The candidate score was recorded after the source holds and before the final preview navigation, flyer markup, share metadata and sunset changes. It is not a score for production. A separate evidence reviewer scored live transparency 2.5/5 and the earlier draft sample 3.5/5. That review sampled the Ashura reports, Deaf Iftar, Gratosoglio, Saptagram and Pakistan and identified additional source gaps. It did not evaluate every record.

## Findings and checks

- The live home page led to a real Grand Rapids card in two taps without a login or location grant. The cost repeated Free, and nine practical fields were unknown. The guest could distinguish a public announcement from host confirmation. The candidate removes the duplicate and keeps unknowns explicit.
- The live judging path offered an archived invitation and sent city search to the map. The candidate routes to London search and a current announcement. The local archive remained readable but did not offer invite, calendar or save actions. Direct local invitation and calendar calls returned 410, and the place request returned 400. A current calendar returned 200.
- The live map showed stacked points and no popup for the St. Paul link. The local map suite exercised five links, two route prefixes and three viewport widths. The optional layer was delayed to check that closing a popup sticks.
- At 390 CSS pixels the live Methods page measured 559 pixels wide. The live flyer had invalid description list markup, and a loading state used an unsupported accessible label. The candidate sweep found no horizontal document overflow or violations in the selected axe rules on the routes below.
- Local sample publishing used a disposable PostgreSQL database. The sample had requests disabled and no host confirmation. No production forms were submitted.
- The [source audit](unchecked-sources.md) records the review of 185 prior gaps. Public coverage is 690 customs and 362 moments. All six curated paths remain available. A source is evidence of reporting, not of current availability, geographic precision or impact.

## Route sample

The automated sweep used Chromium mobile emulation at 390 by 844 with axe tags wcag2a, wcag2aa, wcag21aa and wcag22aa. Third-party browser requests and non-GET calls were blocked in this sweep. It checked rendered headings, page width and accessibility rules, not the full functionality of every page.

- Home, judges, Find, Create, Map, Atlas, Field Guide and Learn
- Current Grand Rapids card, flyer and door sign, and archived Ridgefield Park card
- Privacy, Methods, Roots, Guides, Host, Plan, History, Data Sources, Limitations and Developers

## Before submission

Repeat the two-tap guest and London judge paths on the published build. Check the address bar, rendered Field Guide, St. Paul popup, map attribution, archived actions and sample restrictions. Confirm the registration destination without booking. Use a physical phone and screen reader. Check actual tile and sunset service availability, email delivery and the printed QR destination. Automated checks do not establish accessibility conformance or successful third-party transactions.
