// Database-backed checks for demo isolation, event chronology and guest data deletion.
// Needs a throwaway Postgres: set DEMO_LOGIN_DB=1 with DATABASE_URL pointing at it.
import test from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { eq } from "drizzle-orm";
import { db, requestsTable, invitesTable } from "@workspace/db";
import { DEMO_HOST_EMAIL, DEMO_HOST_PASSWORD, runSeed } from "../lib/seed";
import { purgeExpiredGuestData } from "../lib/retention";

const skip = process.env.DEMO_LOGIN_DB !== "1";

const body = (endsAt: string) => ({
  country: "US", countryCode: "US", gatheringType: "community_iftar", title: "Integrity test", hostOrganization: "Test Org",
  startsAt: "2027-02-20T23:00:00Z", endsAt, timezone: "America/Chicago", recurrenceOption: "one_time",
  venueName: "Hall", venueType: "public_venue", publicAddress: "100 Main St", city: "Chicago", region: "IL", postalCode: "60602",
  registrationType: "requests", publish: true,
});

test("judge cards are demo, take no requests, and end times must follow start", { skip }, async () => {
  await runSeed();
  const { default: app } = await import("../app");
  const server = app.listen(0);
  try {
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
    const login = await fetch(`${base}/auth/login`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: DEMO_HOST_EMAIL, password: DEMO_HOST_PASSWORD }),
    });
    const cookie = (login.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
    const post = (path: string, data: unknown, auth = true) =>
      fetch(`${base}${path}`, { method: "POST", headers: { "content-type": "application/json", ...(auth ? { cookie } : {}) }, body: JSON.stringify(data) });

    const bad = await post("/cards", body("2027-02-20T22:00:00Z"));
    assert.equal(bad.status, 400, "an end before the start is rejected");

    const overnight = await post("/cards", body("2027-02-21T02:00:00Z"));
    assert.equal(overnight.status, 201, "an overnight end is allowed");
    const card = (await overnight.json()) as { id: string; isDemo: boolean; requestsEnabled: boolean; costType: string };
    assert.equal(card.isDemo, true);
    assert.equal(card.requestsEnabled, false);
    assert.equal(card.costType, "unknown");

    const req = await post(`/cards/${card.id}/requests`, { idempotencyKey: "integrity-test-key", guestName: "Guest", contactValue: "g@example.com", partySize: 1, purposeAcknowledged: true }, false);
    assert.equal(req.status, 400, "demo cards refuse place requests");

    const search = (await (await fetch(`${base}/cards?zip=60602&radius=25`)).json()) as { cards: { id: string }[] };
    assert.ok(!search.cards.some((c) => c.id === card.id), "demo cards stay out of ordinary search");
  } finally {
    server.close();
  }
});

test("expired guest requests and invites are deleted; current ones are kept", { skip }, async () => {
  await runSeed();
  const [anyCard] = await db.query.cardsTable.findMany({ limit: 1 });
  assert.ok(anyCard, "seed created at least one card");
  const past = new Date(Date.now() - 60_000);
  const future = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const mk = (key: string, deleteAfter: Date) => ({
    cardId: anyCard.id, idempotencyKey: key, receiptToken: `rt-${key}`, guestName: "Guest", contactValue: "g@example.com",
    purposeAcknowledgedAt: new Date(), deleteAfter,
  });
  await db.insert(requestsTable).values([mk(`old-${Date.now()}`, past), mk(`new-${Date.now()}`, future)]);
  await db.insert(invitesTable).values([
    { token: `old-${Date.now()}`, cardId: anyCard.id, senderFirstName: "A", guideSlug: "x", expiresAt: past },
    { token: `new-${Date.now()}`, cardId: anyCard.id, senderFirstName: "B", guideSlug: "x", expiresAt: future },
  ]);

  const n = await purgeExpiredGuestData();
  assert.ok(n.requests >= 1 && n.invites >= 1);
  const left = await db.select().from(requestsTable).where(eq(requestsTable.cardId, anyCard.id));
  assert.ok(left.every((r) => r.deleteAfter.getTime() > Date.now()), "only current requests remain");
  assert.ok(left.length >= 1);
  const invites = await db.select().from(invitesTable).where(eq(invitesTable.cardId, anyCard.id));
  assert.ok(invites.every((i) => i.expiresAt.getTime() > Date.now()) && invites.length >= 1);
});
