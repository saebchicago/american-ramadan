# 90-second judge script

Rehearsed on a local stack (API, Postgres, seeded records) on December 10, 2026: 9 steps, no page errors, about 2 seconds per page.

| Time | Screen | Say |
|---|---|---|
| 0:00 | Home | "Ramadan Map does two things: it helps a neighbor find a table, and it helps a host welcome them." |
| 0:10 | Find, tap "Try Chicago, IL" | "Search by city. Results carry trust labels. Last Ramadan's real programs are labeled Previous Ramadan, never shown as current." |
| 0:22 | Open a card | "A Welcome Card answers three first-timer questions: can I come, what happens when I get there, who can help me." |
| 0:34 | Flyer | "One tap gives a print flyer and a QR door sign. Share goes to WhatsApp or a calendar file." |
| 0:44 | Make a card | "Hosts make one in about a minute, as a guest or signed in." |
| 0:54 | Map, Highlight: Lanterns | "The map holds 1,164 sourced pins: 760 customs and 404 moments in history. Every pin links its source." |
| 1:08 | Field Guide | "The same pins as a searchable guide." |
| 1:16 | Map, Suggest a pin | "Anyone can suggest a pin with a source and its exact words. It goes to a private review queue." |
| 1:24 | Methods | "Methods shows the trust rules, data licenses and limits." |

## Before the demo

- API running: without it, Find and cards show an error state.
- Sign-in secrets set (`RESEND_API_KEY`, `MAIL_FROM`, Google keys) or sign-in falls back to password.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` set to reach the review screen.
- Map tiles load from tile.openstreetmap.org.
