# Field Guide coverage gap audit (pins vs. where Muslims live and where Ramadan heritage exists)

Method note (computed): I parsed every pin line in `artifacts/american-ramadan/src/ramadan/traditions.ts` (570 pins) and `milestones.ts` (344 pins) with `python3 -I`, for 914 pins total. Country comes from the `country` field. US state, Canadian province, UK region, Australian state and Malaysian state were parsed from the `place` string with a name dictionary, plus a few manual fixes ("Dearborn, United States" set to MI; "New York City, United States" set to NY; "Washington, United States" (state prison item) set to WA; any "D.C." or "Washington, DC" set to DC). Metro counts use a haversine radius (about 40 to 90 km) around each metro center, so they are approximate. Scripts are in the session scratchpad, not the repo. Nothing in the repo was edited.

"Expected" pins (computed) = that place's share of the relevant Muslim population multiplied by the pins already in that country. "Gap" = actual minus expected. Negative means underrepresented relative to population. This is a population-proportional yardstick only; heritage density is discussed separately.

Blocked hosts (noted, not retried): pewresearch.org, usreligioncensus.org, thearda.com, statcan.gc.ca, abs.gov.au all failed DNS through the session proxy. I relied on search-result summaries of those sources and on Wikipedia pages that cite them. Each figure below says which.

## 1. Pin counts by country and subnational unit

### Takeaway
The map is heavily weighted to the English-speaking focus countries (US 312, MY 75, CA 61, AU 37, GB 34 = 519 of 914, or 57 percent, computed). Inside those countries, pins cluster in a few places (California, NYC, Michigan, Illinois, Ontario, London, Kuala Lumpur and Sarawak), while some of the largest Muslim communities in each country (New Jersey, Virginia/Maryland, Quebec, North West England, Selangor, Sabah) are thin.

### Cited Findings (all counts computed by me from the repo files)
- Totals: traditions 570, milestones 344, total 914. Country counts: US 312 (164 traditions, 148 milestones); MY 75 (61/14); CA 61 (32/29); AU 37 (25/12); IN 35; GB 34 (7/27); BD 24; ID 22; EG 17; PK 13; SA 13; TR 10; IQ 10; AE 9; IR 8; DE 8; NG 7; IT 7; MA, ZA, SY, PH 6 each; RU, TN, ES, IE, FR, NL 5 each; QA, BA, SG, JP, AT, ET 4 each; about 70 other countries have 1 to 3; 2 pins have no country (Jerusalem by design). (computed)
- Note: the brief's figures of "Bangladesh ~43, Indonesia ~25, Pakistan ~19, Saudi 13-17" do not match the files as of this audit: I count BD 24, ID 22, PK 13, SA 13. (computed)
- US by state (computed): CA 45, NY 33, MI 32, IL 28, TX 25, PA 15, MN 13, DC 9, WA 9, GA 8, MA 7, NC 7, MO 6, NJ 5, CO 5, OH 5, TN 4, MD 4, AZ 3, FL 3, UT 3, DE 3; KS, WI, VA, IA, OR, NH, ME, SC, NM, ID, NE 2 each; HI, ND, LA, MS, OK, AK, KY, IN, SD, WY, AL, AR, CT, WV, RI, MT, VT, NV 1 each. Every state plus DC has at least 1 pin.
- NYC by borough (computed): Queens 10, Brooklyn 9, Manhattan 6, Bronx 2, Staten Island 0, plus about 5 citywide pins.
- Canada by province (computed): ON 18, AB 11, NS 7, MB 6, SK 6, BC 2, QC 2, NB 2, NT 2, YT 1, NU 1, PE 1, NL 1, unspecified 1.
- UK by nation/region (computed): London 17, Yorkshire and the Humber 5 (Bradford, West Yorkshire), West Midlands 4 (Birmingham), Scotland 3, South East 3 (Woking, Berkshire, Brighton), East Midlands 2 (Leicester), North West 1 (Manchester), East of England 1 (Cambridge), Wales 0, Northern Ireland 0, North East 0, South West 0, plus 3 "United Kingdom" and 3 "England" country-level pins.
- Australia by state (computed): NSW 11, VIC 9, NT 4, QLD 3, WA 3, SA 2, ACT 2, TAS 1, Cocos (Keeling) Islands 1, national 1.
- Malaysia by state (computed): Kuala Lumpur 10, Sarawak 9, Penang 7, Kedah 7, Selangor 6, Perak 5, Terengganu 4, Pahang 4, Johor 4, Negeri Sembilan 3, Melaka 3, Kelantan 3, Putrajaya 3, Sabah 3, Perlis 2, Labuan 1, national 1.

### Inferences
- Coverage is broad (every US state, every Canadian province and territory, every Malaysian state) but not deep in proportion to population. The breadth pass is done; the next pass should be depth in big communities.

### Gaps
- Place strings are inconsistent ("Sydney, Australia" vs "Sydney, New South Wales"; "Dearborn, United States"), so any automated grouping needs the same manual fixes I applied.

## 2. Pins vs. Muslim population (most underrepresented places)

### Takeaway
Measured against population, the most underrepresented places are: New Jersey, New York, Virginia and Maryland in the US; Quebec and Ontario in Canada; North West England and the West Midlands in the UK; NSW and Victoria in Australia; Selangor, Sabah, Johor and Kelantan in Malaysia; and, among Muslim-majority countries, Pakistan, Nigeria, Indonesia, Iran, Algeria, Sudan and Afghanistan. Small-population places (Hawaii, Montana, Wyoming, Yukon, NT) are already overrepresented per capita, which is fine for breadth but should not get more pins first.

### Cited Findings: population sources
- US 2020 Muslim adherents by state (US Religion Census 2020 / ASARB counts as reproduced on Wikipedia; national 4,453,908): NY 724,475; CA 504,056; IL 473,792; NJ 321,652; TX 313,209; MI 241,828; MD 188,914; VA 169,371; PA 149,561; MA 131,749; NC 130,661; FL 127,172; GA 123,652; OH 120,077; MN 114,590; AZ 109,765; WI 68,699; MO 53,443; CT 43,905; IN 41,400; TN 39,745; WA 27,391; DC 7,528 (full table in source) [Wikipedia, Islam in the United States, "By state"](https://en.wikipedia.org/wiki/Islam_in_the_United_States). Search summaries of ARDA confirm the NY, CA, IL, NJ, TX figures and attribute them to ASARB 2020 [ARDA Muslim Estimate group profile](https://www.thearda.com/us-religion/group-profiles/groups?D=554) (host blocked; verified only via search summary).
- Caveat on the US data: the Religion Census counts congregation-based adherents, so it undercounts unaffiliated Muslims and some states look implausibly small (for example Washington 27,391, Colorado 10,828, Hawaii 145) [Wikipedia table as above](https://en.wikipedia.org/wiki/Islam_in_the_United_States). The same Wikipedia page cites Pew for about 5.5 million US Muslims in 2026, higher than the 4.45 million congregational count.
- Canada 2021 census by province: ON 942,990; QC 421,710; AB 202,535; BC 125,915; MB 26,430; SK 25,455; NS 14,715; NB 9,190; NL 3,995; PE 1,720; NT 730; YT 185; NU 140; total 1,775,715 (4.9 percent) [Wikipedia, Islam in Canada, citing StatCan 2021 Census Open Data](https://en.wikipedia.org/wiki/Islam_in_Canada). StatCan confirms the national 1,775,715 and that Ontario (6.7%), Quebec (5.1%) and Alberta (4.8%) had the largest shares [StatCan, The Muslim population in Canada](https://www150.statcan.gc.ca/n1/pub/11-627-m/11-627-m2024058-eng.htm) (host blocked; via search summary).
- Canada metros 2021: Toronto 626,010; Montreal 365,675; Ottawa 114,780; Vancouver 110,645; Calgary 100,825; Edmonton 86,120; Hamilton 46,435; Kitchener 38,655; London 35,875; Windsor 30,145 [Wikipedia, Islam in Canada](https://en.wikipedia.org/wiki/Islam_in_Canada).
- UK by region/nation (2021 England, Wales, NI; 2022 Scotland): London 1,318,754; West Midlands 569,963; North West 563,105; Yorkshire and the Humber 442,533; South East 309,067; East of England 234,744; East Midlands 210,766; South West 80,152; North East 72,102; Scotland 119,872; Wales 66,947; Northern Ireland 10,870; UK 3,998,875 [Wikipedia, Islam in the United Kingdom, citing NOMIS TS030](https://en.wikipedia.org/wiki/Islam_in_the_United_Kingdom). England and Wales total 3.87 million (6.5 percent); highest local authority shares Tower Hamlets 39.9%, Blackburn with Darwen 35.0%, Newham 34.8% [ONS dataset RM031 / ONS census coverage via search summary](https://www.ons.gov.uk/datasets/RM031).
- Australia 2021: national 813,392 (3.2 percent) [ABS media release](https://www.abs.gov.au/media-centre/media-releases/2021-census-shows-changes-australias-religious-diversity) (via search summary). NSW 349,240, VIC 273,028, QLD 60,381 from a secondary reproduction of ABS tables [racismnoway.com.au](https://racismnoway.com.au/?p=496) (column alignment not confirmed); WA 66,764 (2.5 percent) per [ABS QuickStats](https://www.abs.gov.au/census/find-census-data/quickstats/2021/0) (via search summary). SA, ACT, TAS, NT counts were not found; I approximated them from undated shares (SA 3%, ACT 1%, NT 0.3%, TAS 0.3% of Muslims) marked "citation needed" on [Wikipedia, Islam in Australia](https://en.wikipedia.org/wiki/Islam_in_Australia). Greater Melbourne: 258,250 (5.3 percent) per the same page.
- Malaysia: 2020 national Muslim population 20,623,140 (63.5 percent) per DOSM as cited by Wikipedia; state figures available only for 2010: Selangor 3,161,994; Sabah 2,096,153; Johor 1,949,393; Kedah 1,504,100; Kelantan 1,465,388; Perak 1,301,931; Pahang 1,124,909; Terengganu 1,004,152; Sarawak 796,239; KL 776,958; Penang 696,846; Negeri Sembilan 615,235; Melaka 542,433; Perlis 203,476; Putrajaya 70,522; Labuan 66,065 [Wikipedia, Islam in Malaysia](https://en.wikipedia.org/wiki/Islam_in_Malaysia).
- Countries, Pew 2020: Indonesia about 239 million, Pakistan 227 million, India 213 million, Bangladesh 151 million, Nigeria 120 million [Pew, Islam was the world's fastest-growing religion, 2010 to 2020](https://www.pewresearch.org/short-reads/2025/06/10/islam-was-the-worlds-fastest-growing-religion-from-2010-to-2020/) (host blocked; via search summary). Other country figures below come from the mixed-source table on [Wikipedia, Islam by country](https://en.wikipedia.org/wiki/Islam_by_country), which is not uniformly Pew 2020 (for example Egypt 85 to 90 million, Iran 85.7 million, Turkey 78 to 84.4 million, Algeria 46.5 million, Iraq about 39 million, Afghanistan 37.1 million, Morocco 36.4 million, Ethiopia 34.7 million, Saudi Arabia 31.5 million, Uzbekistan 29.9 million, Sudan 38.6 million, Yemen 26.8 million, Niger 21.1 million, Malaysia 20.1 million). Treat as indicative.

### Computed ratios: US states (pins per 100k Muslims; expected = population share x 312)
Most underrepresented (gap = actual minus expected), computed:
| State | Pins | Muslims (2020 RC) | Pins per 100k | Expected | Gap |
|---|---|---|---|---|---|
| New York | 33 | 724,475 | 4.6 | 50.8 | -17.8 |
| New Jersey | 5 | 321,652 | 1.6 | 22.5 | -17.5 |
| Virginia | 2 | 169,371 | 1.2 | 11.9 | -9.9 |
| Maryland | 4 | 188,914 | 2.1 | 13.2 | -9.2 |
| Florida | 3 | 127,172 | 2.4 | 8.9 | -5.9 |
| Illinois | 28 | 473,792 | 5.9 | 33.2 | -5.2 |
| Arizona | 3 | 109,765 | 2.7 | 7.7 | -4.7 |
| Ohio | 5 | 120,077 | 4.2 | 8.4 | -3.4 |
| Wisconsin | 2 | 68,699 | 2.9 | 4.8 | -2.8 |
| Massachusetts | 7 | 131,749 | 5.3 | 9.2 | -2.2 |
| North Carolina | 7 | 130,661 | 5.4 | 9.2 | -2.2 |
| Connecticut | 1 | 43,905 | 2.3 | 3.1 | -2.1 |
| Indiana | 1 | 41,400 | 2.4 | 2.9 | -1.9 |
Most overrepresented by gap (computed): Michigan +15.1, California +9.7, DC +8.5, Washington +7.1 (inflated by WA's low congregational count), Minnesota +5.0, Pennsylvania +4.5, Colorado +4.2.

### Computed ratios: Canada (expected = share x 60 provincially assigned pins)
| Province | Pins | Muslims 2021 | Pins per 100k | Expected | Gap |
|---|---|---|---|---|---|
| Ontario | 18 | 942,990 | 1.9 | 31.9 | -13.9 |
| Quebec | 2 | 421,710 | 0.5 | 14.2 | -12.2 |
| British Columbia | 2 | 125,915 | 1.6 | 4.3 | -2.3 |
| Alberta | 11 | 202,535 | 5.4 | 6.8 | +4.2 |
| Nova Scotia | 7 | 14,715 | 47.6 | 0.5 | +6.5 |
Quebec is the single most underrepresented major subnational unit on the map per capita (0.47 pins per 100k, computed). Toronto CMA (626,010 Muslims) has only about 3 to 4 pins inside Toronto/Mississauga proper; Montreal (365,675) has 2; Vancouver (110,645) has 1 Vancouver pin plus 1 Surrey; Calgary (100,825) appears to have none named (Alberta pins are mostly province-level or Edmonton, Brooks, Fort McMurray). (computed)

### Computed ratios: UK (expected = share x 36 region-assigned pins)
| Region | Pins | Muslims | Pins per 100k | Expected | Gap |
|---|---|---|---|---|---|
| North West | 1 | 563,105 | 0.18 | 5.1 | -4.1 |
| West Midlands | 4 | 569,963 | 0.70 | 5.1 | -1.1 |
| East of England | 1 | 234,744 | 0.43 | 2.1 | -1.1 |
| South West | 0 | 80,152 | 0 | 0.7 | -0.7 |
| North East | 0 | 72,102 | 0 | 0.6 | -0.6 |
| Wales | 0 | 66,947 | 0 | 0.6 | -0.6 |
| Northern Ireland | 0 | 10,870 | 0 | 0.1 | -0.1 |
| London | 17 | 1,318,754 | 1.29 | 11.9 | +5.1 |
The whole UK (34 pins for about 4.0 million Muslims, 0.85 per 100k) is far thinner than Canada (3.4 per 100k) or Australia (4.6 per 100k), computed. Greater Manchester, Lancashire (Blackburn, Preston, Bolton) and Birmingham are the clearest UK holes; Wales has none, despite Cardiff's long Yemeni and Somali presence (heritage claim not verified in this pass; candidate lead).

### Computed ratios: Australia (expected = share x 35 state-assigned pins; SA/ACT/NT/TAS populations approximate)
NSW 11 pins for 349,240 (3.15 per 100k, gap -4.5); Victoria 9 for 273,028 (3.3 per 100k, gap -3.1); WA and QLD at parity; NT 4 pins for roughly 2,400 Muslims (gap +3.9). Western Sydney beyond Lakemba (Auburn, Bankstown, Liverpool) and Melbourne's north (Broadmeadows, Dandenong) are the likely depth targets (computed; suburb names are candidate leads, not verified).

### Computed ratios: Malaysia (2010 state populations; expected = share x 74 state-assigned pins)
Selangor 6 pins for 3.16 million (gap -7.5); Sabah 3 for 2.10 million (gap -5.9); Johor 4 for 1.95 million (gap -4.3); Kelantan 3 for 1.47 million (gap -3.2). Overrepresented: KL +6.7, Sarawak +5.6, Penang +4.0, Putrajaya +2.7. (computed)

### Computed ratios: countries (pins per 10 million Muslims)
Lowest (computed; populations Pew 2020 where noted, else Wikipedia mixed-source): Afghanistan 0.27 (1 pin); Niger 0.47 (1); Pakistan 0.57 (13, Pew); Nigeria 0.58 (7, Pew); Algeria 0.65 (3); Burkina Faso 0.74 (1); Yemen 0.75 (2); Kazakhstan 0.76 (1); Sudan 0.78 (3); Cote d'Ivoire 0.88 (1); Indonesia 0.92 (22, Pew); Iran 0.93 (8); Guinea, Chad, Mali, Azerbaijan, Uzbekistan, Cameroon, Tajikistan all about 1.0; Senegal and Ethiopia 1.15; Turkey 1.23; Bangladesh 1.59 (Pew); India 1.64 (Pew); Morocco 1.65; Egypt 1.94. For comparison: Malaysia 36, UK 85, Canada 343, Australia 457, US 701 (by design).

### Inferences
- Highest-value US depth additions: New Jersey (Paterson's "Little Ramallah," Jersey City, Edison/Middlesex County South Asian corridor, Bergen County), Northern Virginia and suburban Maryland (ADAMS Center, Dar Al-Hijrah area beyond the one pin, Prince George's and Montgomery counties), outer NYC (Bronx West African community, Staten Island, Brooklyn's Little Pakistan already partly covered), Florida (Tampa, Orlando, Jacksonville have zero pins), Arizona beyond Tempe, Ohio (Columbus Somali community has 1 pin; Toledo has 0 despite its early mosque history), Wisconsin (Milwaukee 0 pins inside radius), Connecticut and Indiana.
- Highest-value Commonwealth additions: Quebec/Montreal (French-language Ramadan life is a distinct story), Greater Toronto suburbs, Calgary, Greater Manchester and Lancashire, Birmingham beyond Small Heath, Wales (Cardiff), Western Sydney, Melbourne's north.
- Malaysia: Selangor, Sabah, Johor and Kelantan are the populous states with the fewest pins per capita.
- Muslim-majority world: Pakistan, Nigeria, Indonesia and Iran carry the largest absolute shortfall; Sahel/West Africa and Central Asia are near-empty.

### Gaps
- No state-level ISPU or Pew estimates were retrieved for the US; the Religion Census is congregation-based and distorts small-state ratios.
- Australian SA, ACT, TAS and NT 2021 counts not verified (ABS host blocked).
- Malaysian state figures are 2010, not 2020.
- Country figures beyond the top five Pew numbers are mixed-source and should be refreshed from Pew's 2025 country table when pewresearch.org is reachable.

## 3. Top US Muslim-population metros that are thin

### Takeaway
Relative to their Muslim populations, the thinnest major metros are the DC metro (Northern Virginia and Maryland suburbs), the NJ side of the New York metro, Dallas-Fort Worth, Atlanta, Houston, Phoenix and San Diego; several secondary metros with established communities (Tampa, Orlando, Jacksonville, Toledo, Buffalo, Lansing, Milwaukee) have zero pins.

### Cited Findings
- Pins within radius of each metro center (computed): NYC 38; Detroit/Dearborn 31; Chicago 25; LA/OC/Inland Empire 21; Bay Area 20; Philadelphia 14; Houston 13; Minneapolis-St. Paul 13; DC metro 12; Dallas-Fort Worth 8; Seattle 7; Atlanta 7; Boston 6; Charlotte 5; Phoenix 3; Denver 3; Miami 3; Baltimore 3; Kansas City 3; Austin 3; St. Louis 2; Sacramento 2; Salt Lake 2; Portland 2; one each for Nashville, San Diego, San Antonio, Columbus, Cincinnati, Cedar Rapids, Cleveland, New Orleans, Louisville, Indianapolis, Las Vegas, Raleigh-Durham, Pittsburgh, Memphis; zero for Tampa, Orlando, Jacksonville, Toledo, Buffalo, Lansing, Milwaukee, Omaha.
- DC metro detail (computed): 12 pins, but 9 are federal/official milestones in DC itself (White House, State Department, Pentagon, Capitol); only 2 are living-tradition pins (IHOP suhoor in DC, Dar Al-Hijrah in Falls Church). Virginia plus Maryland together hold about 358,000 congregational Muslims [Wikipedia table](https://en.wikipedia.org/wiki/Islam_in_the_United_States).
- Population anchors where found: New York metro about 1.5 million Muslims (year not stated); Houston about 63,000 (2012); Philadelphia 30,000 to 50,000 (2012); Paterson NJ 25,000 to 30,000 (2011) [Wikipedia, Islam in the United States](https://en.wikipedia.org/wiki/Islam_in_the_United_States). These are old, loosely sourced figures.

### Inferences
- Detroit/Dearborn (31) and the Bay Area (20) are well covered relative to their size; DC suburbs, NJ, Dallas-Fort Worth (8 pins for a large and fast-growing community), Atlanta (7), Phoenix (3) and San Diego (1) are where metro depth is thinnest.
- Chicago (25) looks healthy, but suburbs like Bridgeview ("the Mosque Foundation" area) and Devon Avenue merit checking for coverage (candidate leads, not verified in this pass).

### Gaps
- No authoritative metro-level Muslim population table (for example ISPU or the Religion Census by MSA) was retrievable; metro thinness is judged against state totals and the few dated anchors above.

## 4. Missing themes by region

### Takeaway
US and Commonwealth pins lean toward policy/civic firsts, interfaith iftars, Eid in parks/stadiums, food and suhoor festivals. Almost entirely missing in the focus countries: suhoor callers, Laylat al-Qadr and i'tikaf, Eid gift customs, and (in the US) the enslaved African Muslim and Black American Muslim lineage beyond a handful of pins. Malaysia lacks interfaith, sports and Eid-in-stadium content; the Muslim-majority world lacks charity, policy and sports angles.

### Cited Findings (keyword counts across name/title/line/caption/depth/whyItMatters; computed, approximate)
| Theme | US (312) | CA/UK/AU/NZ/IE (140) | MY (75) | Other (387) |
|---|---|---|---|---|
| Eid at stadium/park/fairground/convention center | 30 | 16 | 0 | 3 |
| Iftar cannon | 0 | 1 | 5 | 27 |
| Suhoor caller / drummer | 0 | 0 | 0 | 14 |
| Market / bazaar / festival | 22 | 15 | 21 | 61 |
| Food / named dishes | 40 | 6 | 16 | 94 |
| Interfaith | 48 | 17 | 3 | 41 |
| Enslaved African Muslims | 3 | 0 | 0 | 1 |
| Black American Muslim lineage (NOI, W. D. Mohammed, Moorish, Ahmadiyya) | 8 | 0 | 0 | 0 |
| First / oldest mosque | 4 | 9 | 1 | 4 |
| Lanterns / lights | 6 | 2 | 11 | 15 |
| Charity / zakat / food bank | 19 | 10 | 2 | 10 |
| Moon sighting | 9 | 2 | 2 | 8 |
| Tarawih / Quran completion | 12 | 6 | 2 | 18 |
| Laylat al-Qadr / i'tikaf | 0 | 0 | 4 | 9 |
| Prison / military / school / legislature / mayor | 49 | 17 | 4 | 26 |
| Sports | 13 | 6 | 0 | 10 |
| Chand raat / henna | 10 | 0 | 0 | 6 |
| Eid gifts (eidi, duit raya, new clothes) | 1 | 1 | 2 | 10 |

### Inferences
- US: the clearest heritage gap is enslaved West African Muslims (only Bilali Muhammad 1803 and Omar ibn Said 1807/1831 appear). Candidate leads to verify: Ayuba Suleiman Diallo (Maryland, 1730s), Abdul Rahman Ibrahima (Natchez, Mississippi), Yarrow Mamout (Georgetown, DC), Salih Bilali (St. Simons Island, Georgia). These are from general knowledge and need sourcing before pinning.
- US: Black American Muslim institutions are thin relative to their historical weight (8 keyword hits); candidates include Moorish Science Temple (Newark/Chicago), Ahmadiyya and early Black convert communities of the 1920s to 1950s, and Masjid Malcolm Shabazz in Harlem (verify each).
- US: Laylat al-Qadr and i'tikaf (night vigils, 27th night) have zero US or Commonwealth pins; Eid gift customs and new clothes shopping are nearly absent.
- Commonwealth: chand raat bazaars (very large in UK and Canadian South Asian communities) have zero pins; UK curry-house and Whitechapel/Brick Lane-type iftar food streets, and Bradford/Birmingham night markets, are likely high-value.
- Malaysia: interfaith "open house" (rumah terbuka) and multi-faith iftar is a nationally distinctive custom but has only 3 interfaith hits; no Eid stadium or sports pins; no suhoor-waking (kejut sahur) pins despite 14 suhoor-caller pins elsewhere.
- Muslim-majority countries: charity/zakat (10) and civic/policy themes are thin, so these regions read mostly as folklore; adding modern civic or sports angles (for example Ramadan football tournaments) would balance them.

### Gaps
- Keyword matching is approximate; the regex also caught words like "gun" in non-cannon contexts. A manual tag field would make theme auditing reliable.

## 5. US Muslim history by decade (milestones only)

### Takeaway
US milestones are overwhelmingly recent: 109 of 148 (74 percent) date from 2010 or later, and whole periods (1700s, 1810s to 1910s except 1831, 1940s) have none.

### Cited Findings (computed from milestones.ts, country US)
- By decade: 1700s 0; 1800s 3 (1803, 1805, 1807); 1810s 0; 1820s 0; 1830s 1 (1831); 1840s through 1910s 0; 1920s 3; 1930s 4; 1940s 0; 1950s 4; 1960s 5; 1970s 2; 1980s 1; 1990s 7; 2000s 9; 2010s 38; 2020s 71.
- Pre-2000 US milestones present: Bilali Muhammad, Sapelo Island 1803; Jefferson's sunset dinner 1805; Omar ibn Said 1807 and 1831; Highland Park mosque 1921; Al-Sadiq Mosque Chicago 1922; Ross ND 1929; Powers Street Brooklyn 1931; Mother Mosque Cedar Rapids 1934; Dearborn and Cleveland 1937; LA dance hall talk 1952 (twice); Islamic Center of Washington 1957; Wilmington DE 1957; Masjid Muhammad 1960; MSA Urbana 1963; Quincy MA 1964; ICSC LA 1966; IANT Richardson TX 1969; W. D. Mohammed 1975; ISOC Garden Grove 1976; Carter Eid greetings 1980; Quincy fire 1990; ICCNY 1991; Masjid Ibrahim DE 1991; Olajuwon 1995; White House Eid 1996; State Department and Pentagon iftars 1999.
- Data hygiene (computed): two near-duplicate 1952 milestones describe the same Los Angeles dance hall Ramadan talk (`farah-sprague-ramadan-talk-1952` and `sprague-ramadan-talk-los-angeles-no-mosque-1952`); consider merging.

### Inferences
- Priority decades for new milestones: 1700s (enslaved Muslims in the colonies), 1840s to 1910s (Ottoman and Syrian/Lebanese peddler immigration, 1893 Chicago World's Fair, early Ahmadiyya and convert activity, Muslim Civil War soldiers), 1940s (WWII Muslim servicemen, early Black Muslim communities), 1970s and 1980s (post-1965 immigration mosques, ISNA founding, first Muslim chaplains). All listed events are candidate leads from general knowledge and need verified sources before pinning.
- The 2020s have 71 milestones; further 2020s additions have the lowest marginal value for history depth.

### Gaps
- I did not verify sources for any of the candidate historical leads in this pass; they are research targets, not facts.

## Ranked recommendation list (computed from the above)
1. US mid-Atlantic depth: New Jersey, Northern Virginia, suburban Maryland (combined expected about 48 pins, actual 11).
2. US history depth: 1700s to 1910s and 1940s milestones, especially enslaved African Muslims and early Black American Muslim institutions.
3. Quebec/Montreal and the Greater Toronto suburbs (Canada expected-vs-actual shortfall about 26 pins combined).
4. North West England, West Midlands beyond Small Heath, and Wales; UK overall is the thinnest focus country per capita.
5. Malaysia's populous states: Selangor, Sabah, Johor, Kelantan; add rumah terbuka interfaith open houses and kejut sahur.
6. Large Muslim-majority countries per capita: Pakistan, Nigeria, Indonesia, Iran, then Sahel/West Africa and Central Asia.
7. Theme fill across focus countries: Laylat al-Qadr/i'tikaf, chand raat markets, Eid gift customs, suhoor waking.
8. US metros with zero pins: Tampa, Orlando, Jacksonville, Toledo, Buffalo, Milwaukee, Lansing; and thin ones: Dallas-Fort Worth, Atlanta, Phoenix, San Diego.
