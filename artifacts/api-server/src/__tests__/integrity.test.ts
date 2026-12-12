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

test("one report does not hide a card, three do; a bad time zone is refused", { skip }, async () => {
  await runSeed();
  const { default: app } = await import("../app");
  const { cardsTable, cardReportsTable } = await import("@workspace/db");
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

    const badZone = await post("/cards", { ...body("2027-02-21T02:00:00Z"), timezone: "Not/AZone" });
    assert.equal(badZone.status, 400, "an unknown time zone is rejected");

    const made = await post("/cards", { ...body("2027-02-21T02:00:00Z"), title: "Report threshold test" });
    assert.equal(made.status, 201);
    const card = (await made.json()) as { id: string };
    // Make it an ordinary card so it appears in search.
    await db.update(cardsTable).set({ isDemo: false, lat: 41.88, lon: -87.63 }).where(eq(cardsTable.id, card.id));
    const visible = async () => {
      const r = await fetch(`${base}/cards?near=41.88,-87.63&radius=25`);
      assert.equal(r.status, 200);
      return ((await r.json()) as { cards: { id: string }[] }).cards.some((c) => c.id === card.id);
    };
    assert.equal(await visible(), true, "card is in search before any report");
    const report = () => db.insert(cardReportsTable).values({ cardId: card.id, reason: "inaccurate_or_unsafe" });
    await report();
    assert.equal(await visible(), true, "one report does not hide a card");
    await report(); await report();
    assert.equal(await visible(), false, "three open reports hide a card");
        await db.delete(cardsTable).where(eq(cardsTable.id, card.id));
  } finally {
    server.close();
  }
});

test("an account someone else registered is reclaimed when the owner proves the email", { skip }, async () => {
  const { issueEmailCode } = await import("../lib/login");
  const { default: app } = await import("../app");
  const server = app.listen(0);
  try {
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
    const post = (path: string, data: unknown, cookie = "") =>
      fetch(`${base}${path}`, { method: "POST", headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(data) });
    const cookieOf = (r: Response) => (r.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
    const me = async (cookie: string) => ((await (await fetch(`${base}/auth/me`, { headers: { cookie } })).json()) as { user: { email: string } | null }).user;
    const email = `owner-${Date.now()}@example.com`;
    const password = "attacker-chosen-pass";

    const reg = await post("/auth/register", { email, password, organizationName: "Look-alike Org" });
    assert.equal(reg.status, 201);
    const attacker = cookieOf(reg);
    assert.equal((await me(attacker))?.email, email);

    const code = await issueEmailCode(email);
    assert.ok(code, "a code was issued");
    const verify = await post("/auth/code/verify", { email, code });
    assert.equal(verify.status, 200);
    const owner = cookieOf(verify);

    assert.equal(await me(attacker), null, "the earlier session is ended");
    assert.equal((await post("/auth/login", { email, password })).status, 401, "the earlier password no longer works");
    assert.equal((await me(owner))?.email, email, "the owner is signed in");

    // A second proof leaves the owner's own session alone.
    const code2 = await issueEmailCode(email);
    const again = await post("/auth/code/verify", { email, code: code2 });
    assert.equal(again.status, 200);
    assert.equal((await me(owner))?.email, email, "a verified owner keeps other sessions");
  } finally {
    server.close();
  }
});
