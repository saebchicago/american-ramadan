# Ship eleven themes and eleven pins after deadline

**Yes, the atlas can add both, but on different clocks.** Themes are ready now because they are measured on the repo's own data: 11 candidate themes would newly light about 253 of the 608 records that no theme lights today (447 of 1,055 are lit by the current 15). Pins are not: only 16 pin candidates passed the page-opened bar (8 US, 7 abroad, plus a held Columbus item); 11 are ship-ready after a live recheck, 1 is low priority (Dayton Al Huda), 3 are held (conflict or contested) plus Yemen, and 1 (Ross) looks like a duplicate. The pin target of 15 to 25 per brief was missed in both notes because many hosts were unreachable, so nothing was padded. Recommendation: ship nothing today, since the owner's submission deadline is Dec 13, 2026, 11:59 PM EST. After the deadline, ship themes first (a code and regex change, no new sourcing), then the 11 pins in two small batches, and leave a visible hold list for the owner's neutrality call. Evidence labels: confirmed (page opened and quoted), summary wording (WebFetch paraphrase, needs live recheck), lead (unopened). **Every quote here came from WebFetch, which returns a model summary, so each quote needs a live recheck before shipping.** Scope rules applied: no Ahmadiyya sources, no Eventbrite, no minors' names, coordinates from Wikipedia only, and the words verified, certified, approved and safe stay out of product copy.

## Eight themes are ready, three need a code or wording fix

Counts were measured with the same text construction as `ATLAS_PINS` and reproduced the 15 existing theme counts (confirmed, repo data, not web sources). Overlap with existing themes is low (top overlap 10), so new chips mostly describe what people do, not who does it. Theme blurbs can cite Wikipedia explainers that were opened for [suhur](https://en.wikipedia.org/wiki/Suhur), [iftar](https://en.wikipedia.org/wiki/Iftar), [Laylat al-Qadr](https://en.wikipedia.org/wiki/Laylat_al-Qadr) and [Chaand Raat](https://en.wikipedia.org/wiki/Chaand_Raat) (summary wording); the other themes have no explainer opened, so describe them from the records.

| Order | Theme (chip wording) | Records | Newly lit | Est. false positives | Status |
|---|---|---|---|---|---|
| 1 | Ramadan nights (lateNight) | 43 | 28 | about 4 | Ship; drop "overnight" shelter and Eid-eve hits |
| 2 | Suhoor | 44 | 24 | about 12 caller records where suhoor is only the reason for the call | Ship; those are real mentions but overlap callers (9) |
| 3 | Dates and drinks (merge) | 39 union (25 + 17) | 13 + 13 | about 4 of 25; about half of drinks hits are dishes | Ship merged; drinks alone is thin |
| 4 | Eid preparations (henna, Chaand Raat, gifts) | 30 | 19 | about 5 | Ship |
| 5 | Ramadan lights, modern displays | 18 | 12 | about 4 | Ship; keep separate from lanterns (overlap 1) |
| 6 | Last ten nights | 14 | 11 | about 3 | Ship; word Laylat al-Qadr as differing by tradition ([Night of Power](https://en.wikipedia.org/wiki/Night_of_Power)); data is thin, so sourcing opportunity |
| 7 | Mosque milestones | 34 | 29 | about 5 | Ship; mostly history layer |
| 8 | Eid as a holiday | 16 | 6 | about 2 | Ship; overlaps schools (6), distinct civic story |
| 9 | Shared tables across faiths (interfaith) | about 131 | 69 by regex | 38 flagged records have no keyword | Needs code: read the `interfaith` flag (93) plus traditions regex (38); `AtlasPin` has no flag field |
| 10 | Newcomers (refugees, converts) | 21 | 14 | about 3 | Hold for owner call: refugee framing can read as an immigration-politics topic (inference) |
| 11 | Fasting at work or in sport | 20 | 11 | about 6 | Hold; weakest precision, needs tighter regex |

Below the chip threshold or recommended against: fastingHours (9 records) records which clock a community chose, so a chip could imply one ruling is right; institutions (17, about 12 after trimming) include denial-of-religious-meal prison cases and need neutral wording ("prisons and hospitals"); graves (10, about 6 true) risks sectarian objection and a shrines chip is not recommended; women (10, about 6 real), kitchens (13, newly lit 4) and zakat al-fitr (1 record) are too thin or redundant. Named drinks (jallab, qamar al-din, Rooh Afza, tamarind) matched nothing, so that is a data gap, not just a theme gap. Regex counts are as of today and change when pins are added.

## Eleven pins are ship-ready after a live recheck

All coordinates are Wikipedia page coordinates (city points) and were read for these entries; confirm each against the live infobox before commit. "Flag" lists what to fix before shipping.

| Pin | Place | Source (opened) | Suggested theme | Flag |
|---|---|---|---|---|
| Strangers welcomed to iftar | Mombasa, Kenya | [Al Jazeera World 2015](http://www.aljazeera.com/programmes/aljazeeraworld/2015/07/ramadan-kenya-150701073016651.html) | openIftars | One man's account, so word it that way; omit his name |
| Almsgiving and drumming | Stone Town, Zanzibar, Tanzania | [The World](https://theworld.org/stories/2017/03/10/breaking-fast-zanzibar) | giving | Originates from a 2009 PRI piece, so date it as reported then; do not label a suhoor caller |
| Door-to-door Ramadan singing | Tashkent, Uzbekistan | [RFE/RL](https://www.rferl.org/a/central-asia-ramadan-caroling/25045245.html) | childrensNights | Article date not captured (looks circa 2012) |
| Street handouts before iftar | Dakar, Senegal | [Al Jazeera 2025](https://www.aljazeera.com/features/longform/2025/3/28/ramadan-in-colour-how-muslims-in-africa-celebrate-the-holy-month-and-eid) | giving | Fetch paraphrased "Dakar"; the quoted caption says neighborhoods across Senegal. Confirm city in live text |
| Ramadan songs, Issyk-Kul | Issyk-Kul region, Kyrgyzstan | same RFE/RL article | childrensNights | Region only, no coordinates read; quote is summary wording |
| Dayton Mercy Society interfaith iftar | Miamisburg, Ohio | [WOSU 2026](https://www.wosu.org/2026-03-19/an-interfaith-iftar-brings-ohioans-of-different-faiths-together-for-ramadan) | openIftars | Confirm city on page |
| Halal markets as gathering places | Overland Park, Kansas | [KCUR 2024](https://www.kcur.org/arts-life/2024-04-03/kansas-city-halal-markets-offer-muslims-a-space-to-gather-and-feast-during-ramadan) | markets | Second market named is in Missouri |
| Eid crowd at Speedway Village | Lincoln, Nebraska | [Nebraska Public Media 2023](https://nebraskapublicmedia.org/en/news/news-articles/thousands-in-lincoln-celebrate-eid-al-fitr-end-of-ramadan-fasting/) | eidPrayers | "About 2,000" and speaker name from snippet; recheck |
| Eid gathering at Dar al Islam | Abiquiu, New Mexico | [KUNM 2022](https://www.kunm.org/local-news/2022-05-05/muslims-from-near-and-far-come-together-for-eid-in-abiquiu) | eidPrayers | The opened quote contains a banned product word, so use another quote or paraphrase; Afghan refugee detail is snippet only, drop unless confirmed |
| Veterans group and IRUSA iftar, 2018 | Arlington, Virginia | [Patch](https://patch.com/virginia/arlington-va/islamic-relief-usa-partners-veterans-organization-iftar) | giving or openIftars | Quote is about partnership, not the meal; caption rests on summary |
| Lafayette parents ask for school accommodations, 2022 | Lafayette, Louisiana | [PBS NewsHour](https://www.pbs.org/newshour/nation/with-start-of-ramadan-muslim-students-in-lousiana-want-better-accommodations-in-schools) | schools | Only Louisiana item; a request to a state agency could read as contested, so owner glance; check name spelling and place |

Dayton Al Huda Mosque ([WOSU 2023](https://www.wosu.org/2023-04-19/muslims-in-dayton-observe-ramadan-a-period-of-reflection-and-renewal)) was opened but is a weak, low-priority fit with an ambiguous city (Dayton or Bellbrook). Tashkent and the Zanzibar and Kenya pins are the strongest on named place, first-hand quote and coordinates in hand. The best geographic gains are Louisiana, New Mexico, Kansas and Senegal, which had 0 to 2 records.

## Four items are held and one is a likely duplicate

| Item | Reason | Decision owner |
|---|---|---|
| Columbus, Ohio city council cancels annual Ramadan event ([WOSU 2024](https://www.wosu.org/politics-government/2024-03-19/columbus-city-council-cancels-annual-ramadan-event-after-muslim-group-denied-support)) | Politically contested, tied to Gaza-war context; recommend skip | Owner neutrality call |
| Kaya, Burkina Faso, sector chief feeds displaced neighbors ([Al Jazeera 2020](https://www.aljazeera.com/features/2020/5/3/covid-19-changed-everything-ramadan-for-idps-in-burkina-faso)) | Armed-conflict displacement setting; custom itself (hosting, zakat) not contested; coordinates not read; quote is summary wording | Owner neutrality call |
| N'Djamena, Chad, UAE aid parcels ([The National 2025](https://www.thenationalnews.com/news/uae/2025/03/30/uae-sent-5000-food-packages-for-sudanese-refugees-in-chad-during-ramadan/)) | Foreign state aid tied to the Sudan war, not a local custom; no verbatim quote | Recommend do not ship |
| Yemen semar, Taiz ([Al Jazeera 2017](https://www.aljazeera.com/features/2017/6/14/a-recollection-of-yemens-ramadan-spirit)) | Conflict setting and the place is inferred from a memoir | Owner neutrality call |
| Ross, North Dakota, homesteader mosque 1929 ([Wikipedia](https://en.wikipedia.org/wiki/Assyrian_Muslim_Cemetery)) | The earlier report lists Ross as already on the map, so run a duplicate check first; neither page mentions Ramadan, and "first mosque" claims are disputed, so never use "first" | Dedupe, then owner |

Strongest unopened leads, to retry once hosts are reachable (all lead, none counted): Georgetown, Guyana National Ramadan Village (first held 2024; coordinates 6.80111, -58.15500 from [Wikipedia](https://en.wikipedia.org/wiki/Georgetown,_Guyana); would support a possible "public Ramadan villages" theme), Oklahoma Senate interfaith iftar, Portland "first U.S. Open Iftar" (NPR returned 503; a "first" claim needs a second source), Milwaukee and Oak Creek MATC iftars, Bennington College iftar (coordinates ready from [Wikipedia](https://en.wikipedia.org/wiki/Bennington,_Vermont)), Muscat Qaranqasho and Zanzibar Forodhani market. Zero confirmed records remain for Oklahoma, Nevada, Indiana, Wisconsin, Alabama, Maine, Montana, Wyoming, Arkansas, West Virginia, South Carolina, Rhode Island and South Dakota, and for most of the Sahel, Central Asia, Caucasus and Caribbean. Excluded by rule: Eventbrite listings, Ahmadiyya sites (Masroor Mosque, Suriname source at alhakam.org), and a Des Moines iftar founded by a minor. The earlier shortlist (Salih Bilali, Durbar, UNESCO iftar, Umayyad Mosque timekeeping) stays a separate first wave with its own checks; its UNESCO and Wikipedia items were opened, the rest were search-only, and that report's verified label maps to confirmed here ([UNESCO 01984](https://ich.unesco.org/en/RL/01984)).

## Post-deadline sequence, with at most one low-risk pre-deadline item

| Step | When | What | Gate |
|---|---|---|---|
| 0 | Today, Dec 13 | Ship nothing by default. Optional single item: Mombasa iftar pin, only if its quote is rechecked on the live page and coordinates read from the live Wikipedia infobox before 11:59 PM EST | Skip if either check is not done today |
| 1 | Day 1 to 2 after | Themes 1 to 8 (nights, suhoor, dates and drinks, Eid preparations, lights, last ten nights, mosque milestones, Eid as a holiday), after reading each match list once more and fixing the listed false positives | Counts re-run on the live data |
| 2 | Week 1 | Pin batch A: Mombasa, Stone Town, Tashkent, Overland Park, Miamisburg, Arlington | Live quote recheck per pin, coordinates from live Wikipedia |
| 3 | Week 1 to 2 | Pin batch B: Dakar (city confirmed), Lincoln, Abiquiu (quote fixed), Lafayette (owner glance), Issyk-Kul (coordinates read) | Same gate, plus flag fixes |
| 4 | After code change | Interfaith theme via flag field; then newcomers and fasting-at-work only after owner call and regex tightening | Owner decision |
| 5 | Parallel | Retry unreachable hosts or ask the owner to allow them (oksenate.gov, dpi.gov.gy, kaieteurnewsonline.com, timesofoman.com, globalvoices.org, vtdigger.org, matc.edu, NPR) | Turns 3 to 5 leads into confirmed pins (inference) |

## Conclusion

The map's gap is not theme count but theme choice: the eight ready themes describe shared practice (nights, suhoor, dates, Eid preparation, lights) and would light roughly a quarter of the records that currently have no chip, with no new sourcing. Pins are the slower lever, because source reachability, not topic supply, capped the research, so unblocking a short list of hosts is worth more than another search pass. Every item above, themes and pins, rests on WebFetch summaries and unchecked live pages, which is why nothing should go out today.
