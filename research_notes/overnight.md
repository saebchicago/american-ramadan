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

## Run 3 (after 8:15 ET, user asked to keep going)

### Batch B shipped: PR #31, MN, NJ, CA, PA (4 pins, 27 claims verified)
Stacked on #30. All the drafts from run 2 passed verification. The Paterson Hilal lighting (2023) was held back because it would sit on the Paterson City Hall pin.

### Batch C shipped: PR #32, AZ, WA, TN, NE (4 pins, 32 claims verified)
Stacked on #31.

### Dropped or not used, runs 2 and 3

| Item | Reason |
|---|---|
| Lynnwood, WA Jewish-Muslim fast-breaking (HeraldNet, 2013) | Hosted by the Ahmadiyya Muslim Community at its center; Ahmadiyya sources are excluded |
| Colorado Springs Ramadan feast (CPR, 2025) | Page returned 403 |
| Maryland Government House iftar, 2022 (goci.maryland.gov) | Proxy refused the host on first try; not opened |
| Paterson first Hilal lighting, 2023 (CBS New York) | Opened and confirmed; held back because it overlaps the City Hall pin |

### Batch D shipped: PR #33, CO, FL, HI, MD (4 pins, 25 claims verified)
Stacked on #32. Every claim passed on the first full pass. Miami failed one earlier pass on a Wikidata connection reset, and the Maryland coordinate hit a rate limit, so it was re-fetched alone and matched.

| Item | Reason |
|---|---|
| Orlando city Interfaith Iftar, 2026 (orlando.gov) | Page returned 404 |
| Maryland Government House iftar via goci.maryland.gov | Proxy refuses the host even after it was added; News India Times used instead |

### Status
All 12 US states that had only a public record now have at least one custom or history pin, pending merge of #31 to #33. All four zero countries (DE, NL, FI, IT) are covered by #30. Next-thinnest: about 40 countries with a single entry (MX, BR, IE, AT, BE and others).

### Batch E shipped: PR #34, BR, MX, IE (3 pins, 18 claims verified)
Stacked on #33. Every claim and coordinate passed on the first verification pass. Counts are now 110 customs and 93 moments.

| Item | Reason |
|---|---|
| Russia: XIV Republican Iftar, Kazan Expo, 2026 (shaimiev.tatarstan.ru) | Connection reset on every attempt; not opened |
| Russia: Moscow "Ramadan Tent", Poklonnaya Hill (prav.tatarstan.ru) | Connection reset on every attempt; not opened |
| Russia: Kazan mosque iftar tents (realnoevremya.com) | Page returned 403 |
| Brazil: UNHCR and FAMBRAS solidarity iftar, São Paulo, 2026 (acnur.org) | Page returned 403 |
| Ireland: Croke Park Eid celebration, 2026 | Eid al-Adha, not Ramadan |

### Batch F: US city depth, Houston, Sugar Land, Chicago, Hamtramck (5 customs, 31 claims verified)
At the user's request, PRs #29 to #34 were merged into main with merge commits. This batch adds customs to major US Muslim cities that had none. The first verification pass dropped two pins on claim wording (Houstonia's "250,000" sentence and WTTW's date as written in the URL). The claims were corrected to the exact page text, and a full re-run passed all 5.

| Item | Reason |
|---|---|
| Altadena mosque nightly iftars after the Eaton Fire (NPR transcript) | Page returned 403 |
| Houston city iftar dinner (FOX 26, 2023) | Headline says 24th annual and body says 25th; conflicting, not used |
| Southern California Ramadan reconnection story (LAist, 2022) | Region-wide, not place-specific |

### Batch G: Bay Ridge, metro Atlanta, Traiskirchen (4 customs, 29 claims verified)
Stacked on #35. All claims and coordinates passed on the first verification pass. The two Bay Ridge pins share the Wikidata point for the neighborhood. The lights pin is worded for 2021 only, because the only source that opened does not establish later years.

| Item | Reason |
|---|---|
| Bay Ridge lights 2021 and 2023 (brooklynreporter.com) | Host did not resolve (DNS failure) |
| Fort Worth Al-Hedayah interfaith iftar, 2025 (keranews.org) | Proxy still refused the host after it was added |
| Dallas Ahmadiyya interfaith iftar (NBC DFW) | Ahmadiyya sources are excluded |
| Molenbeek church iftar, Innsbruck Landhaus iftar, Paris Nuit du doute | Already in the Atlas; not duplicated |

### Batch H: Bay Area Suhoor Fest, Kiruna (2 customs, 16 claims verified), added to PR #36
All claims and coordinates passed on the first verification pass. Counts are now 121 customs and 93 moments.

| Item | Reason |
|---|---|
| Sarajevo Yellow Bastion cannon, Bohoniki and Kruszyniany, Tromsø fasting hours, Church of Sweden iftar call | Already in the Atlas; not duplicated |
| Besan's International Market, San Bruno (KQED, 2025) | A grocery profile rather than a Ramadan custom; not used |
| Oakland corner-store dates (KQED, 2025) | The article is about a produce nonprofit; the Ramadan link is thin |

### Batch I: Dhaka, Kuala Lumpur, Abu Dhabi, Lahore (4 customs, 24 claims verified)
At the user's request, PRs #35 and #36 were merged into main. This batch targets countries with a single custom. The first pass dropped Kampung Baru on a date taken from the URL. The claim was corrected to the page's printed date, and a full re-run passed all 4. The Abu Dhabi line was narrowed to what the 2022 source states.

| Item | Reason |
|---|---|
| Chaand Raat (Wikipedia) | Not tied to a specific place; Dawn's Lahore account used instead |
| Sheikh Zayed Grand Mosque daily meal counts (Gulf News, Khaleej Times) | Figures conflict across years and outlets; only The National's dated 2022 figures used |
| Chawkbazar age claims (Daily Star, "several hundred" vs "100-plus" years) | Conflicting; Wikipedia's dated 1676 and 1702 facts used instead |

## Batch J: Canada (day run)

Verified 14 of 15 by fresh re-fetch plus Wikidata P625. Copy edits before insert: Prince Albert and Sudbury lines trimmed to sourced facts.

| Dropped | Reason |
|---|---|
| harper-24-sussex-iftar-2015 | CTV page re-fetch did not contain the quoted claims |

## Batch K: US additions (day run)

Verified 7 of 8.

| Dropped | Reason |
|---|---|
| nyc-schools-add-eid-holidays-2015 | Re-fetched page did not contain the quoted claim |

## Batches L and M: Australia, New Zealand, Malaysia, UK (day run)

APAC verified 14 of 14 that resolved. UK verified 3 of 4. Copy edits: Darra line tied to the report's 100-year wording; East London Mosque broadcasting line limited to 2001 to 2013; Bradford caption names the BBC as the source sentence does. UK research was limited to Wikipedia because BBC, Guardian and several UK regional domains could not be allowed in this environment.

| Dropped | Reason |
|---|---|
| satok-ramadan-bazaar-kuching | No Wikidata or Wikipedia coordinates for Satok |
| kampong-glam-sultan-mosque-ramadan-bazaar | No coordinates resolved for Kampong Glam title |
| uk-new-crescent-society-moonsighting | Saudi-announcement claim not found on re-fetch |

## Batch N: Canada round 2

Verified 13 of 13 after re-pointing two coordinates (Mic Mac Mall to Dartmouth, Canada Post to Ottawa). Fort McMurray text trimmed to claims (no donor named). Agent rejected two Montreal and Saskatoon candidates as Ahmadiyya-linked.

| Dropped | Reason |
|---|---|
| (none) | |

## Batch O: US round 3

Verified 10 of 10. Columbus and Boston text trimmed to what the claims state. Agent rejected Monroe WA and Rosedale MD items as Ahmadiyya; Brooklyn Eagle and WTTW returned 403.

| Dropped | Reason |
|---|---|
| (none) | |

## Batch P: UK, Australia, Ireland, Singapore round 3

Verified 11 of 11. Ireland caption trimmed to claims.

| Dropped | Reason |
|---|---|
| (none) | |

## Batch Q: Middle East, Africa, France, Belgium

Verified 17 of 17 after re-pointing coordinates (Barbes to Goutte d'Or, al-Nuri to its Wikipedia title). Regions normalized to the Atlas set; the Jerusalem pin has no country, matching the existing convention. Held for editorial review, not dropped for sourcing: ain-jalut-battle-26-ramadan-1260, ramadan-war-crossing-10-ramadan-1973.

| Dropped | Reason |
|---|---|
| (none) | |

## Batch R: South and Southeast Asia, Uzbekistan

Verified 16 of 16. First pass dropped hyderabadi-haleem-iftar (Wikidata 429) and dugderan-semarang (page fetch returned no text); both passed a clean re-run. Uzbekistan text fixed.

| Dropped | Reason |
|---|---|
| (none) | |

## Batch S: thin US states

Verified 25 of 27. Coordinates re-pointed for Charlotte, Abiquiu and Des Moines (Wikidata Q39709).

| Dropped | Reason |
|---|---|
| overland-park-halal-markets-ramadan-rush | Same KCUR article and custom as kansas-city-halal-markets-ramadan-rush |
| paterson-al-basha-eid-weekend-rush | Weak: a single restaurant segment, little place-specific custom |

No usable sources on allowed hosts for Oregon, Alaska, Hawaii, Oklahoma, Louisiana, Alabama, Florida, Tennessee, Kentucky, West Virginia, New Hampshire, Vermont, Rhode Island or Maine (empty pages, Cloudflare blocks, or existing pins).

## Batch U: Malaysia, Brunei, Singapore

Verified 21 of 21. Satok (dropped in batch L for coordinates) now covered via Kuching pins.

| Dropped | Reason |
|---|---|
| (none) | |

## Batch V: Australia round 4

Verified 14 of 14; one dropped on review.

| Dropped | Reason |
|---|---|
| adelaide-indonesian-kajian-ramadan | Weak: claims show only that the group is active in Ramadan |

## Batch W: Canada round 3

Verified 13 of 13. Waterdown caption trimmed to claims. St. Thomas Islamic Centre excluded by agent: denomination unconfirmed.

| Dropped | Reason |
|---|---|
| (none) | |

## Batch Y: Chicago neighborhoods
19 pins verified, 0 dropped by verification. Edits on review: Lincolnwood depth dropped an ambiguous 'her son' detail; Morton Grove line softened to match 'Soon, Spanish could also be heard.'


## Batch AA: NYC neighborhoods
22 pins verified, 0 dropped. Coordinates re-pointed: Little Pakistan to Midwood, Brooklyn; NYC Department of Education to New York City (both approximate). Review edits: Harlem line no longer says 'newly arrived West African' (source says hungry migrants); Bronx depth no longer says 'men'; Temple Emanu-El depth dropped an unrelated attack reference.


## Batch AF: Bay Area neighborhoods
16 pins verified, 0 dropped. Review edits: Waritheen founder attribution removed (subject not in quoted sentence); Tenderloin 'first Muslim American supervisor' removed; Los Gatos 'yearslong' and 'two Ramadans of delays' removed; SFUSD 'legal threat' reworded to the attorney letter; Maya Halal 'first in the Bay Area' softened to 'first of its kind in the area'.


## Batch X: metro Detroit neighborhoods
23 pins verified, 0 dropped. Coordinates re-pointed to city level (approximate): Woodward Avenue and DPSCD to Detroit; Dearborn Public Schools and Arab American National Museum to Dearborn, Michigan. Woodward depth text updated to match.


## Batch Z + AE: big-state metros and Atlanta
21 pins verified. Dropped: atlanta-al-islam-iftar-eid (Atlanta Magazine page returned no text on re-fetch; 5 claims NOTFOUND). Review edits: Austin depth punctuation; Georgia legislature caption 'House members' to 'lawmakers' (source wording); Orlando whyItMatters limited to the imam's quoted statement; Atlanta Mayor's Eid 'performances' removed.


## Batch AB + AC: Los Angeles, Houston, Dallas
24 pins verified. Dropped: houston-isd-first-eid-holiday-2023 (Houston Independent School District has no Wikidata P625; to be re-pointed and re-verified in a later batch). Coordinates re-pointed: Little India, Artesia to Artesia, California; Islam in Houston to Houston (both approximate).


## Batch AG: Malaysia round 5
17 pins verified, 0 dropped. Exact-site coordinates applied: Istana Negara (Wikidata Q6088543), TTDI, Sungai Pelek. Review edit: Jalan TAR line no longer cites '10pm' or 'raya songs' (not in quoted text).


## Batch HIST: place-anchored history (US round 1 and 2, world)
38 pins verified, 0 dropped in final run. Exact-site coordinates: White House, Federal Correctional Complex Terre Haute, Fordson High School, Islamic Center of Murfreesboro, Dar Al-Hijrah, California State Capitol, Islamic Society of Baltimore, Jabal al-Nour, Jannat al-Mu'alla, Kaaba, Great Mosque of Kufa, Mosque of Ibn Tulun, Jamkaran, Al-Hakim Mosque, Green Mosque Bursa, Topkapi Palace, Hirka-i Serif Mosque, Dhanmondi Shahi Eidgah, Great Mosque of Aleppo. City-level fallbacks stated in pin text where no site article has coordinates (Quincy ICNE, Boise mosque, Masjid At-Taqwa, sports teams, Sholakia, Karachi, Tunis).
Re-pointed: Minnesota Vikings to Minneapolis; Detroit Lions to Allen Park, Michigan; 2019 NBA playoffs to Portland, Oregon (claim 'Trail Blazers (2019)'); Park51 (no coordinates) to the White House, where the remarks were given.
HELD for the user's editorial call (sourced, not shipped): nabra-hassanen-adams-ramadan-2017 (2017 murder near ADAMS Center); guantanamo-communal-ramadan-2010 (detainee opinion piece; Cuba); Battle of Marj al-Saffar 1303; Cave of the Patriarchs massacre 1994; Siege of Hama 2011; Ramadan Revolution Baghdad 1963; Quds Day 1979. Earlier holds remain: Ain Jalut 1260; 1973 crossing.
Review edits: Carter whyItMatters softened to the article's wording; Husain Abdullah source named as Huffington Post (not AP); Biden 2024 caption rephrased neutrally.


## Batch AH: iconic and hidden, Muslim-majority countries and India
20 pins verified, 0 dropped. Regions normalized to the Atlas set; Al-Aqsa pin has no country field (Jerusalem grouping). Souq Waqif moved to its exact Wikidata coordinates (Q4117959). City or district fallbacks (Sayeda Zeinab, Matareya, Deira, Old Delhi, Lucknow, Tashkent, Tehran, Dhaka) stated in pin text where applicable.


## Precision pass 1: exact-site coordinates
Scanned all 595 pins for approximate coordinates whose text names a specific site (68 candidates). Looked up each named site on Wikipedia/Wikidata; most mosques, restaurants and shops have no article with coordinates. Moved 3 pins to the exact site and removed their "Coordinates mark ..." sentence:
- isbcc-eid-prayer-carnival-roxbury: Islamic Society of Boston Cultural Center (Wikidata Q14715618), 42.3309, -71.0934
- johor-pasir-pelangi-raya-open-house: Istana Pasir Pelangi (Q15228895), 1.4781, 103.7817
- jackson-heights-chaand-raat-henna: Jackson Heights–Roosevelt Avenue/74th Street station (Q2396800), 40.7467, -73.8911
Not moved: Liverpool (the source's pedestrian mall is not Westfield Liverpool); Dripstone Cliffs (only the surrounding reserve has coordinates).
## Neutrality hold (user direction: hold the most controversial political events)
Removed before merge, held for editorial call, not deleted from research files:
- white-house-state-dept-skip-iftar-2017, trump-white-house-iftar-resumes-2018, obama-iftar-remarks-park51-2010, biden-white-house-iftar-cancelled-2024: partisan presidential politics.
- hagia-sophia-tarawih-resumes-2022: source frames the 2020 reconversion as politically contested.
- terre-haute-cmu-ramadan-prayer-suit-2010: terrorism-unit litigation, hard to frame neutrally.
- al-aqsa-second-friday-ramadan-2026: Israeli-Palestinian access dispute.
Kept as civic or heritage, non-partisan: Bush 2001 iftar, Murfreesboro court ruling, Aleppo restoration, Washington prison meal accommodation.

## Batch AK: Commonwealth site-anchored history
Shipped 15. Held for neutrality: Downing Street Eid 2024 (Gaza boycott), Trafalgar Square prayer dispute 2026, Victorian Premier's iftar cancellation 2024. Excluded: Woking 1922 (Ahmadiyya-linked mission). Dropped: Albert Park 1884, Holland Park, Dublin 1959 (Eid not specified as Eid al-Fitr); Commons first iftar 2025 (sources conflict); Platt Fields, NSW Parliament 2017 (too thin). Finsbury Park: attack framing removed.

## Batch AM: approved held history
Shipped 3 previously held pins on owner approval: hama-ramadan-eve-siege-2011, baghdad-ramadan-revolution-14-ramadan-1963, guantanamo-communal-ramadan-2010 (rewritten with held-without-charge and bounty context from Wikipedia). Still held: Ain Jalut, 1973 crossing, Nabra Hassanen 2017, Marj al-Saffar, Cave of the Patriarchs 1994, Quds Day 1979, plus the neutrality holds.

## Batch AL: Asia site-anchored history
Shipped 17. Held for neutrality: Tak Bai 2004, Ajmer Sharif 2007 bombing, Srinagar Jamia Masjid, Jama Masjid iftar (BJP framing), southern Thailand ceasefire 2016, Pattani/Krue Se, Mecca Masjid 2007. Rejected: already-pinned bubur lambuk and Raya sites; nationwide rukyah 1972 (no site); Nazrul Eid song (no site); arabnews.pk redirects (blocked); weak Ramadan ties (Palayam, Masjid Habib, Istiqlal tunnel, Jami Ul-Alfar). Malacca pin notes the museum is a modern replica.

## Batch AN: neutral civic items (owner request)
Shipped 3 previously held: downing-street-eid-reception-boycott-2024, victoria-premiers-iftar-cancelled-2024, trafalgar-square-open-iftar-prayer-debate-2026. Each presents both sides from one source. Omitted from Victoria pin: ICV president's separate October 7 remarks (not about the iftar).
## Sacred and burial site rule fix
milestones.ts requires burial, archaeological and sacred sites to use the city point. Moved to Wikidata city coordinates, approximate=true, with a note in text: cave-of-hira-first-revelation-ramadan-610, khadija-dies-ramadan-619-jannat-al-mualla, conquest-of-mecca-kaaba-ramadan-8-ah (Mecca); mashhad-imam-reza-shrine-iftar-332-years (Mashhad); brunei-royal-mausoleum-ramadan-pilgrimage (Bandar Seri Begawan).

## Three-lens review before merge (domain expert, copy editor, compliance)
Reviewed all 370 pins added since main. 135 findings: 5 BLOCK, 73 FIX, 57 NIT.
- Held (removed, kept in research files): columbus-council-cancels-annual-iftar-2024 (partisan dispute), marawi-eid-humanitarian-pause-2017 (conflict framing), dearborn-heights-first-eid-event-cancelled-2026 (air-strike framing), ann-arbor-law-school-gaza-solidarity-iftar-2024 (one-sided activism), orlando-mosque-ramadan-2016 (mass-shooting framing).
- Applied 72 FIX edits: unsupported "first"/"largest" claims, arithmetic and date errors, US spelling, Gaza asides in custom pins, politician-promotional clauses, internal notes in public copy, one http URL.
- Not applied: the Guantanamo trim, since the owner asked for the innocence and detention-incentive context.
- spring-branch-ramadan-display-removed-2026: interfaith flag removed (not an interfaith moment).
- NITs left for owner: three Mamdani pins may read as promotional; a named 16-year-old in the Des Moines pin; date and spelling consistency (9 p.m., Mecca/Makkah).

## US metro depth round 6
14 pins added, 0 dropped in verification. Held for neutrality: MIT 2024 iftars (Gaza framing), Paterson 2026 AP piece (political framing), Clara Muhammad Square Eid (shooting coverage), Charlotte 2016 interfaith iftar (attack framing), Louisville fairgrounds Eid (Gaza-centered, no printed date). Rejected: Ahmadiyya sources (Bensalem, WUNC 2022, Rosedale, Niagara Falls, Charlotte), no Ramadan content (Durham marker, Germantown academy, Las Vegas PBS, Eat With Muslims), Eid al-Adha only (Cambridge 2011), passing mention (Milwaukee coffee), out of scope (Foodhini DC), 20 duplicates of existing pins. Blocked hosts: Star Tribune, MPR, Inquirer, nj.com, Tennessean, WBFO.

## Muslim-majority breadth round 7
31 pins added. Dropped: sokoto-sultan-moon-announcement and herat-ramazan-khwani (their Wikipedia source articles carry a possible-LLM-generated warning); kazakhstan-zharapazan-aitu-eid-rhymes (no Wikidata coordinates for the country item). Neutrality: Sudan, Yemen and Libya pins use only custom text; Arab News war-framed pieces and Al Jazeera's Algiers cost criticism excluded. Gaps: Iran 0, and no usable named-site sources for NE, ML, SN, SO, AZ, TJ, GN, BF, TM, KG; ich.unesco.org and aramcoworld.com blocked.

## Europe depth round 8
16 pins added. Dropped in re-verification (claims not found on re-fetch): traiskirchen-free-ramadan-kitchen, tirana-skanderbeg-square-eid-prayers, penzberg-first-live-eid-broadcast-2015, berlin-martha-church-hosts-muslim-prayers-2020, barcelona-santa-anna-church-ramadan-diners-2021. Dropped in review: paris-grand-mosque-inaugurated-1926 (inauguration not in Ramadan). Rejected by researcher: Swiss results were Ahmadiyya only; Copenhagen mosque opening (political coverage); North Macedonia Eid al-Adha only. Gaps: Belgium, Denmark, Switzerland, North Macedonia, Bulgaria, Poland, Lithuania (euronews, thelocal, dw, balkaninsight fetches empty).

## Pre-1900 timeline spine round 9
7 pins added. Held for owner decision with the other battle and political items: abu-muslim-open-revolt-merv-25-ramadan-747, nizam-al-mulk-killed-10-ramadan-1092, urfa-siege-during-ramadan-1480, ibn-tumart-declares-mahdi-ramadan-1121, shah-abbas-ride-to-qazvin-ramadan-1586. Dropped: hirka-i-serif (year 1701 is a placeholder for 18th century), al-nawawi (year computed, not sourced), kutubiyya golden orbs (undated legend), ibn-tulun-table-of-mercy-872 (hearsay only). Researcher held for neutrality: Sindh 711, Lod 1269 inscription, Tughril Baghdad 1054. Gaps: 17th century and the Mughal, Sokoto and Aceh eras; aramcoworld and britannica unreachable.

## English-speaking depth round 10
21 pins added, 0 dropped in verification. Review edits: US spelling for generic center, internal note removed. Rejected: Ahmadiyya hosts (Calgary Baitun Nur, Logan interfaith iftar); Gaza or political framing (Winnipeg Palestinian iftar, Lakemba Eid 2024, ABC Indonesian Eid 2025, Penang Queen Street Chief Minister visit); attacks (Ballarat, Lakemba letters, Manchester axe incident, Albuquerque, Orlando); Ramadan in Australia article flagged LLM-generated; Montreal Ahuntsic (Eid al-Adha dispute). Held: Memphis Heartsong Church 2011 (9/11 framing), Glasgow MSA (unsourced banners). Gaps: Montreal, Leicester, Glasgow, Cardiff, Perth, Brisbane, Sarawak, Johor and most thin US metros; blocked hosts btpm, wpln, kjzz, knpr, reviewjournal, nst, malaymail, borneopost.

## Owner decisions, round 11
Added on owner approval (previously held, re-verified): ain-jalut-battle-26-ramadan-1260, ramadan-war-crossing-10-ramadan-1973 (coordinates mark 10th of Ramadan City, the Egyptian city named for the date), abu-muslim-open-revolt-merv-25-ramadan-747, nizam-al-mulk-killed-10-ramadan-1092, ibn-tumart-declares-mahdi-ramadan-1121, urfa-siege-during-ramadan-1480, shah-abbas-ride-to-qazvin-ramadan-1586. Not added: Marj al-Saffar 1303 (no sourced pin text yet; Kiswah lacks coordinates). Removed on owner decision: astoria-2026-mayor-iftar-bosnian-mosque, prospect-park-2026-eid-prayer-mayor (promotional reading); nyc-2026-first-ramadan-muslim-mayor-gracie-mansion kept.

## Commonwealth cities round 13
14 pins added. Dropped in review: five SBS Eid 2025 guide pins (Adelaide, Hobart, Rocklea, Perth Beckenham, Karawatha; listing with no printed date), glasgow-university-muslim-students-iftar (Wikipedia page carries unsourced and notability banners). Rejected by researcher: Quebec City and Victoria (attack coverage only), Brisbane Logan (Ahmadiyya), Montreal Global 2022 (Ahmadiyya source), Mississauga 2024 (Gaza framing), Lakemba 2026 (partisan dispute). Gaps: Cardiff, Liverpool, Newcastle, Luton, Dewsbury, Auckland, Christchurch (RNZ and NZ Herald blocked).

## Europe gaps round 15
23 pins added. Dropped in re-verification: charlottenburg-town-hall-iftar-for-all-2025 (German claims not found on re-fetch). Review edits: Lipka Tatar mirror-covering custom removed (hearsay), Moscow attendance figure tied to the mosque as sourced, broadcaster name corrected. Recovered three pins that failed in round 8 (claim-length issues, not changed pages). Held as duplicates: traiskirchen-free-ramadan-kitchen, tirana-skanderbeg-square-eid-prayers. Rejected: Berlin Schöneberg and Vienna Palais iftars (politician framing), Italian dispute stories, Danish minister story (partisan), Bulgaria US-ambassador iftar, Ukraine presidential iftar, Crimea (conflict area), Switzerland and Denmark (Ahmadiyya or ban/shooting results only).

## Asia and Africa round 14
15 pins added, 0 dropped in verification. Review edit: Kowloon pin reframed on the iftar itself. Rejected: Moro-Christian Palestine iftar (Gaza framing), Xinjiang and Ningxia fasting bans (ban framing), Vattaloor mosque (communal tension framing), Cambodia national iftar (prime minister focus). Held: Colombo unity iftar and Kampong Glam bazaar (sites already pinned). Gaps: Nepal, Myanmar beyond Yangon, Lamu, Mombasa street iftars, Durban, Ahmedabad, Bhopal, Lombok, Sulawesi (no usable page on reachable hosts).

## US thin metros round 12
6 pins added, 0 dropped. Rejected: Tampa mosque fire and Dayton mosque article (attack framing), KPBS 2026 war and shooting coverage, KUT 2017 Ahmadiyya source, three duplicates. Held: Pembroke Pines Darul Uloom 2014, Columbus Eid 2003 and Hilliard Eid holiday, Fort Collins 2021, Manchester NH. Gaps: most thin metros; public radio search mostly returns syndicated NPR, and loc.gov, smithsonianmag (Cloudflare), alaskapublic and thepublicsradio are unreachable.

## Newly allowed hosts round 11
19 pins added. Dropped in review: sultan-of-sokoto-ramadan-moonsighting, herat-ramazan-khwani, iran-family-iftar-small-first-course (sources flagged as possibly LLM-generated); muar-johor-pelita-hari-raya-eve, johor-kedah-malacca-first-day-ramadan-holiday (thin text, filler claim); banda-aceh-baiturrahman-buffalo-blessing-ramadan-end (undated, not shown as living custom). Skipped: kensington-eid-suite-2019 (no Wikidata coordinates). Rejected: Coon Rapids Eid (Ahmadiyya, immigration and governor framing), Parkside Eid shooting, 2013 City Hall iftar (politician hosts). Hosts still unreadable: ich.unesco.org (captcha), aramcoworld (bot challenge), startribune, wpln, malaymail, nst, wbfo/btpm, kjzz.

## US institutions round 20
9 pins added, 0 dropped. Review edit: NRG Center rename noted. Rejected: 20+ duplicates of existing pins; MIT iftars (Gaza framing), Tufts detention, Rutgers vandalism, Philadelphia Eid shooting, Texas House resolution (partisan); Baitus Samee Houston (Ahmadiyya); White House archive pages. Blocked: army.mil, georgetown.edu, princeton.edu, si.edu, smithsonianmag, news.mit.edu, news.harvard.edu, npr.org.

## US neighborhoods round 16
14 pins added. Dropped in review: houston-eid-al-fitr-reliant-center (duplicates houston-eid-reliant-center-crowds from round 20). Rejected: Gaza-framed pieces (Houston Landing, BridgeDetroit, Michigan Public), politician-led iftars (Mamdani, Queens borough president, Lander), NYPD vendor removals, Sterling Heights lawsuit, Hamtramck and Dearborn adhan disputes, Gulen-linked Dallas dinner, Block Club Bronzeville (Ahmadiyya-linked). Held: IMAN Ramadan drive (no printed date), Kensington Chester Avenue (passing mention). Blocked: arabamericannews, documentedny, thecity.nyc, wttw, wabe, metrotimes, wdet, michiganpublic, wnyc, amny, brooklynpaper, bronxtimes, brooklyneagle, borderlessmag, kcrw, kalw, roughdraftatlanta.

## Arab-world customs round 17
19 pins added. Dropped at resolve (no Wikidata/Wikipedia coordinates returned): qasr-al-hosn-abu-dhabi-iftar-cannon, al-qaisariyah-market-hofuf-ramadan-nights. Copy fix: per cent to percent. Rejected in research: Sharjah Haq Al Leila (names minors), Tamechrit (not Ramadan), Libya economy pieces (hardship and political framing), Bakdash Damascus (war framing), duplicates (Tajoura bazin, Tunis medina, Jeddah Al-Balad, Madinah iftar, Souq Waqif cannon, Matareya and Sayeda Zeinab tables). Held: Dubai Grand Musalla (undated list), Souq Al-Mubarakiya (fire report only), Tripoli Lebanon (captions only), Hijaz sobia (no site).

## Malaysia depth round 18
26 pins added. Dropped in review: brunei-sungkai-beduk-cannons-bandar-seri-begawan (Wikipedia Iftar Brunei section carries a 'does not cite any sources' banner). Copy fixes: mollusc to mollusk; Queen Street depth trimmed to drop the chief minister launch (politician-led framing). Rejected in research: Ketupat-based pins (Wikipedia LLM-text banner), Johor lopes family (names minors), Seremban restaurant (not Ramadan-specific), Batu Pahat (paywalled), Sabah Tawau and Sembulan bazaars (snippets only), Masjid Cina Melaka (caption only), duplicates of existing Kuala Kangsar, Satok, Kampung Baru, Sungai Pelek, Kota Bharu, Teluk Kemang and open-house pins. Held: Malam Tujuh Likur Riau islands, Pontianak meriam karbit, Ambon, Bali, Melaka heritage mosques, Kelantan kuih (blocked or truncated sources). Gaps: Singapore (Straits Times not allowed), Indonesian news hosts blocked (antaranews, rri, cnnindonesia, thejakartapost), NST and Malay Mail blocked.

## Bangladesh and Pakistan round 19
19 pins added. Dropped at resolve: lyari-dream-street-children-iftar (no coordinates for Lyari Town). Copy fixes: removed editorial phrasing from the Sylhet akhni and Old Dhaka iftar depth text. Rejected in research: inflation, fuel-price and Iran-war framed stories; Geneva Camp and Bihari Camp results (gang violence); minister-led Eid prayer stories; Daily Star Shahi Eidgah URL that returned the existing Dhanmondi article. Held: Furir Bari Iftari (personal-essay tag), Jama Cloth Market (shares Karachi point), Sadarghat boat iftar (near existing Buriganga pin), Rajshahi silk, Khulna Tk 1 iftar (thin), Barishal Manta boats (hardship framing). Blocked: dawn.com (Cloudflare), most arabnews.com and arabnews.pk pages, leaving Karachi neighborhoods, Lahore, Multan, Hyderabad, Gilgit and Hunza thin.

## English-speaking Africa round 22
14 pins added. Dropped in review: kano-ramadan-2020-lockdown-durbar (3 claims, below minimum), jamia-mosque-nairobi-ramadan-quran-2022 (2 claims), masjid-as-salaam-nairobi-eid-prayers-2022 and korogocho-stadium-eid-prayers-2023 (photo captions, not milestones), ilorin-emir-durbar-sallah (Eid al-Adha centered). Coordinate fix: Uganda National Mosque uses the Wikipedia point (Wikidata is coarse). Rejected in research: Sokoto (strike framing), Eastleigh (terrorism framing), Kibuli Mosque (Wikipedia LLM flag), Gambia music ban, Somaliland market fire, Mogadishu 2026 war galleries, Nairobi Gaza passage. Blocked: BBC, The East African, Nation, Standard, Citizen, GroundUp, SABC, TRT Africa, Africanews, Kenyans.co.ke.

## US thin states round 24
2 pins added. Dropped in review: las-vegas-masjid-as-sabur-oldest-mosque-1975 (Wikipedia page flagged as relying on primary sources). Copy fix: removed 'showing a diverse community' inference. Held as duplicates: Anchorage, Manoa Hawaii, Ross ND. Rejected: Manchester NH (zoning and vandalism framing), Louisville PBS (Gaza framing), VTDigger (enforcement framing), Garden City KS (bomb plot). Blocked: alaskapublic, ktoo, apr, lpm, vermontpublic, sevendaysvt, ypradio. Most US states with 1-2 pins lack any Wikipedia Ramadan content; more depth needs state public radio hosts allowed.

## India round 23 (re-shipped)
PR #83 merged into claude/africa-22 instead of main; re-shipped to main from a fresh branch. Same 13 pins and review notes as above.

## UK and Ireland round 21
6 pins added. Dropped in review: 11 Ramadan Tent Project 2026 venue pins (Banqueting House, Silverstone, Brighton Dome, Shoreditch, Battersea, National Gallery, Tottenham, Guildhall, Plough Lane, 22 Bishopsgate, Soho Theatre Walthamstow): sourced only to the organizer's own announcements, not independent reporting. One more dropped by verify. Copy fixes: UK date order to US. Rejected in research: Baitul Futuh (Ahmadiyya), UKIM Newham (politician-centered), MWL Goodge Street (asylum framing), Manchester Central Mosque (contradictory Wikipedia text), RTE Cork (Sudan conflict framing). Blocked: bbc.co.uk, theguardian.com, irishtimes.com, heraldscotland.com, walesonline, birminghammail, manchestereveningnews.

## East and Southeast Asia round 27
6 pins added. Dropped in review: phnom-penh-fifth-government-iftar-2018 (government-hosted iftar framed as state promotion). Copy fix: removed minister-hosted iftar clause from Al-Serkal depth. Held: Colombo 2023 unity iftar (former president headline), Cham An Giang and Maldives (blocked hosts). Rejected: Tawi-Tawi fire, Myanmar earthquake, Xinjiang restrictions, Myanmar restrictions, Moro 1942 battle, Vietnam 1832 ban (framing); many targets already pinned. Blocked: vietnamnet, vietnamplus, aa.com.tr, ucanews, dailysabah, hongkongfp, taipeitimes, focustaiwan, bangkokpost, inquirer, philstar, mindanews, sundaytimes.lk.

## Gulf and Albania rounds 25-26
18 pins added (2 Albania, 16 Gulf, Saudi regions, Oman, Sudan). Rejected in research: Fujairah cannons (source already pinned), Oman homeless iftar (immigration framing), Oman 2021 guide and Bahrain Adliya (pandemic framing), Jordan Syrian sweets (refugee framing), Yemen Sanaa and Taiz (war framing), Sudan AFP pieces (war framing), Asir Eid (gunshots), Turkey drum ban and sectarian pieces, Kosovo Saudi aid programs, Balkan border politics. Held: Kazakhstan Zharapazan (no city). Blocked: gulfnews, timesofoman, omanobserver, muscatdaily, kuwaittimes, arabtimesonline, timeskuwait, Anadolu, TRT World, Daily Sabah, Balkan Insight. Note: arabnews.com now refuses new fetches; cached pages verified.

## US history round 28
13 milestones added. Dropped in review: mount-vernon-enslaved-muslims-18th-century (no printed year; placeholder not allowed), fort-wayne-masjid-noor-ul-islam-2015 (single table row, 3 claims), windsor-islamic-center-of-connecticut-1993 (category line only). Held: Las Vegas Masjid As-Sabur 1975 (primary-sources banner). Not used: 1809 Monticello iftar (conflicts with 1805 White House pin). Skipped sentences: Phoenix vandalism and protest, ADAMS Gaza paragraph, Freedom Hall foreign head of state, Mount Vernon presidential quote. Coordinate fix: Phoenix uses the Wikipedia page point; Wikidata's point is miles off the stated address.

## Cleanup round 29
Removed duplicate milestone sprague-ramadan-talk-los-angeles-no-mosque-1952 (same 1952 Los Angeles talk as farah-sprague-ramadan-talk-1952). Rewrote 2 Arab News source URLs from the bare host (now blocked) to www.arabnews.com.
Review drops: Columbus Eid al-Adha 2021 (Eid al-Adha centered), Bronx Park East Eid (thin photo-caption claim). Agent rejected items logged: politics, attacks, Gaza framing, duplicates; NJ, MD, Tampa, Orlando, Cleveland, Buffalo, Milwaukee, Pittsburgh lacked reachable local coverage.
Review drop: Victoria Police Chief Commissioner's Iftar 2017 (state/police-hosted). Agent rejects: Gaza, security incident, Ahmadiyya-sourced, Eid al-Adha ban, duplicate-site items; Cardiff 1969 caption unverifiable; held Scarborough Project Ramadan (security framing).
Review drop: Data Darbar volunteer iftar (thin, single repeated caption). Agent rejects: Kano emir walk (near-duplicate), Nigeria features (US strikes/attack framing), Muhammadiyah moon dispute, Grebeg Solo (Eid al-Adha), pandemic-framed items, single-caption items; Daily Star, TBS, Dawn, Jakarta Post, Punch, Daily Trust blocked.
Review drops: Deasoka bazaar (thin, cleaning-crew framing), Kapar Selangor state open house 2023 (state-government hosted). Agent rejects: politician-framed open houses (Yong Peng, Bangsa Johor, Selangor 2019), duplicate readUrls/sites, negative framing (wind, hygiene fines), commercial hotel buffets; held Putatan lamp contest (same coordinates, MP-organized).
Review drops: Sidi Boushaki zawiya (near-duplicate of Issers), Ali Jimale Mosque (promotional page, corporate-foundation event). Agent rejects: Kalabod Madrasah (LLM banner), Aden (clashes), Sanaa crush, shrine and mosque attacks, Zangilan mausoleum (contested area), caption-only pages; held Prophet Shu'ayb Mosque (royal framing, shrine).
Review drops: Swalath Nagar Laylat al-Qadr gathering (source carries Gaza and terrorism-pledge content), Srinagar shrines night prayers (caption-only, conflict-framed essay). Agent rejects: Ajmer (bombing only), Hazratbal and Jamia Masjid Wikipedia (security framing), Vattaloor mosque (communal tension), Kerala Eid 2016 (Eid al-Adha). Indian news hosts (The Hindu, Onmanorama, The News Minute, Indian Express, Scroll) blocked.
Review: depth text rewritten to plain statements (no 'Wikipedia's article says'). Drop: Kairouan Great Mosque pilgrims (no resolvable Wikidata coordinates). Agent rejects: Siwa (citation needed), Koutoubia legend, Aqaba hotel note, Abu Haggag mawlid (not Ramadan), Sanliurfa and Tabriz (war framing), Iran and Erbil 2026 pieces (war framing), caption-only gallery.
Review drop: St. Cloud Eid candy drive (police co-hosted). Agent rejects: Gaza-framed (Makki Masjid, SBIA), politician-led (Rikers, Columbus council, mayors' iftars, Mamdani-linked), Ahmadiyya-sourced (Rosedale), non-Ramadan service items, WYSO (minors named). US history agent: early-era sites already covered; Alexander Russell Webb excluded (Ahmadiyya link); Bengali Americans page has LLM banner.
Review: depth restated without 'Wikipedia's article says'; dropped inferred sentence on Cyberjaya; dropped Dinajpur Gor-E-Shahid (duplicate site). Agent rejects: Woking (Ahmadiyya), Sholakia and Sylhet (attack history), Kashmir Eidgah (ban), banner-flagged pages (Faridpur, Kheri, Wembley Central, Diyanet, Singaraja, Mimar Sinan, Imam Reza), Meskel Square (violent dispute), Qatar State Mosque (children ban), politics-framed pages (Taksim, Tehran Mosalla, Kabul Eidgah, Passaic), security framing (Yola, Maiduguri, Damaturu, Quebec City, Didsbury).
Prison thread (owner-requested): researched directly after subagent weekly limit. Removed two inferred clauses in review (Cooper 'opening the door', O'Lone 'Congress later revisited'). No Ramadan-meal-specific US prison source found yet on reachable hosts.
Homeless and Ramadan pass. Skipped: Gothamist Muslims Giving Back (already pinned as herald-square-muslims-giving-back-ramadan-meals). Otsuka Mosque has no Wikidata coordinates; pin uses Tokyo, approximate.
Prisons today pass. Excluded: ICE detention items (The Appeal, WDET), held as immigration-policy framed. RNS 2025 overview returned no text. Rikers pin added on user approval as a second Mamdani exception.
Parallel agent pass (5 agents). Dropped: Abiquiu Eid (duplicate), Tigard MET iftar (town not in source), Muhammad Ali 1989 pilgrimage (Mecca event pinned to inferred Louisville), Nigeria-wide iftar names (country-level point), Gobarau, Lagos Central, Abuja National and Ilorin Central mosques (no Ramadan link), Ilorin durbar (Eid al-Adha), Milwaukee 1982 mosque (no printed publication date), Wisconsin 2020 pandemic Ramadan (state-level point). Hosts blocked or stripped: religionnews.com (Cloudflare), kjzz.org, ich.unesco.org captcha.
Overnight agents, round 2. Dropped: Thunder Bay school iftar (minors, thin page), Moncton mosque (speculative 2026 opening), Zaid Abdul-Aziz camp (year inferred), Oday Aboushi (year belongs to honor, not fast), Abdul Rahman Ibrahima (Ramadan link generic), first Army Muslim chaplain (no Ramadan link), Super Eid US Bank Stadium (Eid al-Adha). Hosts unusable: older npr.org URLs (Akamai), michiganpublic.org, wpln.org (Cloudflare).
Majority-country agent. Dropped: Turkey, Jordan, Somalia, Algeria cuisine pins (country-level points only). Held: Sanliurfa drummers (built around a ban), Bab Al Jadid and Ferizaj (single captions). Rejected: Omdurman (war framing), Dushanbe (hardship framing), Tajikistan items (political), Ramadan in Turkey/Iran Wikipedia pages (generic).
Europe agent. Dropped: Granada Mosque (Ramadan link only a cited headline). No usable allowed-host sources for Marseille, Lyon, Lille, Hamburg, Rotterdam, Antwerp, Zurich, Vienna, Madrid, Neukolln, Barbes. theworld.org returned empty.
SEA and Africa agents. Merged two Addis restaurant pins from one article into one. Held: Bangkok Darul Aman (empty fetch), Meskel Square (one caption). Rejected: Marawi (conflict), Moro-Christian iftars (Gaza framing), Cambodia national iftar (politician-centered), Addis 2022 Eid (police clash), Kenya 2015 (minor, undated). Naples Piazza Garibaldi Eid 2022 (prior batch): dropped at resolve, no Wikipedia coordinates.
Latin America agent. Held: Chiapas Tzotzil Eid (no Fitr/Ramadan content). Rejected: Havana, Maicao, Mesquita Brasil (duplicates), Buenos Aires and Santiago (no Ramadan text), Arab News LatAm (Gaza framing), Caribbean (country-level or Ahmadiyya only).
Gulf agent. Dropped: Hatta Heritage Village (one-line calendar listing). Rejected: Quba, Najran, Taif, Hofuf, Buraidah, Mubarakiya (no Ramadan content), Hatta border-troops iftar (royal as subject), Dubai cannon 2026 (war framing).
South Asia batch: 10 shipped. Dropped: Meena Bazaar Karachi (Dawn source cited via Wikipedia, never opened); BUET hall sehri bell (speaker and setting ambiguous). Edited out: Hyderabad 1947 partition sentence (not in claims), Kusumba khatib name (not in claims). Blocked: dawn.com (challenge page), arabnews.pk (proxy).
Gap batch 58: 12 shipped. Dropped: Taipei Eid x2 and Otsuka (duplicates); Macau (no atlas country, out of lane); Sudan and Somalia Eid (country-level points); Kano Rumfa 1463 (year inferred from reign start); Touba Bamba dream 1895 (religious narrative); Mosul hammam hakawati (overlaps existing hakawati pin); Mosul Nabi Yunus zalabiya (Mosul saturated). Agents blocked: ich.unesco.org, aramcoworld.com, loc.gov captcha; wvpublic.org and alaskapublic.org Cloudflare; WebSearch quota exhausted. US thin-states lane yielded 0.
Gap batch 59 (Europe, Latin America, Caribbean lane): 4 shipped. Agent found nearly every lane site already pinned; ~80 Wikipedia mosque pages had no Ramadan text. Skipped: Hamburg (extremism dispute), Mostar (politician iftar), Oer-Erkenschwick (court dispute), Hurtigheim (Ahmadiyya), Croke Park (Eid al-Adha), Pristina Llapi (name only).
Gap batch 60 (Iran, Turkey, Central Asia lane): 3 shipped of 9. Dropped: Kabul children fasting (imam duty framing, minors in source); Herat Ramazan Khwani (Wikipedia-only, underlying Amu TV unopened); Qom Ehya night (thin calendar entry); Tashkent nisholda (no printed date); Babur 1494 (ruler accession); Tashkent mosque 2004 (source framed around jailed Muslims). Konya '18-day' detail removed (not in source).
Thin states: 7 radio pins
Thin countries: 7 pins

## December 10, 2026: thin-country and thin-state round

Added: 7 radio pins (PR #136), 7 thin-country pins (PR #138).

Held:
- Yevpatoria Juma-Jami Eid prayers (RFE/RL): Crimea's country label is contested.
- 16 leads from an outside model (Abuja, Kano, Tehran, Dakar, Nouakchott, Bamako, Niamey, N'Djamena, Astana, Bishkek, Dushanbe, Samarkand, Morgantown, Hoover, Sioux Falls, Las Vegas): source hosts blocked by network settings; not checked.

Dropped:
- Karachi New Memon, Mashhad Imam Reza, Billings Islamic Center: duplicates.
- Laramie prayer timetable, Ashgabat restaurant ad, Jackson mosque donation page: no dated event.
- Simferopol iftar 2015: too few claims; annexation framing.
- Crimean Tatar Ramadan (The World), Kyiv iftars (Al Jazeera), Bulgaria (The World), Novi Pazar: war, attack or political framing.
- Mali and Niger Eid 2026, Nairobi henna 2021, Latin America Ramadan (Arab News): Gaza or war framing.
- Saudi iftar programs in Kenya, Senegal, Argentina, Thailand; Emirates Red Crescent Mauritania: official framing.
- KUNM Islamic Center of New Mexico, Pocatello, KCUR mosque security, KGOU politician and "Iftar in the Streets" pieces: ban, security or political framing.
- WFAE special-needs mothers, HPR foster youth iftar: minors.
- KUNM "Reflections on Ramadan": possible Ahmadiyya sources.
- Poland and Romania pieces (Al Jazeera, RFE/RL): no Ramadan content.
- Maldives maqluba (Arab News): recipe, not a custom.
Dec 11 grow round: kept SK and SI. Dropped RW, BI, GA, LR and MZ holiday pins (country-level facts at a capital point). Held Oral Roberts 1997 Tulsa (framed around a policy dispute). Held Seychelles 2019 ([citation needed], source host blocked). Held Iceland 2011 (the page only says a documentary was planned).

## Dec 11 QA round
- Removed `idlib-camp-musaharati-saucepan`: framed around war displacement and placed at governorate level only (neutrality).
- Chrome capture round: dropped Yaounde (government officials), Cocody 2026 (prayer for head of state), Sioux Falls (duplicate). Held Hoover (no date), Little Rock (caption only, paywall), Oklahoma City fairgrounds 2024 (pre-event article). Remaining 19 rows wait on host access for a re-fetch check.

## Dec 11 Chrome round pins
- Shipped: saigon-ba-trac-ramadan-food-market, suva-toorak-jame-masjid-eid-prayers, south-burlington-islamic-society-vermont-ramadan.
- Dropped: Seoul Central Masjid 2010 iftar. Duplicate of existing seoul-central-mosque-iftar.
- Dropped as source: vietcetera.com page returned unreadable compressed bytes; vietnamnet.vn used instead.

## Dec 11 pre-audit round
- Merged #153: six themes (night prayers, moon sighting, sweets, giving, schools, civic hosts). Every regex match read by hand.
- Merged #154: removed duplicate kiruna-midnight-sun-ramadan entry (same id, same source). Arab News link to https. Data integrity tests added.
- Merged #155: Mosques (OpenStreetMap) and Heritage places map layers, off by default. OSM importer now keeps the religion tag; re-import needed.
- Held: "prisons and military" theme (19 pins), for neutrality.
- Edited: Lincoln campus iftar record lists the hosts as "student groups" without the acronym list, for neutrality. Source link unchanged.
- Still held: Yevpatoria pin (Crimea label).

## Dec 12 accuracy pass (all 1174 pins)

Method: re-fetched every pin's cited page, auto-matched numbers and names, then had reviewers read each flagged pin against its page.

| Result | Pins |
| --- | --- |
| Cited page readable | 985 |
| Matched automatically | 770 |
| Flagged, then read by a reviewer | 215 |
| Supported after review | 74 |
| Claim attributed in the pin to a second named outlet (not re-checked) | 67 |
| Corrected (93 edits) | 70 |
| Removed | 3 |
| Page returned a bot check (not checked) | 1 |
| Cited page unreadable from this environment (not checked) | 189 |

Removed, with reason:

| Pin | Reason |
| --- | --- |
| unesco-durbar-in-kano-2024 | Cited Al Jazeera page never mentions UNESCO; ich.unesco.org returned a bot check, so the listing could not be confirmed. |
| bohra-iftar-salt-thaal-mumbai | Cited Khaleej Times page describes a Bohra family in Dubai, not Mumbai. |
| fatimid-caliph-arrives-cairo-ramadan-lanterns-973 | Year 973 is not on the cited page and was not found on two related Wikipedia pages. |

Corrections: most edits remove detail the cited page does not carry (build years, capacities, neighborhood descriptors). Factual fixes include the Tempe crescent partner (American Muslim Alliance), the Lakemba figure (40,000 in 2024), the Rosemont figure (more than 10,000 in 2024), and the MAS Katy date (March 2025). Also: 26 pins reworded to state facts directly, and the TTDI bazaar pin marked approximate.

Not covered: the 102 public-record event cards.

## Dec 12 heritage pins
- Shipped: durbar-in-kano-unesco-2024 (restored with the UNESCO element page as source), ibn-al-shatir-umayyad-mosque-sundial-1371.
- Not pinned: UNESCO "Iftar/Eftari/Iftar/Iftor" (2023). Multi-country element; the page names no single place.

## Dec 12 source conflict: Ridgefield Park Welcome Ramadan

- Record: `2026-ridgefield-park-welcome-ramadan-iftar`, dated 2026-02-19.
- Reported by an external E2E audit (not re-fetched here; ridgefieldpark.org is blocked from this environment): the calendar heading reads Thursday, February 19, 2026, and the body text reads February 19, 2025.
- Kept 2026: the heading and the weekday agree (February 19, 2026 was a Thursday; February 19, 2025 was a Wednesday). The conflict is unresolved until corroborated by a second source.
- Entrance (Park Street, third floor, elevator or stairs) is consistent in both parts of the page and stays.

## Dec 12 dropped: London Central Mosque sign-language Taraweeh

- Record: `london-central-mosque-taraweeh-sign-language` (custom).
- Reason: its only source was the Wikipedia article "Ramadan in the United Kingdom". A search for a dated primary or independent source tying sign-language interpretation of Taraweeh to this mosque found none.
- Leads for a different, correctly attributed record (pages not opened, hosts blocked): the Muslim World League London Office says it offers live Taraweeh translation for the Deaf community; East London Mosque offers British Sign Language for the Friday sermon.
- Counts after removal: 766 customs, 405 moments, 1,171 records.

## Dec 12 not added: five proposed pins and four studies

- None of the source pages could be opened from this environment, so nothing was added. Leads and open questions are in research-roadmap.md.
- Singapore: the proposed "Ramadan Charity Fair, 1988" name matched no lead. The archive records found are titled as Hari Raya festive shopping.
- Opened and confirmed: the MPR News page for the existing St. Paul Deaf iftar record (hosted by the Minnesota Deaf Muslim Community at the Wilder Foundation; guests "converse in ASL").

## Dec 12 gap round: health, access, earlier history

Sources limited to hosts this environment can open. Each candidate was researched by one agent, then every quote, fact and coordinate was re-fetched by a second agent. 17 candidates: 10 added, 7 dropped (one of them my call).

Added (4 customs, 6 moments): malaysia-ramadan-blood-donation-suite-2024, bradford-hospital-fast-packs-2022, sls-dubai-fasting-staff-shifts, edmonton-queen-elizabeth-high-prayer-room-2024, london-ontario-louise-arbour-ramadan-club-2022, prophets-mosque-deaf-ramadan-last-ten-nights, ras-al-khaimah-emirati-home-iftar-non-muslims-2025, melbourne-ill-fast-with-you-converts-iftar, tampa-saudi-students-cook-iftar-together, sheikh-zayed-mosque-ramadan-2026-wheelchairs-accessible-parking.

Fixed before adding
- Malaysia blood suite: the page says the suite has run since April 2021 and the remarks came on March 2, 2024, before Ramadan. Line reworded to what the minister said.
- Prophet's Mosque: "One hundred and fifty", not "about 150"; the 100-person room is a separate fact; article dated April 22, 2022.
- Melbourne: a quote naming a 14-year-old was replaced.
- Tampa: one student is quoted, so the text is narrowed to Tampa.
- SLS Dubai: the source calls the site both Downtown Dubai and Business Bay, and the Wikidata point for the hotel (Q111150316) could not be cross-checked, so the record uses the Dubai city point (Wikidata Q612).

Dropped
- UAE blood banks open to midnight (Khaleej Times): the same page gives staff hours as 8am to 5pm; one pin stood for three emirates.
- Saudi night blood donation (Arab News): opinion column; no city named, so only a country-level point was possible.
- Hurrem Sultan soup kitchen waqf, Jerusalem, 1552 (AramcoWorld): the page would not open on the verification pass, so no quote could be re-checked. Worth retrying.
- Cairo cannon 1467 account: duplicate of iftar-cannon-cairo-citadel.
- Al-Muizz and the lanterns, 362 AH: year would be a conversion; story is hedged in the source; fanous-cairo already covers it.
- Crescent Observers Society, Cape Town, 1946: duplicate of maankyk-cape-town.
- Gautier sees mahya lights, Istanbul, 1854: Wikipedia was the only source; held for a stronger one.

Not found from reachable hosts: childcare or nurseries at Taraweeh; Ramadan among enslaved African Muslims with a named place and year; early 20th-century US, UK or Australian records not already in the collection.

Counts after this round: 770 customs, 411 moments, 1,181 records.

## Dec 12 collection audit: sampled re-fetch of existing records

Method: 66 records with a news or institutional source and 24 with a Wikipedia source were drawn at random (fixed seed). Independent agents re-fetched each linked page and checked every claim. A structural pass covered all records.

Structural pass (all records): every record has an https source; no duplicate ids; no null coordinates; no em or en dashes; no Eventbrite links.

News sample (66): 49 pages opened, 17 would not open here (blocked hosts) and stay unchecked.
- 29 matched in full.
- 19 corrected. The common fault was a sentence credited to a second outlet that the record did not link, or a detail added beyond the page (a district, a dish, a cause).
- 1 removed: kota-kinabalu-city-mosque-tarawih. Its linked page never mentions tarawih or Ramadan; the Bernama report it cited is not linked and could not be opened.
- 0 contradicted by the source.

Wikipedia sample (24): 14 matched and cited, 3 matched but uncited in the article, 7 wording fixes, 0 unsupported, 0 wrong. Six records copied article wording too closely and were rewritten.

Second-source pass: a scan found 38 more records naming an outlet they did not link. 11 were already supported by the linked page (5 reworded to name the right outlet), 20 gained a link to the second page after it was opened and checked (new field alsoUrls, shown as "Also from"), 1 was trimmed (triplicane-big-mosque-ramzan-overflow-nombu-kanji lost its nombu kanji sentence), 6 could not be opened and stay unchecked: ihop-suhoor-washington, iftar-juices-sonfonia-conakry, takiyya-ibrahimiyya-hebron, khatayim-seiyun, ramadan-markets-pattani, trinidad-iftar-boxes-national-eid.

Wording: three orphaned sentences repaired; "safe" and "certified" removed from three records.

Open, for a decision
- About 900 news-sourced records were not sampled. In the sample, 19 of the 49 pages that opened (about two in five) needed a correction, so the unsampled records likely hold more.
- al-sadiq-mosque-chicago is sourced to WTTW, about an Ahmadiyya mosque. The rule bars Ahmadiyya sources; the subject itself needs a ruling.
- Place labels for contested areas vary between records (Hebron, Nablus, Kashmir). Held as political.

Counts after this round: 769 customs, 411 moments, 1,180 records.

## Dec 12 full source re-check

After the sample, every record not yet checked was re-fetched: 865 with a news or institutional source (9 batches) and 178 with a Wikipedia source (2 batches). Each checker compared every claim with the linked page and proposed the smallest cut or rewording.

| Pass | Records | Matched | Corrected | Removed | Contradicted | Would not open |
|---|---|---|---|---|---|---|
| News and institutional | 865 | 499 | 202 | 0 | 0 | 164 |
| Wikipedia | 178 | 106 | 71 | 1 | 0 | 0 |
| Total | 1,043 | 605 | 273 | 1 | 0 | 164 |

Typical corrections: a sentence credited to an outlet the record does not link; a year, district or cause the page does not state; "each Ramadan" or "annual" where the page reports one occasion; a quote given to the wrong speaker; more than about 12 words copied from a Wikipedia article. One minor's name was taken out (des-moines-american-iftar-dinner-2018).

Removed
- badshahi-mosque-lahore-eid-ramadan: the linked article never mentions Ramadan or Eid.
- malacca-sultanate-laylat-al-qadr-procession: its year, 1424, was the start of a 20-year reign, not a date the page gives for the procession. Inferred year. Removed in review after the pass; the table counts it under matched, so the table shows 1 removed and this list shows 2 source-driven removals.
- al-sadiq-mosque-chicago: removed at the owner's direction.
- Removed in review because the linked page names only a country or people, not the place pinned (country-level fact at a city point): tirana-roma-lodra-drummers-iftar, lipka-tatars-ramadan-bajram, bulgaria-pomak-ramazan-bayram, mzab-mlayin-baghrir-ninth-day, uzbekistan-eid-pardon-2019, canada-post-first-eid-stamp-2017, ramadan-war-crossing-10-ramadan-1973 (its page does not name 10th of Ramadan City, the point pinned).
- Final tally for the pass after review: 604 matched, 266 corrected, 9 removed, 164 would not open (1,043). The table above shows the tally before review.
- Place fixes in review: ameer-abdullah-lions-ramadan-2017 moved to the Detroit city point; city restored in the place of four named sites (Black Star Square, Admiral Maeda's residence, Illinois Executive Mansion, Shangri La) and the Brunei tomb record set to Bandar Seri Begawan.

Relabeled: 18 moments whose page and text carry no Ramadan or Eid link now open with "Related Muslim heritage." (Wilmington 1957, Kent Island 1731, Natchez 1828, Newark 1913, Louisville 2016, Hawaii 1844, Cooper v. Pate 1964, Malcolm X 1948, Bridgeport 2002, Hartford 2004, Shangri La 1937, Biddeford 1915, Phoenix 1982, Plainfield 1981, Fairfax 1992, Anchorage 2010, Yarrow Mamout 1800, Windsor adhan 2020).

Cut for an unreachable second page (restore if the page opens and supports it): SOAS claims in open-iftar-london, Banglapedia claims in sehri-qasida-old-dhaka, scholar-page claims in ramazon-songs-tashkent, maankyk-cape-town, geylang-serai-ramadan-bazaar, lakemba-nights-sydney, haq-al-laila-uae, and the second-page details in abdallah-mosque-iftar-havana.

Unchecked: 186 records whose page would not open from this environment: 164 from this pass and 22 from earlier rounds (17 from the sample audit and 6 from the second-source pass, less 1 record no longer live). Listed in research_notes/unchecked-sources.md.

Counts after this round and its review: 764 customs, 406 moments, 1,170 records.

