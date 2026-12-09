# Overnight coverage run log

## 2026-12-08 (ET) run 1: blocked, no pins added

Blocker: en.wikipedia.org and www.wikidata.org are refused by the session network (proxy 403, DNS failure in WebFetch). The brief allows coordinates from Wikidata or Wikipedia only, so no pin can be sourced or re-verified. Request to allow both hosts was declined by the user. No data files changed.

## Gap analysis (counts from the three files at 09de700)

Counts are entries in `traditions.ts` plus `milestones.ts` by `country`. `public-records.ts` is US-heavy and is counted separately.

Zero entries: Italy (IT), Germany (DE, one public record in Berlin only), Netherlands (NL), Finland (FI).

One entry total: MX, CU, JM, TT, PA, CO, VE, GY, BR, AR, CL, IE, FR, CH, AT, BE, NO, SE, PL, LT, RU, BA, XK, AL, MK, BG, CY, AZ, MA, DZ, TN, LY, MR, SD, SY, JO, PS, IR, KW, BH, QA (list truncated at 45 lowest).

US states with only a public record and no custom or history entry: AZ, CA, CO, FL, HI, MD, MN, NE, NJ, PA, TN, WA.

## Dropped items

None attempted. Nothing was fetched, so nothing was dropped.

## Next run needs

Allow en.wikipedia.org and www.wikidata.org (plus the source-page hosts for each pin). Then: IT, NL, FI, DE first, then US states above.
