# Ramadan Map

Formerly American Ramadan. Repo name unchanged.

Ramadan Map is a mobile-first civic hospitality web app where mosques, Muslim student associations, workplaces, schools, and community organizers publish one-minute Welcome Cards. Every Welcome Card answers three practical questions for first-timers, newcomers, and neighbors of any faith before they walk in:

1. Can I come? (who is welcome, cost, registration, languages, children)
2. What happens when I get there? (arrival timing, entrance, dress, food, coming alone)
3. Who can help me? (named welcome contact role, public contact, accessibility, parking and transit)

## Architecture

- `artifacts/american-ramadan/`: React, Vite, and Tailwind frontend with self-hosted typography (Fraunces headings, Instrument Sans body), client-side routing under `/ramadan`, on-device `localStorage` drafts and My Plan, printable letter flyer and QR door sign views, and bilingual fixed-label support (Arabic RTL, Spanish, Urdu, gated behind admin approval).
- `artifacts/api-server/`: Express 5 API server providing card CRUD, server-rendered PNG share images (`1080x1350` social and `1200x630` OG via `@resvg/resvg-js`), QR SVG generation, `.ics` calendar exports, Bring Someone invite links, Request a Place workflow, IP rate limiting, card reporting, Aladhan sunset time caching, US Census geocoding, optional LaunchGood nearby causes, OpenStreetMap unconfirmed place listings, and Wikidata historical place records.
- `lib/db/`: Drizzle ORM PostgreSQL schema (`hosts`, `host_users`, `cards`, `card_events`, `card_reports`, `bring_someone_invites`, `place_requests`, `osm_places`, `history_places`, `iftar_time_cache`, `first_time_guides`, `ramadan_in_america_entries`, `translation_packs`).
- `lib/api-spec/`: OpenAPI 3.1 contract driving `@workspace/api-client-react` and `@workspace/api-zod`.
- `scripts/`: Data import scripts (`import-osm-national.ts`, `import-osm-michigan.ts`, `import-wikidata-history.ts`) and the 390px Playwright mobile smoke test (`smoke-mobile-390px.ts`).

## How to run

1. Set `DATABASE_URL` (PostgreSQL) and `SESSION_SECRET`.
   - Optional secrets: `ADMIN_EMAIL`, `ADMIN_PASSWORD` (creates the admin account at startup without displaying credentials; that account can open the private pin suggestion review page at `/ramadan/host/suggestions`), `LAUNCHGOOD_CLIENT_ID`, `LAUNCHGOOD_CLIENT_SECRET` (enables the optional LaunchGood nearby causes panel), `ENABLE_INTAKE_ASSIST` (default `false`).
   - Sign-in (optional; each method appears only when set): `RESEND_API_KEY` and `MAIL_FROM` (for example `Ramadan Map <signin@yourdomain.org>`, a domain verified in Resend) turn on 6-digit email codes. `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` turn on Google sign-in; add `PUBLIC_APP_URL` + `/api/auth/google/callback` as an authorized redirect URI in Google Cloud, or set `GOOGLE_REDIRECT_URI`. Without these, hosts sign in with email and password, and in development codes are written to the server log.
2. Push the database schema:
   ```bash
   pnpm --filter @workspace/db run push
   ```
3. Run typecheck and unit tests:
   ```bash
   pnpm run typecheck
   pnpm --filter @workspace/scripts exec tsx --test ../artifacts/api-server/src/__tests__/core.test.ts ../artifacts/api-server/src/__tests__/demo-login.test.ts src/__tests__/countries.test.ts
   ```
4. Import public place and history data:
   ```bash
   pnpm --filter @workspace/scripts exec tsx src/import-osm-national.ts
   pnpm --filter @workspace/scripts exec tsx src/import-wikidata-history.ts
   ```
   Other countries: see [International imports](#international-imports).
5. Start the API server and web app:
   ```bash
   pnpm --filter @workspace/api-server run dev
   pnpm --filter @workspace/american-ramadan run dev
   ```

## International imports

The Wikidata history, Wikidata community, and OpenStreetMap importers take `--country=<ISO code>` (default `US`, so existing commands are unchanged) and `--dry-run` (prints the plan and query, no network, no database). Supported: US, CA, GB, AU, DE, FR, NL, IT, FI, NZ. To add a country, add one entry to `scripts/src/lib/countries.ts` (code, Wikidata QID, timezones, Geofabrik path, anchor cities with coordinates from Wikidata).

```bash
# Preview, then import (example: United Kingdom)
pnpm --filter @workspace/scripts exec tsx src/import-wikidata-history.ts --country=GB --dry-run
pnpm --filter @workspace/scripts exec tsx src/import-wikidata-history.ts --country=GB
pnpm --filter @workspace/scripts exec tsx src/import-wikidata-community.ts --country=GB
pnpm --filter @workspace/scripts exec tsx src/import-osm-national.ts --country=GB
```

- Run `pnpm --filter @workspace/db run push` first. It adds a `country` column (default `US`) to `place_items` and `history_places`.
- Wikidata imports need the `CONTACT_EMAIL` secret and run one query per anchor city (25 km radius, about one per second).
- OpenStreetMap data comes from the Geofabrik country extract (never Overpass), needs `osmium` and `curl`, and replaces only that country's rows in `osm_places`. Row timezones come from the nearest anchor city. Great Britain excludes Northern Ireland, which Geofabrik publishes separately.
- The National Register (`import-nrhp.ts`), GNIS, and ZIP imports stay US only.

## Adding a language

UI languages are packs in `artifacts/american-ramadan/src/i18n/locales/`. English (`en.ts`) is the source of truth, and any key a pack leaves out falls back to English.

1. Copy an existing pack (for example `es.ts`) to `xx.ts` and register it in `src/i18n/registry.ts`.
2. Fill in `meta` (`locale`, native-name `label`, `dir`) and translate the strings you want. Keep `status: "review_pending"`, `reviewedBy: null`, `reviewedAt: null`.
3. Test it at `/ramadan?lang=xx`. The choice is saved in the browser, and a "Draft translation, under review" banner stays on every page.
4. Have a native speaker review every string. Then set `status: "approved"`, `reviewedBy`, and `reviewedAt`. Only then does the language appear in the public language switcher.
5. Run `pnpm --filter @workspace/american-ramadan run test`. It checks that pack keys exist in English and that copy has no dashes or banned words.

Rules: transliterate Ramadan, iftar, suhoor, and Eid as readers know them, and do not translate religious terms into rulings. Leave long Methods, Privacy, and legal copy untranslated. Use system font stacks for non-Latin scripts, never a hosted font.

## Data sources and licenses

- **OpenStreetMap** (ODbL 1.0): Mosque and Islamic center listings stored in `osm_places`, separate from host-confirmed Welcome Cards, and always labeled unconfirmed. Attribution: Map data © OpenStreetMap contributors.
- **Wikidata** (CC0 1.0): Public historical records for US mosques and Islamic centers stored in `history_places`, shown with source links and the label "From public records. Verify before citing."
- **Aladhan API**: Calculated Maghrib (sunset) times using ISNA method 2, cached server-side and always labeled as calculated estimates.
- **US Census Geocoder and ZCTA Gazetteer** (Public domain): Address geocoding and ZIP code centroids for distance search.
- **Canada and United Kingdom** (Wikidata, CC0): Welcome Cards can be made for the United States, Canada (`en-CA`, prayer method 2), and the United Kingdom (`en-GB`, prayer method 15). Canadian postal codes (A1A 1A1) and UK postcodes (outward codes such as SW1A, M1, B11) resolve to city or district level only, through a small curated table of major cities (Toronto, Mississauga, Montreal, Ottawa, Calgary, Edmonton, Vancouver, Winnipeg, London, Birmingham, Manchester, Bradford, Leeds, Leicester, Glasgow, Cardiff, Luton, Blackburn). Coordinates in `artifacts/api-server/src/lib/intl-places.ts` come from Wikidata, with the QID recorded per entry. Other cities and towns fall back to Wikidata on query-next.wikidata.org (human settlements, country hint, cached in memory). Results are labeled "Curated" or "Wikidata". US lookups are unchanged.
- **Australia, New Zealand, and Ireland** (Wikidata, CC0): Welcome Cards can also be made for Australia (`en-AU`), New Zealand (`en-NZ`), and Ireland (`en-IE`), all with prayer method 3 (Muslim World League). Local hosts can override the Ramadan start date, and the method label is a default, not a community ruling. Postcodes are 4 digits for AU and NZ, so a bare 4 digit code needs the country and is never guessed; Irish Eircodes (D02 X285, or the routing key alone) are recognized. Curated cities: Sydney, Melbourne, Brisbane, Perth, Adelaide, Canberra, Auckland, Wellington, Christchurch, Hamilton, Dublin, Cork, Galway, Limerick. Postal-to-city maps cover only documented ranges (AU 2000 to 2234 Sydney, 3000 to 3207 Melbourne, ACT blocks for Canberra; IE Dublin routing keys in use (D01 to D24 except D19, D21, D23, plus D6W), plus Cork, Galway, and Limerick routing keys); other codes return no result. These city names only match with a country, so US searches such as Dublin or Hamilton are unchanged.
- **LaunchGood API** (Optional): Nearby causes shown only when configured via `LAUNCHGOOD_CLIENT_ID` and `LAUNCHGOOD_CLIENT_SECRET`. No payments are processed in this app.
  - Map layer: when configured, the map at `/ramadan/map` offers a "Causes (LaunchGood)" layer, hidden otherwise. It calls `GET /api/causes/map?lat&lon&distanceKm` (cached 10 minutes per rounded view, up to 25 campaigns, 200 requests per 15 minutes per address). Coordinates come from the LaunchGood payload when present. Otherwise the "city, country" text is resolved through Wikidata on query-next.wikidata.org (exact English label, human settlement, matching country; cached in memory for 24 hours) and the point is marked city level. Popups link out to LaunchGood only.
- Optional map layers (off by default, loaded for the current view only after the visitor turns them on):
  - "Mosques (OpenStreetMap)": `GET /api/osm-places?near&radius&limit&religion=muslim`. A row counts as a mosque when it is an OSM place of worship tagged `religion=muslim`, or has no religion tag and a name such as Mosque, Masjid or Islamic Center. Rows tagged with another religion never match. The importer keeps the `religion` tag from now on; re-running `import-osm-national.ts` makes the tag the main signal. Popups carry the "Listed from OpenStreetMap, not confirmed by this community" label.
  - "Heritage places": `GET /api/nearby` historic register and Wikidata groups, shown at zoom 11 or closer, with source link, license and attribution.
- Data guard tests (`src/ramadan/data-integrity.test.mjs`): unique pin ids, https sources, valid coordinates, no em or en dashes, and the counts quoted in page copy must match the data.

## Limitations

- Host-confirmed means the host stated those details on the confirmation date. It is not a safety guarantee, background check, religious endorsement, or accessibility inspection.
- Sunset (iftar) times and Ramadan 2027 dates are calculated and may differ from local host schedules or local moon sighting.
- Blank fields always display as "Not yet confirmed" rather than being guessed.
- OpenStreetMap places are community-mapped and unconfirmed unless a host publishes a Welcome Card.
- Historical records come from public Wikidata entries and should be verified before citing.
- Reported cards are hidden from Find results until reviewed and cleared by an administrator.

## License

MIT. See [LICENSE](./LICENSE). Third-party data keeps its own terms, listed under [Data sources and licenses](#data-sources-and-licenses): OpenStreetMap data is ODbL 1.0 and Wikidata is CC0.
