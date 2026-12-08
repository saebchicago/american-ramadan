# American Ramadan

A mobile-first civic hospitality web app where mosques, Muslim student associations, and community organizers publish one-minute Welcome Cards so first-timers, newcomers, and neighbors of any faith know before walking in: Can I come? What happens when I get there? Who can help me?

## Run & Operate

- `pnpm run typecheck` : full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` : regenerate React Query hooks and Zod schemas from OpenAPI
- `pnpm --filter @workspace/db run push` : push Drizzle schema changes to PostgreSQL
- `pnpm --filter @workspace/scripts exec tsx src/import-osm-michigan.ts Michigan MI` : run Overpass OSM import for a US state
- Required env: `DATABASE_URL` (PostgreSQL). Optional env: `LAUNCHGOOD_API_KEY`, `ENABLE_INTAKE_ASSIST` (default false).

## Where things live

- `artifacts/american-ramadan/` : React + Vite + Tailwind frontend (feature module under `src/ramadan/`, design tokens in `src/index.css`, i18n strings in `src/i18n/en.ts`, JSON Schema at `public/ramadan/welcome-card.schema.json`)
- `artifacts/api-server/` : Express 5 API server (`src/routes/`, `src/lib/` including share image PNG renderer, QR SVG generator, `.ics` generator, Aladhan cache, US Census geocoder, OSM importer, and seed)
- `lib/db/src/schema/` : Drizzle PostgreSQL schema (`hosts`, `cards`, `interactions`, `directory`)
- `lib/api-spec/openapi.yaml` : OpenAPI 3.1 contract driving `@workspace/api-client-react` and `@workspace/api-zod`
- `scripts/src/import-osm-michigan.ts` : Overpass API import script for `osm_places`

## Architecture decisions

- OpenStreetMap places live strictly in `osm_places`, separate from host-confirmed `cards`, and carry ODbL attribution and an unconfirmed label.
- Share images (1080x1350 and 1200x630) are rendered server-side from structured SVG to PNG via `@resvg/resvg-js` without headless browser dependencies.
- Guest drafts and "My plan" saved/link-opened states stay on-device in localStorage; optional "Request a place" records store minimal contact info with a post-event deletion timestamp and idempotency key.
- First-time guides ship with `status = editor_review_pending` and appear publicly only after an admin toggles approval.
- Intake Assist is gated behind `ENABLE_INTAKE_ASSIST` (off by default).

## GitHub

- Public repository: `https://github.com/saebchicago/american-ramadan` (branch `main`, small incremental commits for BuildGood judges).
