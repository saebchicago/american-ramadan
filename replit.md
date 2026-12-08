# 1. What this is

- Ramadan Map Welcome Cards for the BuildGood Ramadan Global Buildathon (LaunchGood x Replit), Social Good track.
- Deadline: Sun Dec 13 2026, 11:59 PM EST. Code and live app freeze after the deadline.
- Live URL: https://Ramadanmap.replit.app
- Repository: github.com/saebchicago/american-ramadan. Judges read commit history.
- Later ported into usmuslim.org under /ramadan.

# 2. Who it serves and the one job

- A host makes a one-minute Welcome Card answering: "Can I come? What happens when I get there? Who can help me?"
- Guests, including newcomers, converts, students, travelers, and neighbors of any faith, find and share cards.
- "Make a Welcome Card" is the single primary action.

# 3. How judges score

- Judges score Useful, Works, Clear (demo), and Creative.
- They also ask: "How much good does it do: how many people it reaches, and how much it helps each one?"
- There are no points for code polish.
- Best Design is one heart per judge. An AI may pre-screen.
- With location denied and no account, judges must reach a working card in two taps.

# 4. Hard rules

- Never invent events, organizations, counts, testimonials, or partnerships.
- Unknown fields show "Not yet confirmed".
- Seeded cards are real Ramadan 2026 programs from organizers' public announcements (artifacts/api-server/src/lib/public-records.ts), labeled Previous Ramadan, each linked to its source. Unknown fields stay blank. Only cards made with the judge demo account use is_demo=true and the "Sample" label.
- Never use "verified", "certified", "approved", or "safe" in product copy. Do not use checkmark badges.
- Do not generate narrative, history, or religious rulings.
- Ramadan 2027 dates are projected, around Feb 8, 2027. Venues can override.
- Private-home cards never show a street address publicly.
- Never store raw guest coordinates, names, or IP addresses.
- Do not add third-party trackers.
- Use US English. Do not use em dashes or exclamation marks.

# 5. Data and services

- Use Replit Postgres with Drizzle.
- Use Aladhan by latitude and longitude, with prayer method 2 as the default. Use each card's local date.
- Use the US Census geocoder and ZCTA gazetteer.
- Import OpenStreetMap data only from Geofabrik extracts into its own table. Include ODbL credit. Never use Overpass.
- Use Wikidata through query-next.wikidata.org only.
- Wikimedia requests send a User-Agent containing PUBLIC_APP_URL and the CONTACT_EMAIL secret.
- LaunchGood uses api2.launchgood.com client credentials for link-outs only. Do not process payments.

# 6. Trust labels in use

- Listed from OpenStreetMap (unconfirmed)
- Sample
- Draft
- Public source
- Previous Ramadan
- Host-confirmed on date
- Needs reconfirmation
- Cancelled/expired

# 7. Workflow rules

- Make small commits with clear messages.
- Work on main or a short-lived branch merged to main the same day.
- Run typecheck and unit tests before each commit.
- Never publish or deploy unless the user says "publish".
- Report pass or fail for each requested item.
- When unsure, choose the smaller change and list the assumption.

# 8. Feature freeze

- After the Judge-Ready Pass, make only bug fixes and copy fixes until submission.
