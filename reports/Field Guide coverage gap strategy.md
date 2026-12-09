# Mine Wikipedia, fill history, unlock SPARQL

The fastest way to keep growing the Field Guide is to stop adding 2020s US iftars and spend the next batches on three measured gaps: **US history before 1800, the empty 1900s and 1910s, and the 1970s and 1980s**; **18 US states that still have a single pin**; and **thin coverage in large Muslim-majority countries and the UK**. Under the current proxy, only two source families scale: English Wikipedia's search API with coordinate filters (reachable but throttled) and the regional news sites already in use. About **17 US history pins are ready to publish now** from opened Wikipedia and NPS pages, and Wikipedia geotag searches surface **roughly 100 to 300 more neutral global candidates** over several paced sessions. Everything that would multiply yield (Wikidata SPARQL, non-English Wikipedias, state encyclopedias, Chronicling America, national news agencies) is proxy-blocked, so the single highest-leverage owner decision is to allowlist **query.wikidata.org and query-next.wikidata.org**, followed by a bundle of state encyclopedias. Claims below carry one of three labels: **verified** (observed in an opened page or a live request on 2026-12-09), **computed** (counted from the repo's `milestones.ts` and `traditions.ts`), or **inferred** (reasoning not directly observed).

## The map has 920 pins, but 34% sit in the US and almost none predate 1920

**Computed:** the map holds **920 pins (345 history milestones, 575 traditions)**. The US has **312**, followed by Malaysia 75, Canada 61, Australia 37, India 35, the UK 34 and Bangladesh 24. Inside the US the mix is lopsided: **US history pins number 0 before 1800, 3 in the 1800s, 1 in the 1830s, then none until the 1920s, with only 2 in the 1970s and 1 in the 1980s, versus 38 in the 2010s and 71 in the 2020s.** Every state plus DC has at least one pin, but **18 states have exactly one** (AK, AL, AR, CT, HI, IN, KY, LA, MS, MT, ND, NV, OK, RI, SD, VT, WV, WY) and 11 more have two. Abroad, the largest Muslim-majority populations are thin relative to their size: **Indonesia 22, Egypt 17, Pakistan 13, Turkey 10, Iran 8, Nigeria 7**, with Kuwait, Oman, Bahrain and Jordan at 2 each and most of Central Asia at 1 (computed). The UK at 34 trails Canada at 61, which looks like a depth gap for a core English-speaking market (inferred).

Two depth signals matter as much as breadth. **674 of 920 pins (73%) are marked approximate** and use a city point, and **the top five source hosts supply 365 pins (40%)**: en.wikipedia.org 145, Arab News 63, The Star 59, CBC 52, The National 46, across 227 distinct hosts (computed). That concentration is a link-rot and neutrality exposure, and it also shows where new pins come cheapest.

| Rank | Gap | Measure (computed) | Why it ranks here |
|---|---|---|---|
| 1 | US history eras | 0 pre-1800, 0 in 1900s and 1910s, 1 in 1980s | Core to the US history lens; ready candidates exist |
| 2 | Single-pin US states | 18 states | Ready candidates for 7 of them |
| 3 | Large Muslim-majority countries | Indonesia 22, Pakistan 13, Turkey 10, Iran 8, Nigeria 7 | No reachable English outlet for most; Wikipedia only |
| 4 | UK and smaller English-speaking | UK 34, Ireland 5, Singapore 4, New Zealand 3 | Core audience; Wikipedia Eid venues available |
| 5 | Gulf and Central Asia | 1 to 4 per country | Reachable via The National and Khaleej Times |

## English Wikipedia search is the only reachable source that scales

**Verified:** en.wikipedia.org's API answers, and CirrusSearch with `hastemplate:Coord` returns geotagged candidates directly: **1,390 hits for Ramadan, 112 for iftar, 29 for "Eid prayer", 20 Eidgah titles**, and `generator=search` with `prop=coordinates` returned **25 geotagged tarawih pages, 23 neutral by title** ([iftar query](https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=iftar%20hastemplate:Coord&srlimit=60&srinfo=totalhits&format=json); [Eid prayer query](https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=%22Eid%20prayer%22%20hastemplate:Coord&srlimit=60&srinfo=totalhits&format=json)). The same call returns coordinates, which satisfies the coordinate rule without touching Wikidata. The constraint is throughput: **the API returned HTTP 429 after about 10 calls**, and pacing at 12 to 15 seconds with a descriptive User-Agent mostly fixed it (verified). A hit is not a pin: roughly half of neutral geotagged hits likely contain a quotable sentence tying the site to iftar, tarawih or Eid prayer (inferred, estimated from titles). Result sets also include attacks, battles and Ahmadiyya mosques such as **Baitul Futuh and Baitus Samee (Houston)**, so every run needs an exclusion filter (verified). The **List of mosques in the United States** is the best hub for thin states because it is sorted by state with founding years ([Wikipedia](https://en.wikipedia.org/wiki/List_of_mosques_in_the_United_States)).

The already reachable regional news sites remain the best source of **dated, site-specific** items: The National and The Star re-verified at 200, plus Khaleej Times, FMT, Bernama, The Daily Star, TBS News and Al Jazeera (verified for two, reported reachable for the rest). One correction to the earlier notes: **www.arabnews.com returned 200 today, while the bare arabnews.com host is blocked** (verified). Of the 63 Arab News pins, 61 already use the www form, so the 2 that use the bare host should be rewritten to www to stay checkable (computed). www.nps.gov is reachable and useful for NRHP-backed US history ([NPS Mother Mosque](https://www.nps.gov/articles/mothermosque.htm)). UNESCO ICH and the Library of Congress are reachable but low yield: UNESCO's four Ramadan-related elements are country-level, and LOC search returned 503 or a bot challenge (verified) ([UNESCO ICH 01984](https://ich.unesco.org/en/RL/iftar-eftari-iftar-iftor-and-its-socio-cultural-traditions-01984)).

| Source family | Reachable (verified) | Est. new pins | Best for |
|---|---|---|---|
| en.wikipedia.org search with coordinates | Yes, throttled | 100 to 300 over several sessions (inferred) | Global sites, Eidgahs, US mosques by state |
| Regional news already in use | Yes | Highest per hour of dated items (inferred) | Malaysia, Gulf, Bangladesh, Canada, Australia |
| www.nps.gov | Yes | Under 10 (inferred) | US history, NRHP sites |
| UNESCO ICH | Yes | Under 5 (inferred) | Country-level customs |
| LOC JSON API | Unreliable (503, challenge) | Low | Pre-1929 US newspapers |

## Opening SPARQL and a state encyclopedia bundle would unlock the most

These are decisions for the owner; nothing has been changed. All hosts below returned **proxy 403** in this session (verified). Rank reflects expected new pins per host added (inferred).

| Priority | Hosts to allow | What it unlocks |
|---|---|---|
| 1 | query.wikidata.org, query-next.wikidata.org | Systematic queries for every eidgah, musalla and mosque with coordinates; also re-enables the repo's existing `import-wikidata-history.ts`, which targets query-next |
| 2 | encyclopediaofarkansas.net, mississippiencyclopedia.org, wvencyclopedia.org, history.nd.gov, kshs.org, oregonencyclopedia.org, wyohistory.org, ncpedia.org, tshaonline.org, georgiaencyclopedia.org | Dated history for the 18 single-pin states; georgiaencyclopedia.org also sources the existing Bilali Muhammad pin, which cannot be re-checked today |
| 3 | pluralism.org, theclio.com, indyencyclopedia.org, www.hmdb.org | Early American mosques and markers, including Michigan City, Indiana |
| 4 | chroniclingamerica.loc.gov | Dated 1870 to 1925 "Ramazan" and "Ramadan" mentions with US datelines |
| 5 | ms.wikipedia.org, id.wikipedia.org, tr.wikipedia.org | Bazaar, takjil and Ramazan tent sites in Malaysia, Indonesia and Turkey; quotes would need translation |
| 6 | mapservices.nps.gov, npgallery.nps.gov | Re-enables the repo's `import-nrhp.ts` |
| 7 | gulfnews.com, www.dailysabah.com, www.pna.gov.ph, www.bssnews.net, www.premiumtimesng.com | Dated items for the Gulf, Turkey, Philippines, Bangladesh, Nigeria |

If the owner approves only one change, priority 1 gives the largest systematic gain; if the goal is the US history lens specifically, priority 2 matters more (inferred).

## Next batch: 17 history pins now, then paced Wikipedia mining

**Batch A, publish now (about 17 pins, US history).** Each was opened in this session and none appears in the current data files (computed by name search). Items marked verbatim had exact text pulled; items marked summary need the author to re-copy the exact sentence before publishing.

| Year | Pin | Place | Quote status | Source |
|---|---|---|---|---|
| 1731 | Ayuba Suleiman Diallo prays in the woods; owner sets aside a prayer area | Kent Island, MD (coords still needed) | Verbatim | [Wikipedia](https://en.wikipedia.org/wiki/Ayuba_Suleiman_Diallo) |
| 1700s | Enslaved Muslims at Mount Vernon | Mount Vernon, VA | Verbatim | [Islam in Virginia](https://en.wikipedia.org/wiki/Islam_in_Virginia) |
| 1788 | Abdulrahman Ibrahim Ibn Sori enslaved in Natchez | Natchez, MS (city point) | Summary | [Wikipedia](https://en.wikipedia.org/wiki/Abdulrahman_Ibrahim_Ibn_Sori) |
| 1913 | Moorish Science Temple founded | Newark, NJ | Verbatim | [Wikipedia](https://en.wikipedia.org/wiki/Moorish_Science_Temple_of_America) |
| 1915 | Albanian Muslims found likely first American mosque | Biddeford, ME (approximate) | Summary | [Islam in the United States](https://en.wikipedia.org/wiki/Islam_in_the_United_States) |
| 1935 | Hi Jolly monument dedicated | Quartzsite, AZ (city point) | Summary | [Wikipedia](https://en.wikipedia.org/wiki/Hi_Jolly) |
| 1937 | Shangri La built, holding 2,500 pieces of Islamic art | Honolulu, HI | Verbatim | [Islam in Hawaii](https://en.wikipedia.org/wiki/Islam_in_Hawaii) |
| 1948 | First Muslim National Cemetery | Cedar Rapids, IA (city point) | Verbatim | [NPS](https://www.nps.gov/articles/mothermosque.htm) |
| 1975 | Masjid As-Sabur, oldest mosque in Las Vegas | Las Vegas, NV | Verbatim | [Wikipedia](https://en.wikipedia.org/wiki/Masjid_As-Sabur) |
| 1981 | ISNA mosque completed | Plainfield, IN (approximate) | Summary | [Wikipedia](https://en.wikipedia.org/wiki/Islamic_Society_of_North_America) |
| 1982 | Islamic Community Center of Phoenix founded | Phoenix, AZ | Verbatim | [Wikipedia](https://en.wikipedia.org/wiki/Islamic_Community_Center_of_Phoenix) |
| 1983 | All Dulles Area Muslim Society | Sterling, VA | Verbatim | [Wikipedia](https://en.wikipedia.org/wiki/All_Dulles_Area_Muslim_Society) |
| 1992 | First national American Muslim women's organization | Fairfax, VA | Verbatim | [Islam in Virginia](https://en.wikipedia.org/wiki/Islam_in_Virginia) |
| 1993 | Islamic Center of Connecticut | Windsor, CT | Verbatim | [Wikipedia](https://en.wikipedia.org/wiki/Islamic_Center_of_Connecticut) |
| 2009 | Hawaii designates Islam Day | Honolulu, HI | Verbatim | [Islam in Hawaii](https://en.wikipedia.org/wiki/Islam_in_Hawaii) |
| 2010 | First purpose-built mosque in Alaska | Anchorage, AK | Summary | [Wikipedia](https://en.wikipedia.org/wiki/Islamic_Community_Center_of_Anchorage_Alaska) |
| 2016 | Muhammad Ali Janazah prayer at Freedom Hall | Louisville, KY | Verbatim | [Muhammad Ali](https://en.wikipedia.org/wiki/Muhammad_Ali) |

This batch fills the pre-1800, 1910s, 1930s to 1940s and 1970s to 1980s holes and adds a second pin in seven single-pin states, **AK, CT, HI, IN, KY, MS and NV** (computed against the gap table). Neutrality guardrails apply: quote only the founding sentence for Phoenix (the article also covers vandalism and a protest), skip ADAMS's Gaza paragraph, skip the head-of-state sentence after the Freedom Hall line, and frame Hi Jolly without governor-centric language (verified in the notes). Most of these are Muslim American history rather than Ramadan-specific, which matches existing history pins like the Mother Mosque but is weaker for a Ramadan guide (inferred). Two small depth fixes ride along: add the verbatim **"end of Ramadan iftar meal as having 700 attendees"** (2001) to the existing Manoa pin, and **do not use** the Islam in Virginia claim of a 1809 Monticello iftar, which conflicts with the existing, Monticello-sourced 1805 White House sunset dinner ([Monticello](https://www.monticello.org/encyclopedia/tunisian-envoy)).

**Batch B, next two to three sessions (target 40 to 60 pins, global).** Run paced Wikipedia geotag queries and keep only pages with a sentence naming iftar, tarawih or Eid prayer at the site. Candidates surfaced by the verified searches and absent from the current data (computed by name search, quotes not yet confirmed) include Reykjavík Mosque, Meskel Square (Addis Ababa), Polo Ground (Karachi), Roundwood Park (London), Canterbury Park (Sydney), Angel Stadium (Anaheim), Msheireb Downtown Doha, Islamic Center of Passaic County, Sidi Bishr Mosque (Alexandria), Qatar State Mosque, Baiturrahman Grand Mosque (Banda Aceh), Grand Mosque of Kuwait, Masjid Kampong Holland (Singapore), Yaroslavl Cathedral Mosque, and the Kushtia Central, Faridpur Central and Shah-i-Hamdan Eidgahs. Next, add queries for "Ramadan tent", "Ramadan bazaar", "Chaand Raat", "Eid fair" and "musalla", and walk the US mosque list for the remaining single-pin states (leads: Homewood AL 1996, Little Rock AR 1996 if distinct from the existing Madina Institute pin, Altoona WI 1991, Fort Wayne IN 2015), using city points where no site coordinates exist.

**Batch C, ongoing (dated items).** Use the reachable news sites for the Gulf (The National, Khaleej Times), Malaysia (The Star, Bernama, FMT) and Bangladesh (The Daily Star, TBS News), and prefer items naming a specific site and date. Turkey, Indonesia, Pakistan, Nigeria and the Philippines have no reachable English outlet in the tested set, so their growth depends on Wikipedia until the owner allowlists hosts (verified reachability; inferred consequence).

## Conclusion

The binding constraint is no longer the rules but the network: the sourcing rules are satisfiable at scale through English Wikipedia alone, and what limits yield is throttling plus a proxy that blocks every structured or local source. That makes the work two-track. Without any allowlist change, a disciplined loop of paced Wikipedia queries plus the ready history batch should move the map toward 1,000 pins while shifting its weight from recent US iftars toward early history and underrepresented countries. With one allowlist decision on Wikidata SPARQL, the project's own dormant import script becomes usable and gap-filling turns from search into query.

Two risks deserve attention before the next push. Concentration means a few hosts could break hundreds of pins at once, and some existing sources, such as the Georgia Encyclopedia, can no longer be re-checked from this environment, so periodic link checks should run from somewhere with broader access. And a pin count can rise while relevance to Ramadan falls; the history batch is valuable for the US lens, but future batches should favor sites with an explicit iftar, tarawih or Eid sentence.
