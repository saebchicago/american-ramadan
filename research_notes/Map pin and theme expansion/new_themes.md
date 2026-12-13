# New themes for the Ramadan Map: candidates tested against 1,055 records

Method: loaded the 365 milestones and 690 traditions, built `text` exactly as `ATLAS_PINS` does (`${title} ${caption}` for milestones, `${name} ${line}` for traditions, lowercased), reproduced the 15 current theme counts (all matched the brief), then ran each candidate regex in node. 447 records are lit by at least one existing theme; 608 are lit by none. Every theme below was checked by reading the full list of matches (all lists are 9 to 99 records, so well over the 10-match minimum). "Newly lit" = matches that no existing theme matches. Sources were opened with WebFetch; the quotes below come from the fetch tool's extraction of each page, so treat them as close paraphrase, not verified verbatim text.

## Which practices present in the data have no theme, and what does each regex match?

### Takeaway
Eleven candidates clear 8 matches with usable precision. Ranked shortlist: suhoor (44), interfaith (flag 93 + 38 traditions), late-night Ramadan (43), mosque openings (34), Eid preparations/henna (30), dates (25) with iftar drinks (17), refugees and converts (21), fasting at work or in sport (20), public Ramadan lights (18), Eid and school holidays (16), last ten nights (14). Combined, the 13 non-interfaith regexes plus interfaith would newly light about 253 of the 608 currently unlit records (union of all new themes covers 389 records; 355 would remain unlit before overlap with old themes is counted, 253 = 608 - 355).

### Cited Findings (measured on repo data, not web sources)

Ranked shortlist. Counts are exact today. H = milestones, T = traditions. Overlap = records also matching the named existing theme.

1. **suhoor** (pre-dawn meal): n=44 (H5, T39). Overlap: callers 9, nightPrayers 3, schools 3. Newly lit 24. Without callers: 35.
   `/suhoor|sahur|sehri|sehur|suhur|sahoor|sahari|\bsahri\b|pre-dawn meal|predawn meal|pre-dawn (breakfast|food)/`
   Samples: nafar-rabat (Nafar, pre-dawn trumpeter); musaharati-damascus; usc-suhoor-to-go-boxes-2022 (Suhoor to-go boxes at USC); houston-suhoor-festivals; kannur-juma-masjid-free-suhoor-arakkal-sweets.
   False positives: about 12 are caller records where suhoor is only the reason for the call (nafar-rabat, musaharati-damascus, sahar-khan-drummers-kashmir). dearborn-ramadan-lights-contest-2020 and adam-saad-carlton-ramadan-opener-2025 mention suhoor in passing. Also matches Suhoor Fests (US) and free-suhoor handouts, which are real positives.

2. **interfaith**: the milestones `interfaith` flag is set on 93 records. A text regex (below) matches 99 records (H61, T38) but only 55 flagged ones; 38 flagged records contain none of the words (Windsor Castle iftar, Royal Albert Hall open iftar, mayoral iftars). Flag OR regex = 137 records. Recommendation: define the theme as flag (93) OR regex on traditions (38) = about 131; requires code beyond a pure regex because `AtlasPin` has no flag field. Overlap of flagged records: openIftars 10, civicHosts 8, 34 of 93 lit by any existing theme. Newly lit by regex: 69.
   `/interfaith|inter-faith|interreligious|multifaith|multi-faith|church|synagogue|jewish|\bjews\b|christian|rabbi|gurdwara|\bsikh|hindu|buddhis|catholic|methodist|lutheran|anglican|temple emanu|kosher|non-muslim|(other|all|different|many) faiths|faith leaders|bishop|monastery|shabbat/`
   Tradition samples: philadelphia-interfaith-iftar; oxford-ns-mosque-in-church-iftar; darwin-sikh-food-van-friday-iftar; dharmarajika-monastery-iftar-dhaka; penzberg-cafe-international-iftar.
   False positives: regex `temple` and `bishop` were dropped after matching Mother Mosque, Moorish Science Temple, and an Anglican school; remaining weak hits are "non-muslim" phrased visitors (osdorp-supermarket-rooftop-iftar, paterson-ramadan-crescent-lighting, lombok-lebaran-topat-loang-baloq via "hindu"). Wording is inclusive, not sectarian, but title it "Shared tables across faiths".

3. **lateNight** (Ramadan nights, cafes, night bazaars): n=43 (H3, T40). Overlap: nightPrayers 8, sweets 2, giving 2. Newly lit 28. Overlap with suhoor 8.
   `/late-night|late night|after-hours|after hours|past midnight|after midnight|until (sehri|dawn|suhoor|sahur|fajr)|stay(s)? open|open (late|until|all night)|late hours|all night|all-night|overnight|ramadan nights|24-hour|day and night|midnight (shopping|taraweeh)|after taraweeh|after-taraweeh|post-iftar/`
   Samples: ramadan-nights-al-balad-jeddah; hamtramck-late-night-adeni-tea; tempe-laymoon-cafe-24-hour-ramadan; astoria-late-night-ramadan-cafes; tripoli-lebanon-old-souq-ramadan-nights.
   False positives: bronx-west-african-mosques-ramadan-shelter ("overnight" shelter), jackson-heights-chaand-raat-henna and dhaka-mouchak-market-eid-eve-henna (Eid eve, not Ramadan nights), los-gatos-mosque-ramadan-hours-2026 (mosque hours), harar-jugol zikri nights. About 4 of 43.

4. **mosqueMilestones** (mosques founded, built, opened, or "first mosque"): n=34 (H29, T5). Overlap: giving 2, schools 2, eidPrayers 1. Newly lit 29. Mostly history layer.
   `/(mosque|masjid)[^.,]{0,25}\b(opens|opened)\b(?! (its|their|to|iftar|ramadan|the grounds|an |for|his|doors|with))|\b(mosque|masjid) (is |was |had )?(completed|inaugurated|founded|dedicated|built|consecrated|incorporated)\b|\b(completed|inaugurated|dedicated|founded|builds?|built|consecrated) (a |the |its |their |new |first )?[\w' -]{0,25}(mosque|masjid)\b|first (american |us |purpose-built )?(mosque|masjid)|new (mosque|masjid)|cornerstone|(mosque|masjid)[^.,]{0,25}years in planning|prepares to open/`
   Samples: auwal-mosque-cape-town; mosque-of-ibn-tulun-completed-ramadan-879; albukhary-mosque-opens-6-ramadan-2001; anchorage-iccaa-first-purpose-built-mosque-2010; thirty-mosques-boise-bosniak-2010.
   False positives: gold-coast-ramadan-drive-through-2020 (a mosque that opens a drive-through), ibn-al-shatir-umayyad-mosque-sundial-1371 ("builds a sundial for the Umayyad Mosque"), oldham-madina-masjid-ramadan-fundraiser, philadelphia-masjid-al-jamia-ramadan-program, kodungallur-cheraman-juma-masjid-shared-iftar. About 5 of 34. The first draft regex matched 59 with many more false positives; this one is tightened.

5. **eidPrep** (Eid shopping, henna, Chaand Raat, gifts): n=30 (H3, T27). Overlap: sweets 3, markets 2, eidPrayers 2. Newly lit 19.
   `/new clothes|eid clothes|eid (shopping|gifts?|gift bags|cards?|money|presents|eve|preparations|habta)|\beidi\b|eidiyah|eidiya|bangles|chand raat|chaand raat|\bhenna|mehndi|mehendi|\battar\b|perfume|chappal/`
   Samples: jackson-heights-chaand-raat-henna; nizwa-eid-habta-markets; rajshahi-saheb-bazar-eid-shopping; nyc-henna-artists-ramadan-rush; zanzibar-eid-new-clothes-coins.
   False positives: westland-first-michigan-ramadan-market-2022 and bucharest-dinamo-hall-eid-prayers (henna mentioned once among vendors or features), mohammed-ali-road-ramadan-street-feast (perfume stall), taif-ramadan-lanterns-early-preparations, doha-fire-station-garangao-night. About 5. An early draft matching "attar" without word boundaries hit Battaramulla; fixed with `\battar\b`.

6. **dates** (dates at iftar, date boxes, date markets): n=25 (H2, T23). Overlap: giving 8, sweets 4, cannons 1. Newly lit 13.
   `/\bdates\b(?! (to|from|back|its|the|in|of|as|at|for|a|an|one|that|which|\d)\b)|\bdate (boxes|box|palm|palms|packs?|fruit|stall|sellers?|vendors?)|medjool|\btamr\b|date-market/`
   Samples: dhaka-dates-on-iftar-plates; mosque-iftar-bamako; oakland-corner-store-ramadan-dates; lincoln-mosque-date-boxes-prisons-2020; qassim-ramadan-dates-market-peak.
   False positives: dates as an ingredient or one item in a list (hail-maqshush-ramadan-dessert, coney-island-avenue-little-pakistan-ramadan-lights, san-bruno-besans-market-ramadan). The lookahead excludes the verb "dates to/from" (calendar sense); without it the regex matched 29 including auwal-mosque-cape-town and mosque-of-ibn-tulun. About 4 of 25.
   **iftarDrinks** (companion, could merge as "Dates and drinks", union 39): n=17 (H1, T16). Overlap: openIftars 2, sweets 2. Newly lit 13.
   `/jallab|qamar al-din|qamardeen|rooh afza|tamarind|sharbat|sherbet|sherbat|sobia|vimto|karkade|hibiscus|licorice|lemonade|\bjuices?\b|laban|ayran|zrig|(?<!coconut )\bmilk\b|faluda|falooda|\blassi\b|cendol|sugarcane|rose syrup|iftar drinks|free drinks|sweet drinks/`
   Samples: mauritania-zrig-iftar-milk-drink; avil-milk-malappuram-iftar; old-delhi-matia-mahal-mohabbat-e-sharbat; peshawar-free-iftar-drinks-and-bread; mosul-taha-raisin-juice-ramadan. False positives: milk inside dishes (den-helder-mosque-open-iftar, zanzibar-tambi-noodle-factory-ramadan), "juice" in amman-jabal-al-hussein-misaharati, san-quentin meals, helsinki "drink". Named drinks in the brief (jallab, qamar al-din, Rooh Afza, tamarind) matched nothing: coverage gap in the data, not just in the theme.

7. **newcomers** (refugees, migrants, converts): n=21 (H8, T13). Overlap: giving 3, markets 1, sports 1. Newly lit 14. Merge refugees and converts or split (refugee/migrant/displaced about 14, convert/revert about 7).
   `/refugee|asylum|displaced|migrant|resettle|newcomer|new arrival|newly arrived|\bconverts?\b|\breverts?\b|new muslims?/`
   Samples: lincoln-afghan-families-first-eid-2022; traiskirchen-refugee-iftar; saint-john-syrian-refugee-first-ramadan-2016; orland-park-latina-converts-enchilada-iftar; melbourne-ill-fast-with-you-converts-iftar.
   False positives: khadija-dies-ramadan-619-jannat-al-mualla, stutong-market-ramadan-bazaar-kuching-2025 and abdallah-mosque-iftar-havana mention "convert" incidentally; harlem-masjid-aqsa-salam-migrant-iftar and uptown-somali-restaurant-iftar-broadway are real but "migrant" is background. About 3. "first ramadan" was dropped: it matched institutional firsts (V&A, Manitoba legislature).

8. **workField** (fasting while working or playing, prayer rooms): n=20 (H13, T7). Overlap: sports 6, eidPrayers 1, schools 1. Newly lit 11.
   `/fast(ed|s|ing)? (through|while)|plays? through|walk(ed)? ?out|fasting (staff|workers|hotel staff)|\bshifts?\b|workplace|employee|prayer room|pause[sd]? (a |the )?(match|game)|athletes?|\bplayers?\b/`
   Samples: olajuwon-ramadan-fast-houston-1995; greeley-somali-sunset-prayer-walkout-2008; sls-dubai-fasting-staff-shifts; greeley-rumis-house-of-kabob-fasting-staff-2015; bradford-hospital-fast-packs-2022.
   False positives: helsinki-twenty-hour-fast-2013, kiruna-midnight-sun-ramadan (fasting-hours records, belong in fastingHours), east-london-mosque-eid-1941, dearborn-eid-city-hall-closes-2023, winnipeg-eid-assiniboia-downs ("shifts"), brick-lane-restaurants-iftar ("team"). About 6 of 20; weakest of the shortlist, needs tighter wording.

9. **publicLights** (public or home Ramadan lights and decorations, modern): n=18 (H6, T12). Overlap: markets 3, lanterns 1. Newly lit 12.
   `/ramadan lights|crescent light|light-up|lights up|light display|string lights|inflatables|illuminat|switches on|decorat|ramadan decor|mahya|home displays/`
   Samples: london-first-ramadan-lights-2023; bridgeview-first-public-ramadan-lights-2025; bay-ridge-fifth-avenue-ramadan-lights; paterson-ramadan-crescent-lighting; windsor-ramadan-home-displays.
   False positives: bucharest-dinamo-hall-eid-prayers, hargeisa-eid-henna-family-visits and westland market ("decorat" in passing), green-mosque-bursa-decoration-ramadan-1424 (architectural decoration). About 4. Lanterns overlap is small (1) because the existing theme catches traditional lamps; keep both and label this one "Ramadan lights, modern displays".

10. **holidays** (Eid on school calendars and public holidays): n=16 (H13, T3). Overlap: schools 6, civicHosts 4. Newly lit 6.
    `/school (board|calendar|holiday|day)|(day|days) off|closes? (city hall|for eid)|\b(public|official|state|national|bank) holiday|recogni[sz](e|es|ed|ing|ition) (of )?(eid|both eids|the eid)|eid (holiday|calendar|recognition)|eid (is|as) a school|adds? eid|holiday for eid|state holiday/`
    Samples: mehlville-eid-school-holiday-2022; nyc-2015-eid-added-to-school-calendar; california-eid-state-holiday-2026; melilla-eid-al-fitr-recognized-2025; tatarstan-ramadan-end-state-holiday-2010.
    False positives: philadelphia-school-midday-masjid-prayer-ramadan ("school day"), philadelphia-masjid-al-jamia-ramadan-program ("eid holiday"), christmas-island-hari-raya-holiday is valid. About 2 of 16. Overlaps schools heavily (6 of 16); a distinct civic-recognition story, so chip name "Eid as a holiday".

11. **lastTenNights** (Laylat al-Qadr, i'tikaf, 27th night): n=14 (H4, T10). Overlap: lanterns 1, porridge 1, nightPrayers 1. Newly lit 11.
    `/laylat al-qadr|laylatul qadr|night of (power|destiny|decree)|lailat al-qadr|lailatul qadr|27th night|twenty-seventh|\bi'?tikaf|itikaf|iktikaf|last (ten|10) (nights|days)|malam (tujuh|likur)|tujuh likur|night of al-qad|26th of ramadan|27th (of )?ramadan/`
    Samples: makkah-record-2-5-million-27th-night-2024; niujie-mosque-laylat-al-qadr-iftar-2014; federal-territory-mosque-iktikaf-last-ten-nights; scouts-communal-iftar-mbeni; tepuh-malam-tujuh-likur-lamp-villages.
    False positives: sidi-khaled-biskra-26th-ramadan-visits (a shrine visit on the 26th, nearby rather than the Night), kaitetu-wapauwe-sedekah-ketupat-ambon ("lailat" hit, check wording), konya-new-mevlevi-sheikh-ramadan-retreat is not i'tikaf. About 3. Separately, `laylat al-qadr` alone gives 7 and i'tikaf spellings only 2-3; the Night of Power is one of the most documented practices, so the thin data is a sourcing opportunity for new pins.

Below or near the chip threshold (8 records) or recommended against:
- **fastingHours** (extreme latitudes): n=9 (H3, T6), newly lit 8, overlap eidPrayers 1. Passes but only just. `/midnight sun|northern norway|arctic|\b(19|20|21|22|18)[- ]hours?|mecca (time|hours|clock)|mecca.s clock|(ottawa|edmonton|vancouver) hours|fasting hours|fast(s|ing)? by .{0,25}(hours|clock|time)|longest (days|fast)|long days/`. Samples: northern-norway-fasting-agreement-2012; anchorage-mecca-time-fast-2013; kiruna-midnight-sun-ramadan; iqaluit-follow-ottawa-fasting; inuvik-midnight-sun-mosque-mecca-hours. Caution: the records record which clock a community chose (Mecca, nearest city); a chip must not imply one ruling is right. The version with "heat" matched 13 with 4 false positives (haleem, maqshush, hareessa), so heat was dropped.
- **institutions** (prisons, hospitals, military, veterans): n=17 (H12, T5), overlap giving 2, newly lit 13. `/prison|jail|inmate|incarcerat|correctional|detention center|hospital|\bnurses?\b|military|soldiers|troops|pentagon|chaplain|veterans?|national guard|barracks|\bnavy\b|air force/`. About 6 are legal cases or war records not about Ramadan observance (holt-v-hobbs-muslim-prisoner-beard-2015, cooper-v-pate-muslim-prisoner-standing-1964, malcolm-x-norfolk-prison-colony-prayer-1948, marj-al-saffar-ramadan-fast-fatwa-1303, palayam-military-mosque-eid-prayer-ground-1813). Restricting to prison/jail/correctional/hospital/veterans leaves about 12. Sensitive: some prison records are denials of religious meals; word the chip neutrally ("Institutions: prisons and hospitals"). Usable but reduce scope.
- **graves** (cemeteries, grave visits, tombs): n=10 (H3, T7), overlap near 0, newly lit 10. `/\bgraves?\b|cemeter|graveyard|ziarah|nyekar|\btombs?\b|mausole|ancestors?\b/`. Real grave-visit customs: palembang-ziarah-kubro, surabaya-nyekar-grave-visits, lombok-lebaran-topat-loang-baloq, dushanbe-eid-al-fitr-graves-and-door-to-door. False positives: cemetery-founding milestones, biddeford-albanian-mosque-1915, vietnam-cham-bani ancestors. Only about 6 true grave-visit customs. Sectarian risk flag: shrine and grave visiting is regarded differently by different schools of thought, so recommend NOT adding a "shrines" chip; a narrow "visiting graves" chip is below the threshold.
- **women**: n=10, newly lit 7, only about 6 are really about women's participation (kolkata-know-your-neighbor-womens-iftar-2026, xian-womens-mosque-ramadan, bishkek-central-mosque-first-ramadan-friday, charlotte-women-make-up-fasts-together, fairfax-north-american-council-muslim-women-1992, north-texas-ramadan-period-stigma); bucharest, hargeisa and london-anova-shelter are incidental. The loose version (`\bwomen\b`, mothers, grandmother) matched 25 with most false. Below threshold; recommend against until more records exist.
- **kitchens** (mosque and endowed kitchens): n=13, overlap giving 7, newly lit only 4. Too close to giving and openIftars. Recommend against.
- Not found as a pattern: zakat al-fitr / fitra (1 record, kampong-delta-surau-zakat-fitrah-1974, already in giving via zakat); food waste (7 loose matches, 4 in giving); Quran recitation contests (6 loose, 4 already in nightPrayers); music and poetry (22 loose; about 10 real: sehri-qasida-old-dhaka, ramazon-songs-tashkent, layali-medh-nouakchott, sarajevo-national-theatre-ramadan-festival-concerts, kashmir-alvida-mah-e-ramzan-chants; below usable precision and overlaps callers/childrensNights). Hospitals alone: 4-6.

### Inferences
- The best additions describe what people do (suhoor, late nights, dates, Eid preparations, lights) rather than who does it; those are distinct from existing themes, which skew toward institutions and sweets.
- Overlap with existing themes is low for every shortlisted regex (top overlap 10, interfaith with openIftars). Only suhoor/callers (9 of 44) and dates/giving (8 of 25) are notable.
- Adding the top themes lights up roughly 250 of the 608 records that have no theme today.
- A separate dates and drinks chip is workable, but drinks alone (17) is thin and half of its matches are dishes. Merged "Dates and drinks" gives 39.
- The `interfaith` flag is more accurate than any text pattern (38 flagged records have no keyword), so code should read the flag, not just text.

### Gaps
- Named drinks (jallab, qamar al-din, Rooh Afza, tamarind), fitrana as a custom, military bases, and sports accommodations beyond about 8 records are essentially absent from the data; there is nothing to light up.
- Sectarian review was by theme wording and by reading titles, not a content audit of every matched record.

## Which sources can a theme description cite?

### Takeaway
Wikipedia pages open for suhur, iftar, Laylat al-Qadr and Chaand Raat. Other hosts were not tried (the research budget went to measurement). Wikipedia is acceptable as a general explainer, but the repo's own rule is that each pin cites a page it describes, so theme blurbs can cite these and leave facts to pins.

### Cited Findings
- Suhur is "a pre-dawn meal that Muslims eat before fasting," eaten before the dawn prayer (fajr) | [Wikipedia: Suhur](https://en.wikipedia.org/wiki/Suhur)
- "Breaking the fast traditionally begins with dates and water, but the dishes served are influenced by local cultures"; "In many Muslim communities, mosques or organizations host large communal iftar meals." | [Wikipedia: Iftar](https://en.wikipedia.org/wiki/Iftar)
- Laylat al-Qadr is the night the Quran is believed to have first been sent down; the exact date is not specified but "is believed to fall on one of the odd-numbered nights during the last ten days of Ramadan"; i'tikaf is a spiritual retreat observed in those last days | [Wikipedia: Laylat al-Qadr](https://en.wikipedia.org/wiki/Laylat_al-Qadr)
- Chaand Raat is the South Asian night before Eid al-Fitr, when families look for the moon, women apply henna, and people do last shopping | [Wikipedia: Chaand Raat](https://en.wikipedia.org/wiki/Chaand_Raat)

### Inferences
- These four cover suhoor, dates, lastTenNights and eidPrep. interfaith, lateNight, newcomers, mosqueMilestones, publicLights and holidays have no general explainer opened; descriptions for those can be written from the records themselves.

### Gaps
- No general source was opened for late-night Ramadan culture, Eid school holidays, or refugees in Ramadan. Not attempted: aramcoworld.com, ich.unesco.org, npr.org. The fetch tool summarizes pages with a small model, so quotes should be rechecked against the page before publishing.
- Regexes were tested for counts today only; adding records will change them. The scratchpad scripts at /tmp/claude-0/s/550851047045/scratchpad (`load.js`, `final2.js`) reproduce every number.
