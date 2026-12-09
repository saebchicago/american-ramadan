# Overnight coverage run log

## Run 1 (before 04:20 ET): blocked, no pins added

Blocker: en.wikipedia.org and www.wikidata.org are refused by the session network (proxy 403, DNS failure in WebFetch). The brief allows coordinates from Wikidata or Wikipedia only, so no pin can be sourced or re-verified. Request to allow both hosts was declined by the user. No data files changed.

## Gap analysis (counts from the three files at 09de700)

Counts are entries in `traditions.ts` plus `milestones.ts` by `country`. `public-records.ts` is US-heavy and is counted separately.

Zero entries: Italy (IT), Germany (DE, one public record in Berlin only), Netherlands (NL), Finland (FI).

One entry total: MX, CU, JM, TT, PA, CO, VE, GY, BR, AR, CL, IE, FR, CH, AT, BE, NO, SE, PL, LT, RU, BA, XK, AL, MK, BG, CY, AZ, MA, DZ, TN, LY, MR, SD, SY, JO, PS, IR, KW, BH, QA (list truncated at 45 lowest).

US states with only a public record and no custom or history entry: AZ, CA, CO, FL, HI, MD, MN, NE, NJ, PA, TN, WA.


## Run 2 (04:40 to 08:15 ET)

The user approved a personal `american-ramadan` environment with Wikipedia, Wikidata and the source-page hosts each batch needed.

### Batch A shipped: PR #30, DE, NL, FI, IT (8 pins)

The verification pass re-fetched every source and string-matched all 55 quoted claims; coordinates were re-pulled from Wikidata P625. The first pass failed 6 pins on Wikidata/Wikipedia rate limits (HTTP 429, one connection reset), not on any claim. A second full pass confirmed all 8. Typecheck, build and the Atlas smoke test (188 entries, no errors) passed.

### Dropped or not used, with reasons

| Item | Reason |
|---|---|
| Rome Great Mosque iftar with the mayor (Arab News) | Source returned 403 when opened; not quoted, so not added |
| Palermo archbishop interfaith iftar (Arab News) | Source returned 403 |
| Milan piazza iftars, March 2025 (notizie.it, religionnews.com) | Sources returned 403 |
| Legnano iftar in piazza, 2026 (LegnanoNews) | Page opened but article body not readable (title only); claims could not be quoted |
| Amsterdam Museum AZC iftar | Page has no date or place detail beyond one line |
| UAE embassy interfaith iftar, Rome 2019 | Opened and confirmed, but an embassy reception; held back in favor of local pins |
| Frankfurt pin naming Eskandari-Grünberg "mayor" | Wording changed: she holds the diversity portfolio; not the head of the city |
| Berlin Leopoldplatz fast-breaking, March 12 2026 | Press release is an announcement; no source confirms it took place. Mentioned only as announced support |
| House of One iftar at Rathaus Tiergarten, 2025, as its own history pin | Would share coordinates with the sign pin; folded into that pin's depth |

### Not shipped (stopped at the 7 AM ET limit)

Batch B (MN, NJ, CA, PA: 4 pins) was drafted with sources opened, but not run through verification, so it is not in any PR. The drafts are below for the next run; nothing here is verified.

- MN: Minneapolis council allows the adhan five times a day, during Ramadan 2023 (AP via PBS)
- NJ: Paterson mayor's annual City Hall iftar (News 12 NJ). Paterson's first Hilal lighting, 2023 (CBS New York), held back because it overlaps the City Hall pin
- CA: SoCal Suhoor Fest, Anaheim Little Arabia, 2025 (LAist)
- PA: Philadelphia's annual city-sponsored Interfaith Iftar (phila.gov, 2025)

Batch C candidates (search results only, no page opened): AZ Tempe "A" Mountain Ramadan crescent (ASU State Press); MD Government House iftar, 2022 (goci.maryland.gov); TN Nashville grocer's 25-year free iftar (WPLN); WA Lynnwood Jewish-Muslim iftar (HeraldNet); NE Lincoln Eid (Nebraska Public Media); CO Colorado Springs Ramadan feast (CPR). HI and FL: no usable source found yet.
