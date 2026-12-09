# Reachable, citable source families for new Ramadan and Eid site pins

Method note (applies to every section). All reachability results below come from curl through the session's agent proxy on 2026-12-09. A first parallel pass returned many "000" codes because too many connections were open at once, so the unresolved hosts were rechecked once at 4-way concurrency while recording the proxy CONNECT status (`%{http_connect}`). "Proxy 403" means the agent proxy refused to open a tunnel to that host, which is a session network policy decision and not the site's choice. The proxy's own message was "this session's network settings don't allow this host." Codes are labeled **verified** (observed in this session) or **inferred** (reasoning, not observed).

## Ranked summary (read this first)

| Rank | Source family | Reachability (verified) | Est. new neutral site pins | Dates printed? | Reuse risk | Neutrality risk |
|---|---|---|---|---|---|---|
| 1 | en.wikipedia.org search API (CirrusSearch with `hastemplate:Coord`, `generator=search` + `prop=coordinates`) | 200, but hit 429 after about 10 calls in a few minutes | 100 to 300 over several throttled sessions (inferred) | Usually no event date; article text describes recurring practice | Low (CC BY-SA, quote short excerpts with link) | Medium: results include bombings and attacks; must filter |
| 2 | en.wikipedia.org categories (Category:Ramadan, Ramadan by country, Eidgah pages) | 200 | 30 to 60 (inferred) | Mostly no | Low | Low to medium (Category:Ramadan mixes festivals with attacks and offensives) |
| 3 | Already reachable regional news (thenationalnews, khaleejtimes, thestar.com.my, bernama, freemalaysiatoday, thedailystar.net, tbsnews.net, aljazeera, plus listed US local outlets) | Reachable per brief; thenationalnews.com and thestar.com.my 200 re-verified | Highest per-hour yield of dated, site-specific items (inferred) | Yes | Medium (copyright: quote briefly) | Medium (filter politics, war framing) |
| 4 | UNESCO Intangible Cultural Heritage (ich.unesco.org) | 200 | Under 5 site pins; elements are mostly country-level | Inscription year printed | Low to medium (text citable; photos copyrighted) | Low |
| 5 | Library of Congress (www.loc.gov JSON API, incl. Chronicling America collection) | Root and `/collections/?fo=json` 200; search query returned 503 after 45 s | Low and slow; mostly historical US mentions (inferred) | Yes (newspaper dates) | Low (public domain for pre-1929 papers) | Low to medium (old papers use dated framing) |
| 6 | US National Archives (www.archives.gov) | 200 | Very low (inferred) | Varies | Low | Low |
| 7 | Wikidata (www.wikidata.org API) | 200 on first call, then 429 | Coordinates source only, not a pin source | n/a | CC0 | n/a |
| Blocked | query.wikidata.org, all non-English Wikipedias tested, Wikivoyage, Commons, all national news agencies tested, almost all Gulf, Turkish, Pakistani, Bangladeshi, African, Southeast Asian outlets tested, all US state encyclopedias tested, Pluralism Project, Atlas Obscura, HMDB, Smithsonian, OpenStreetMap services | Proxy 403 | 0 until allowlisted | | | |

Bottom line (inferred): with the current allowlist, English Wikipedia search plus the already reachable regional news sites are the only source families that can deliver pins "at scale." Everything else that would add scale (query.wikidata.org SPARQL, ms/id/tr/ar/ur/bn/fr Wikipedias, national news agencies, Gulf and Turkish dailies) is proxy-blocked and would need the user to allow those hosts.

## Which Wikimedia-family resources can be mined systematically, and is query.wikidata.org reachable?

### Takeaway
English Wikipedia's API is reachable and is the best systematic miner (category listings and CirrusSearch with coordinate filters), but it rate-limits the shared egress quickly. query.wikidata.org, Commons, Wikivoyage and every non-English Wikipedia tested are proxy-blocked; www.wikidata.org's API is reachable but returns 429 after one or two calls.

### Cited Findings
- **Verified reachable:** `https://en.wikipedia.org/wiki/Category:Ramadan` returned 200. The category API listed 69 members, including pin-friendly topics (Chawkbazar Iftar Market, Zakaria Street, Sarajevo Ramadan Festival, Historic Jeddah Festival, Ramadan bazaar, Ramadan tent, Iftar Cannon, Garangao, Durbar festival) and also items to exclude (26 June 2015 Islamist attacks, Ramadan Offensive (2003), Ramadan Offensive (2006), Wilaya of Relizane massacres of 30 December 1997, Pakistan International Airlines Flight 8303). [API query](https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=Category:Ramadan&cmlimit=500&format=json)
- **Verified:** Category:Ramadan by country has 15 country articles (Afghanistan, Australia, Canada, France, India, Iran, Malaysia, Maldives, Nigeria, Pakistan, Russia, Turkey, UAE, UK, United States). These are hub pages whose internal links lead to site articles. [API query](https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=Category:Ramadan_by_country&cmlimit=500&format=json)
- **Verified:** CirrusSearch `Ramadan hastemplate:Coord` reported 1,390 total hits; the first 50 mixed mosques and places (Green Lane Masjid, East Plano Islamic Center, Lakemba Mosque, Grand Mosque of Kuwait, Baiturrahman Grand Mosque, Masjid Hamza, Geylang, Zakaria Street) with attack and battle articles (June 2017 Herat mosque bombing, Battle of Badr, 2016 Minneapolis shooting). [API query](https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=Ramadan%20hastemplate:Coord&srlimit=50&srinfo=totalhits&format=json)
- **Verified:** `iftar hastemplate:Coord` reported 112 hits, including Chowk Bazaar, Mosque Road, All Dulles Area Muslim Society, Islamic Center of Passaic County, Islamic Association of North Texas, Midnight Sun Mosque, Reykjavík Mosque, Kyiv Islamic Cultural Center, Edinburgh Central Mosque, Meskel Square, Topkapı Palace, Eyüp Sultan Mosque, Mount Diablo Unitarian Universalist Church, Rose City Book Pub. Note: the same result set also contained "Baitul Futuh Mosque" and "Baitus Samee Mosque (Houston)", which are Ahmadiyya sites and must be excluded. [API query](https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=iftar%20hastemplate:Coord&srlimit=60&srinfo=totalhits&format=json)
- **Verified:** `"Eid prayer" hastemplate:Coord` reported 29 hits, including Sholakia, Dhanmondi Shahi Eidgah, Polo Ground (Karachi), Islamic Center of Southern California, Msheireb Downtown Doha, Roundwood Park, Canterbury Park, Angel Stadium, Masjid Kampong Holland. [API query](https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=%22Eid%20prayer%22%20hastemplate:Coord&srlimit=60&srinfo=totalhits&format=json)
- **Verified:** `intitle:Eidgah` returned 20 titles, including Shahi Eidgah, Sylhet Shahi Eidgah, National Eidgah, Kushtia Central Eidgah, Faridpur Central Eidgah, Eidgah Shah-i-Hamdan, Gor-E-Shahid Eidgah Maidan, Kheri Eidgah (some are roads, schools or constituencies to discard). [API query](https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=intitle:Eidgah&srlimit=100&srinfo=totalhits&format=json)
- **Verified:** `generator=search` with `prop=coordinates` for `tarawih` returned 239 pages, 25 geotagged, 23 neutral by title (e.g., Taipei Grand Mosque, Qatar State Mosque, Hırka-i Şerif Mosque, Green Lane Masjid, Islamic Center of Southern California, Sidi Bishr Mosque, Yaroslavl Cathedral Mosque, several Algerian zawiyas). For `"Eid al-Fitr" prayers congregation`, 82 pages, 17 geotagged (e.g., Lakemba Mosque, Taipei Grand Mosque, Ottawa Mosque, Al Noor Mosque Christchurch, Albanian Mosque Carlton North, Midnight Sun Mosque, Eidgah Shah-i-Hamdan). [tarawih query](https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=tarawih&gsrlimit=500&prop=coordinates&colimit=500&format=json&formatversion=2)
- **Verified rate limit:** after roughly 10 enwiki API calls spaced 1 to 12 seconds apart, en.wikipedia.org began returning HTTP 429 ("You are making too many requests to the API"). www.wikidata.org's `wbsearchentities` returned 429 on its second call. The same throttle message points to [Wikimedia API rate limit guidance](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits) (not fetched; host not tested).
- **Verified blocked (proxy 403):** query.wikidata.org (SPARQL), commons.wikimedia.org, en.wikivoyage.org, ms.wikipedia.org, id.wikipedia.org, tr.wikipedia.org, ar.wikipedia.org, ur.wikipedia.org, bn.wikipedia.org, fr.wikipedia.org.

### Inferences
- Wikipedia search hits are not themselves Ramadan pins: a hit means the word appears in the article. Each candidate still needs a verbatim sentence tying the site to a Ramadan or Eid practice (e.g., "hosts iftar," "Eid prayers are held at"). From the samples, roughly half of neutral geotagged hits likely contain a usable site-specific sentence; many hits mention Ramadan only in passing (cities like Jakarta, Kairouan, Surakarta).
- Rough yield across iftar (112), Eid prayer (29), tarawih (25 geotagged), Eidgah titles (about 12 real sites), Ramadan coord (1,390, mostly incidental), plus "Ramadan tent," "Ramadan bazaar," "Iftar Cannon," "Eid fair," "Chaand Raat," "musalla" queries: an estimated 100 to 300 new, neutral, quotable pins after de-duplication against the existing map, gated by throttling to a handful of calls per minute.
- Coordinates can be taken straight from enwiki `prop=coordinates` (allowed by project rules), so Wikidata's 429s matter less.
- Ahmadiyya sites appear in iftar and Eid searches (Baitul Futuh, Baitus Samee, Nasir Mosque Gothenburg, Mahdi Mosque Hurtigheim are commonly Ahmadiyya; verify per page) and need an explicit exclusion filter.
- Non-English Wikipedias would be the largest untapped family for Malaysia, Indonesia, Turkey and Bangladesh custom articles (bubur lambuk sites, takjil markets, Ramazan çadırı) but are blocked; enwiki `langlinks` can at least identify which enwiki pages have ms/id/tr counterparts.

### Gaps
- SPARQL queries for eidgahs or musallas with P625 could not be tested (query.wikidata.org blocked). Wikidata QIDs for "eidgah" and "musalla" classes were not retrieved because of 429s.
- Wikivoyage's "Ramadan" travel topic and Commons categories (e.g., Iftar in X) could not be read.
- The percentage of hits that contain a quotable site-specific sentence was estimated from titles, not measured page by page.

## Which official or academic sources are open and citable?

### Takeaway
UNESCO ICH and the Library of Congress are reachable, but neither yields many site pins: UNESCO's Ramadan-related elements are national or regional, and LOC search is slow (503 after 45 s). The Pluralism Project, Smithsonian, Atlas Obscura, HMDB and every state humanities encyclopedia tested are proxy-blocked.

### Cited Findings
- **Verified:** UNESCO element 01984, "Iftar/Eftari/Iftar/Iftor and its socio-cultural traditions," submitted by Azerbaijan, Iran, Türkiye and Uzbekistan, was "Inscribed in 2023 (18.COM) on the Representative List of the Intangible Cultural Heritage of Humanity." It says Iftar "is observed by Muslims at sunset in the month of Ramadan" and "for communities, it often takes the form of gatherings or meals." No specific sites are named in the summary. [UNESCO ICH 01984](https://ich.unesco.org/en/RL/iftar-eftari-iftar-iftor-and-its-socio-cultural-traditions-01984)
- **Verified:** A UNESCO ICH full-text search for "ramadan" returned four elements: Shuwalid festival (01845), Iftar (01984), "Al-Muhaibis: social practices and traditions associated with it" (02244), and "The Diwaniya, a unifying cultural practice in Kuwait" (02281). [ICH search](https://ich.unesco.org/en/lists?text=ramadan&multinational=3&display1=inscriptionID#tabs)
- **Verified caution:** the ICH URL slug is ignored; the ID number decides the page. `.../iftar-and-its-socio-cultural-traditions-01979` actually served a 2023 traditional irrigation element. Always cite the ID that the ICH search returns. [mis-slugged URL](https://ich.unesco.org/en/RL/iftar-and-its-socio-cultural-traditions-01979)
- **Verified:** www.loc.gov root returned 200 and `https://www.loc.gov/collections/?fo=json` returned 200, but `https://www.loc.gov/collections/chronicling-america/?q=ramadan&fo=json` returned 503 after 45 seconds, and a `/search/?q=ramadan+iftar&fo=json` call timed out at 30 seconds. [LOC collections JSON](https://www.loc.gov/collections/?fo=json)
- **Verified:** chroniclingamerica.loc.gov (legacy host) is proxy-blocked; www.archives.gov returned 200; www.nps.gov returned 302 (reachable, redirect).
- **Verified blocked (proxy 403):** pluralism.org, www.si.edu, www.atlasobscura.com, www.hmdb.org, whc.unesco.org, encyclopediaofarkansas.net, www.ncpedia.org, www.tshaonline.org (Handbook of Texas), encyclopediaofalabama.org, www.mnopedia.org, www.historylink.org, www.georgiaencyclopedia.org, www.encyclopediavirginia.org, www.encyclopedia.chicagohistory.org, www.clevelandhistorical.org.

### Inferences
- UNESCO: Shuwalid is tied to Harar, Ethiopia (inferred from general knowledge; verify on the element page) and could support one city-level pin if Harar's coordinates come from Wikipedia; the others are country-level. Total UNESCO yield is likely under 5 site pins.
- LOC Chronicling America could surface historical US pins (e.g., early 20th century Syrian or Turkish community observances) with printed dates and public domain text, but the API's slowness makes it a low-volume, high-effort source unless the 503s are transient. Retry off-peak with tiny page sizes (`c=5`, `at=results`).
- The state encyclopedias (NCpedia, Handbook of Texas, MNopedia, HistoryLink) would be strong for historical US mosque pins but contribute nothing until allowlisted.

### Gaps
- Whether the LOC 503 is transient or persistent was not established (one attempt per endpoint, by design).
- The catalog.archives.gov API host was not tested.

## Which English-language national news agencies are reachable and searchable?

### Takeaway
Only Bernama (reported reachable in the brief) is usable. Every other agency tested is proxy-blocked.

### Cited Findings
- **Verified blocked (proxy 403):** www.aa.com.tr (Anadolu), www.wam.ae (WAM), www.spa.gov.sa (SPA), www.kuna.net.kw (KUNA), www.bna.bh (BNA), omannews.gov.om (ONA), petra.gov.jo (Petra), www.qna.org.qa (QNA), www.app.com.pk (APP), www.bssnews.net (BSS), www.pna.gov.ph (PNA), english.news.cn (Xinhua), en.yna.co.kr (Yonhap), english.kyodonews.net (Kyodo), www.aninews.in (ANI), www.ptinews.com (PTI), www.trtworld.com.
- **From brief, not retested:** www.bernama.com reachable.

### Inferences
- Bernama is the single agency route; its Ramadan bazaar, mosque iftar and Hari Raya open house coverage is typically dated and site-specific (inferred from prior project use). Search via the site's own search page or Google-style `site:` queries are not available here; browse by its English "General" section.
- PNA, BSS and APP would be strong for the Philippines, Bangladesh and Pakistan respectively, and are government outlets with permissive reuse, but are blocked.

### Gaps
- No agency RSS or sitemap could be tested because all hosts except Bernama were refused.

## Which city or regional English outlets in the thinnest countries are reachable?

### Takeaway
None of the newly tested regional outlets are reachable. The usable set remains the already known list (The National, Khaleej Times, The Star, FMT, Bernama, The Daily Star, TBS News, Al Jazeera, plus the US local outlets).

### Cited Findings
- **Verified reachable (re-confirmed 200):** www.thenationalnews.com, www.thestar.com.my.
- **Verified blocked (proxy 403):** gulfnews.com, timesofoman.com, www.timesofoman.com, timeskuwait.com, jordantimes.com, www.dailysabah.com, www.hurriyetdailynews.com, newsinfo.inquirer.net (Philippine Daily Inquirer; note the brief's reachable "inquirer.com" is the Philadelphia Inquirer), www.rappler.com, www.bangkokpost.com, www.dhakatribune.com, tribune.com.pk, www.thenews.com.pk, www.premiumtimesng.com, punchng.com, www.dailymaverick.co.za, iol.co.za, www.thecitizen.co.tz, www.gulf-times.com, www.peninsulaqatar.com, www.omanobserver.om, www.saudigazette.com.sa, www.newagebd.net, en.tempo.co, www.tempo.co, www.thejakartapost.com, www.scmp.com, www.thestandard.com.hk, www.newsweek.com.
- **Verified blocked during this session:** arabnews.com and backup.arabnews.com were proxy-refused when hit incidentally, so "arabnews.com (partly)" in the brief should now be treated as blocked.
- **Verified blocked:** OpenStreetMap services (www.openstreetmap.org, nominatim.openstreetmap.org, overpass-api.de), so OSM cannot be used even as a discovery aid.

### Inferences
- For the thinnest countries, the realistic reachable routes are: Gulf states via The National and Khaleej Times (both cover Oman, Qatar, Bahrain, Kuwait and Saudi items at times); Malaysia and Brunei via The Star, FMT, Bernama; Bangladesh via The Daily Star and TBS News; global via Al Jazeera features (filter war framing). Turkey, the Philippines, Nigeria, South Africa, Tanzania, Thailand, Indonesia and Pakistan have no reachable English outlet in this test set, so their pins must come from English Wikipedia.
- Search method for reachable news sites (inferred, not tested this session): use each site's own search URL or tag pages (e.g., Ramadan tag pages) and published dates in article metadata; quote briefly to limit copyright risk.

### Gaps
- No new reachable regional host was found; the user would need to allowlist specific hosts (recommended priority if they choose to: query.wikidata.org, ms.wikipedia.org, id.wikipedia.org, tr.wikipedia.org, en.wikivoyage.org, gulfnews.com, dailysabah.com, pna.gov.ph, bssnews.net, premiumtimesng.com). This is a suggestion only; no settings were changed.
