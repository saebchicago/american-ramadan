import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import express from "express";
import type { Card } from "@workspace/db";
import { deriveTrustStatus, FOURTEEN_DAYS_MS, matchesGatheringType } from "../lib/trust";
import { generateCardIcs } from "../lib/ics";
import { authRateLimiter, cardCreateRateLimiter, interactionRateLimiter } from "../lib/rate-limit";
import { getWikimediaUserAgent, wikimediaFetch } from "../lib/wikimedia";
import { parseCampaignsPayload } from "../lib/launchgood";
import { buildPlaceQuery, normalizePlaceKey, pickPoint, sparqlLiteral } from "../lib/wikidata-geo";
import { mapViewKey } from "../lib/launchgood";
import { roundCellKey } from "../lib/wikipedia";
import { placeSourceName } from "../lib/place-source";
import { formatOsmPlaceAddress, isMosqueListing, isWelcomeDirectoryPlace, milesBoundingBox, parsePlacesLimit } from "../lib/osm";
import { PUBLIC_RECORDS } from "../lib/public-records";
import { dateInTimeZone } from "../lib/local-date";
import { hashDeviceToken, isDeviceTokenHash } from "../lib/belonging";
import { getShareImageAudienceText, getShareImageStatusText, getShareImageVenueText } from "../lib/share-image";
import { hasHelpNote, isCurrentCardResult, sortCardResults } from "../lib/card-list";
import { extractPostal, normalizeCountryCode, parsePostal } from "../lib/postal";
import { CURATED_INTL_CITIES, lookupCuratedIntlCity, lookupCuratedPostal } from "../lib/intl-places";
import { COUNTRIES, defaultCardRamadanStartBasis, getEnabledCountryConfig, resolveCardRamadanStartBasis } from "../config/countries";

test("card local date keeps a 7 PM Los Angeles event on its local day", () => {
  assert.equal(dateInTimeZone(new Date("2027-02-13T03:00:00.000Z"), "America/Los_Angeles"), "2027-02-12");
});

test("belonging device identifiers are stored as hashes, not raw tokens", () => {
  const tokenHash = hashDeviceToken("local-device-token");
  assert.equal(tokenHash.length, 64);
  assert.ok(isDeviceTokenHash(tokenHash));
  assert.ok(!isDeviceTokenHash("local-device-token"));
});

test("country defaults for the US, Canada, and the United Kingdom", () => {
  const us = getEnabledCountryConfig("US");
  assert.ok(us);
  assert.equal(us.locale, "en-US");
  assert.equal(us.prayerMethod, 2);
  assert.equal(us.prayerMethodLabel, "ISNA");
  assert.equal(us.ramadanStartBasis, "national_or_host");
  assert.equal(defaultCardRamadanStartBasis(us), "national_authority");
  assert.equal(resolveCardRamadanStartBasis(us), "national_authority");
  assert.equal(resolveCardRamadanStartBasis(us, "2027-02-12"), "host_date");
  const ca = getEnabledCountryConfig("ca");
  assert.ok(ca);
  assert.equal(ca.locale, "en-CA");
  assert.equal(ca.prayerMethod, 2);
  const gb = getEnabledCountryConfig("GB");
  assert.ok(gb);
  assert.equal(gb.locale, "en-GB");
  assert.equal(gb.prayerMethod, 15);
  assert.equal(getEnabledCountryConfig("FR"), null);
  for (const c of [COUNTRIES.CA, COUNTRIES.GB]) {
    assert.deepEqual(c.addressVisibility, COUNTRIES.US.addressVisibility);
    assert.ok(c.dataCredits.some((d) => d.name === "Aladhan"));
    assert.ok(c.dataCredits.some((d) => d.name === "Wikidata"));
  }
  assert.equal(COUNTRIES.US.addressVisibility.privateHome.linkPreview, "city_region_only");
});

function makeCard(overrides: Partial<Card> = {}): Card {
  const futureStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const futureEnd = new Date(futureStart.getTime() + 2 * 60 * 60 * 1000);
  const now = new Date();
  return {
    id: "11111111-2222-4333-8444-555555555555",
    slug: "test-open-iftar",
    hostId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
    seriesId: null,
    gatheringType: "open_iftar",
    title: "Test Open Iftar",
    hostOrganization: "Test Community Center",
    startsAt: futureStart,
    endsAt: futureEnd,
    timezone: "America/Chicago",
    recurrenceOption: "none",
    venueType: "public_venue",
    venueName: "Main Hall",
    publicAddress: "100 Civic Plaza, Chicago, IL 60602",
    city: "Chicago",
    region: "IL",
    postalCode: "60602",
    country: "US",
    countryCode: "US",
    locale: "en-US",
    prayerMethod: 2,
    ramadanStartBasis: "national_authority",
    ramadanStartDate: null,
    secondaryLanguage: null,
    lat: 41.8832,
    lon: -87.6324,
    whoIsWelcome: ["everyone", "newcomers"],
    registrationType: "none",
    registrationUrl: null,
    requestsEnabled: false,
    costType: "free",
    costNote: null,
    arrivalNote: "Doors open 20 minutes before sunset.",
    entranceNote: "Main glass doors.",
    comingAloneNote: "Greeters stand by the entrance.",
    welcomeContactRole: "Welcome Desk Volunteer",
    helpNeeded: null,
    dressNote: "Casual modest attire.",
    childrenPolicy: "children_welcome",
    accessibilityStepFree: "confirmed",
    accessibilityRestroom: "confirmed",
    accessibilitySeating: "confirmed",
    foodDietaryNote: "Halal dinner with vegetarian option.",
    foodSource: null,
    foodVendorName: null,
    foodCertifier: null,
    adminTrustStatus: null,
    publicSourceUrl: null,
    capacityStatus: null,
    languages: ["English"],
    parkingTransitNote: "Street parking nearby.",
    publicContactChannel: "info@example.org",
    status: "published",
    isDemo: false,
    confirmedAt: now,
    keyFieldsUpdatedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

test("deriveTrustStatus handles all trust states accurately", () => {
  const now = new Date("2027-02-10T18:00:00Z");
  const futureStart = new Date("2027-02-20T23:00:00Z");
  const futureEnd = new Date("2027-02-21T01:30:00Z");

  assert.equal(deriveTrustStatus(makeCard({ isDemo: true, startsAt: futureStart, endsAt: futureEnd }), now), "sample");
  assert.equal(deriveTrustStatus(makeCard({ status: "draft", startsAt: futureStart, endsAt: futureEnd }), now), "draft");
  assert.equal(deriveTrustStatus(makeCard({ status: "cancelled", startsAt: futureStart, endsAt: futureEnd }), now), "cancelled_expired");

  // Past gathering
  assert.equal(
    deriveTrustStatus(
      makeCard({
        startsAt: new Date("2027-02-01T23:00:00Z"),
        endsAt: new Date("2027-02-02T01:00:00Z"),
      }),
      now,
    ),
    "cancelled_expired",
  );

  // Confirmed recently
  assert.equal(
    deriveTrustStatus(
      makeCard({
        startsAt: futureStart,
        endsAt: futureEnd,
        confirmedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      }),
      now,
    ),
    "host_confirmed",
  );

  // Confirmed more than 14 days ago -> needs_reconfirmation
  assert.equal(
    deriveTrustStatus(
      makeCard({
        startsAt: futureStart,
        endsAt: futureEnd,
        confirmedAt: new Date(now.getTime() - FOURTEEN_DAYS_MS - 60_000),
      }),
      now,
    ),
    "needs_reconfirmation",
  );

  // Key fields updated after confirmedAt -> needs_reconfirmation
  assert.equal(
    deriveTrustStatus(
      makeCard({
        startsAt: futureStart,
        endsAt: futureEnd,
        confirmedAt: new Date(now.getTime() - 3600_000),
        keyFieldsUpdatedAt: new Date(now.getTime() - 60_000),
      }),
      now,
    ),
    "needs_reconfirmation",
  );
});

test("unconfirmed published cards are not host-confirmed until the host confirms them", () => {
  const now = new Date("2027-02-10T18:00:00Z");
  const futureStart = new Date("2027-02-20T23:00:00Z");
  const futureEnd = new Date("2027-02-21T01:00:00Z");
  assert.equal(
    deriveTrustStatus(makeCard({ startsAt: futureStart, endsAt: futureEnd, confirmedAt: null }), now),
    "needs_reconfirmation",
  );
  assert.equal(
    deriveTrustStatus(makeCard({
      startsAt: futureStart,
      endsAt: futureEnd,
      confirmedAt: new Date(now.getTime() - 60_000),
    }), now),
    "host_confirmed",
  );
});

test("current card results exclude cancelled and past cards unless explicitly requested", () => {
  const now = new Date("2027-02-10T18:00:00Z");
  assert.equal(isCurrentCardResult(makeCard({ status: "cancelled" }), undefined, now), false);
  assert.equal(isCurrentCardResult(makeCard({ status: "cancelled" }), "cancelled_expired", now), true);
  assert.equal(
    isCurrentCardResult(makeCard({ startsAt: new Date("2027-02-01T23:00:00Z") }), undefined, now),
    false,
  );
});

test("legacy gathering aliases match their canonical filter values", () => {
  assert.equal(matchesGatheringType("iftar", "community_iftar"), true);
  assert.equal(matchesGatheringType("interfaith_iftar", "open_iftar"), true);
  assert.equal(matchesGatheringType("community_iftar", "iftar"), false);
});

test("OSM display addresses remove repeated city and state components", () => {
  assert.equal(
    formatOsmPlaceAddress("Dearborn, MI, Dearborn, MI", "Dearborn", "MI"),
    "Dearborn, MI",
  );
  assert.equal(
    formatOsmPlaceAddress("1311 W Warren Ave, Dearborn, MI 48126", "Dearborn", "MI"),
    "1311 W Warren Ave, Dearborn, MI 48126",
  );
  assert.equal(formatOsmPlaceAddress("MI, MI", null, "MI"), "");
});

test("Find OSM places include Muslim worship sites and community centres only", () => {
  assert.equal(isWelcomeDirectoryPlace({
    kind: "place_of_worship",
    name: "Islamic Center of America",
    tags: { religion: "muslim" },
  }), true);
  assert.equal(isWelcomeDirectoryPlace({
    kind: "place_of_worship",
    name: "Masjid Example",
    tags: {},
  }), true);
  assert.equal(isWelcomeDirectoryPlace({
    kind: "community_centre",
    name: "Dearborn Community Centre",
    tags: { amenity: "community_centre" },
  }), true);
  for (const kind of ["park", "school", "church", "place_of_worship"]) {
    assert.equal(isWelcomeDirectoryPlace({
      kind,
      name: kind === "church" ? "Saint Barbara's Church" : "A nearby place",
      tags: {},
    }), false);
  }
});

test("admin source and history labels remain distinct from host confirmation", () => {
  assert.equal(
    deriveTrustStatus(makeCard({
      adminTrustStatus: "public_source",
      publicSourceUrl: "https://organizer.example/iftar",
      confirmedAt: null,
    })),
    "public_source",
  );
  assert.equal(
    deriveTrustStatus(makeCard({
      adminTrustStatus: "previous_ramadan",
      startsAt: new Date("2025-03-10T22:00:00Z"),
      endsAt: new Date("2025-03-11T01:00:00Z"),
    })),
    "previous_ramadan",
  );
});

test("help filters match nonblank host notes and sort by soonest", () => {
  assert.equal(hasHelpNote("Need two volunteers to set tables."), true);
  assert.equal(hasHelpNote("  "), false);
  assert.equal(hasHelpNote(null), false);

  const results = [
    { card: { startsAt: "2027-02-22T23:00:00Z" }, distanceMiles: 1 },
    { card: { startsAt: "2027-02-20T23:00:00Z" }, distanceMiles: 20 },
  ];
  assert.deepEqual(
    sortCardResults(results, true).map((entry) => entry.card.startsAt),
    ["2027-02-20T23:00:00Z", "2027-02-22T23:00:00Z"],
  );
  assert.deepEqual(
    sortCardResults(results, false).map((entry) => entry.card.startsAt),
    ["2027-02-22T23:00:00Z", "2027-02-20T23:00:00Z"],
  );
});

test("generateCardIcs emits one dated entry with no endless Friday rule", () => {
  const card = makeCard({
    slug: "ics-unit-test",
    title: "Neighborhood Iftar, Room B",
    startsAt: new Date("2027-02-12T23:00:00Z"),
    endsAt: new Date("2027-02-13T01:30:00Z"),
    recurrenceOption: "every_friday_ramadan",
  });
  const ics = generateCardIcs(card, "https://usmuslim.org");
  assert.ok(ics.includes("BEGIN:VCALENDAR"));
  assert.ok(ics.includes("END:VCALENDAR"));
  assert.ok(ics.includes("BEGIN:VEVENT"));
  assert.ok(ics.includes("UID:11111111-2222-4333-8444-555555555555@americanramadan"));
  assert.ok(ics.includes("DTSTART:20270212T230000Z"));
  assert.ok(!ics.includes("RRULE"), "no recurrence without a known end");
  assert.ok(ics.includes("Repeats every Friday of Ramadan"));
  assert.ok(ics.includes("DTEND:20270213T013000Z"));
  assert.ok(ics.includes("SUMMARY:Neighborhood Iftar\\, Room B"));
  assert.ok(ics.includes("URL:https://usmuslim.org/ramadan/c/ics-unit-test"));
});

test("calendar entries invent no end time and mark unconfirmed cards tentative", () => {
  const ics = generateCardIcs(makeCard({ endsAt: null, confirmedAt: null }), "https://usmuslim.org");
  assert.ok(!ics.includes("DTEND"));
  assert.ok(ics.includes("STATUS:TENTATIVE"));
});

test("a public announcement becomes a past record once its gathering ends", () => {
  const announced = makeCard({ adminTrustStatus: "public_source", publicSourceUrl: "https://example.org/iftar", startsAt: new Date("2027-02-24T16:00:00Z"), endsAt: new Date("2027-02-24T19:00:00Z") });
  assert.equal(deriveTrustStatus(announced, new Date("2027-02-20T00:00:00Z")), "public_source");
  assert.equal(deriveTrustStatus(announced, new Date("2027-02-25T00:00:00Z")), "previous_ramadan");
});

test("private-home calendar entries omit street addresses", () => {
  const ics = generateCardIcs(makeCard({ venueType: "private_home" }), "https://usmuslim.org");
  assert.ok(ics.includes("LOCATION:Main Hall"));
  assert.ok(!ics.includes("100 Civic Plaza"));
});

test("private-home share images use the city and region instead of a street address", () => {
  const venueText = getShareImageVenueText(makeCard({ venueType: "private_home" }));
  assert.equal(venueText, "Main Hall - Chicago, IL");
  assert.ok(!venueText.includes("100 Civic Plaza"));
  assert.ok(getShareImageVenueText(makeCard()).includes("100 Civic Plaza"));
});

test("share image status text reflects each trust state", () => {
  const now = new Date("2027-02-10T12:00:00Z");
  const start = new Date("2027-02-15T23:00:00Z");
  const end = new Date("2027-02-16T02:00:00Z");
  const base = { startsAt: start, endsAt: end };
  assert.equal(
    getShareImageStatusText(makeCard({ ...base, adminTrustStatus: "previous_ramadan" }), now),
    "Previous Ramadan. Not a current invitation.",
  );
  assert.equal(
    getShareImageStatusText(makeCard({ ...base, status: "cancelled" }), now),
    "Gathering canceled.",
  );
  assert.equal(
    getShareImageStatusText(
      makeCard({ startsAt: new Date("2027-02-01T23:00:00Z"), endsAt: new Date("2027-02-02T02:00:00Z") }),
      now,
    ),
    "This gathering has ended.",
  );
  assert.equal(
    getShareImageStatusText(
      makeCard({ ...base, adminTrustStatus: "public_source", publicSourceUrl: "https://example.org/iftar", confirmedAt: null }),
      now,
    ),
    "Public source. Not yet confirmed by host.",
  );
  assert.equal(
    getShareImageStatusText(makeCard({ ...base, confirmedAt: null }), now),
    "Check current details with the host.",
  );
  assert.equal(getShareImageStatusText(makeCard({ ...base, isDemo: true }), now), "Sample gathering.");
  assert.equal(
    getShareImageStatusText(
      makeCard({ ...base, confirmedAt: new Date("2027-02-03T18:00:00Z"), keyFieldsUpdatedAt: null }),
      now,
    ),
    "Host-confirmed Feb 3, 2027",
  );
});

test("share image audience text uses human labels and passes unknown keys through", () => {
  assert.equal(
    getShareImageAudienceText(["everyone", "newcomers", "all_faiths", "converts"]),
    "Everyone / Newcomers and first-timers / Neighbors of all faiths / New Muslims",
  );
  assert.equal(getShareImageAudienceText(["muslims", "families", "students", "women"]), "Muslims / Families / Students / Women");
  assert.equal(getShareImageAudienceText(["neighbors_nearby"]), "neighbors_nearby");
  assert.equal(getShareImageAudienceText([]), "Not yet confirmed");
});

test("welcome-card.schema.json validates required fields and gathering types", () => {
  const schemaPath = path.resolve(
    import.meta.dirname,
    "../../../american-ramadan/public/ramadan/welcome-card.schema.json",
  );
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8")) as {
    required: string[];
    properties: Record<string, { enum?: string[] }>;
  };

  const sampleCard = makeCard({ gatheringType: "workplace_open_iftar", ramadanStartDate: "2027-02-12" });
  const serialized: Record<string, unknown> = {
    ...sampleCard,
    startsAt: sampleCard.startsAt.toISOString(),
    endsAt: sampleCard.endsAt?.toISOString() ?? null,
    trustStatus: deriveTrustStatus(sampleCard),
  };

  for (const field of schema.required) {
    assert.ok(
      serialized[field] !== undefined && (field === "publicSourceUrl" || field === "capacityStatus" || serialized[field] !== null),
      `Missing required schema field: ${field}`,
    );
  }

  const allowedTypes = schema.properties.gatheringType.enum ?? [];
  assert.ok(allowedTypes.includes("workplace_open_iftar"));
  assert.ok(allowedTypes.includes("school_campus_open_iftar"));
  assert.ok(allowedTypes.includes("civic_interfaith_open_iftar"));
  const startBases = schema.properties.ramadanStartBasis.enum ?? [];
  assert.deepEqual(startBases, ["follow_saudi", "local_sighting", "national_authority", "calculation", "host_date"]);
});

test("rate limiters enforce HTTP 429 when request limit is exceeded", async () => {
  const app = express();
  app.post("/auth", authRateLimiter, (_req, res) => res.json({ ok: true }));
  app.post("/card", cardCreateRateLimiter, (_req, res) => res.json({ ok: true }));
  app.post("/interact", interactionRateLimiter, (_req, res) => res.json({ ok: true }));

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const base = `http://127.0.0.1:${addr.port}`;

  try {
    // authRateLimiter allows 20 requests per window; 21st must return 429
    let lastStatus = 200;
    for (let i = 0; i < 21; i++) {
      const res = await fetch(`${base}/auth`, { method: "POST" });
      lastStatus = res.status;
    }
    assert.equal(lastStatus, 429);

    // cardCreateRateLimiter allows 20 requests per window; 21st must return 429
    let cardStatus = 200;
    for (let i = 0; i < 21; i++) {
      const res = await fetch(`${base}/card`, { method: "POST" });
      cardStatus = res.status;
    }
    assert.equal(cardStatus, 429);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("Wikimedia User-Agent format and 429 backoff work without crashing", async () => {
  process.env.PUBLIC_APP_URL = "https://Ramadanmap.replit.app";
  process.env.CONTACT_EMAIL = process.env.CONTACT_EMAIL || "test@example.org";

  const ua = getWikimediaUserAgent();
  assert.ok(ua.startsWith("AmericanRamadan/0.1 (https://Ramadanmap.replit.app; "));
  assert.ok(ua.includes(`node/${process.versions.node}`));

  let attempts = 0;
  let capturedUa = "";
  const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    attempts += 1;
    const headers = init?.headers as Record<string, string> | undefined;
    capturedUa = headers?.["User-Agent"] || "";
    if (attempts < 3) {
      return new Response("Too Many Requests", {
        status: 429,
        headers: { "retry-after": "0" },
      });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  const res = await wikimediaFetch("https://en.wikipedia.org/w/api.php?action=query", {
    fetchImpl: mockFetch,
    maxRetries: 3,
    minBackoffMs: 10,
  });
  assert.equal(res.status, 200);
  assert.equal(attempts, 3);
  assert.equal(capturedUa, ua);
});

test("roundCellKey rounds coordinates to 2 decimal places", () => {
  const { cellKey, roundedLat, roundedLon } = roundCellKey(42.345678, -83.058912);
  assert.equal(cellKey, "42.35,-83.06");
  assert.equal(roundedLat, 42.35);
  assert.equal(roundedLon, -83.06);
});

test("sign-in codes are six digits and hashed per email", async () => {
  const { generateCode, hashCode, codesMatch, isSixDigits } = await import("../lib/login");
  for (let i = 0; i < 200; i++) assert.ok(isSixDigits(generateCode()));
  const h = hashCode("Host@Example.org ", "012345");
  assert.equal(h, hashCode("host@example.org", "012345"));
  assert.notEqual(h, hashCode("other@example.org", "012345"));
  assert.ok(codesMatch("host@example.org", "012345", h));
  assert.ok(!codesMatch("host@example.org", "012346", h));
  assert.ok(!isSixDigits("12345") && !isSixDigits("1234567") && !isSixDigits("12a456"));
});

test("Google ID token checks audience, issuer, expiry and verified email", async () => {
  const { emailFromIdToken } = await import("../lib/login");
  const tok = (c: object) => `x.${Buffer.from(JSON.stringify(c)).toString("base64url")}.y`;
  const good = { aud: "cid", iss: "https://accounts.google.com", exp: 2000, email: "A@B.org", email_verified: true };
  assert.equal(emailFromIdToken(tok(good), "cid", 1000), "a@b.org");
  assert.equal(emailFromIdToken(tok({ ...good, aud: "other" }), "cid", 1000), null);
  assert.equal(emailFromIdToken(tok({ ...good, iss: "https://evil.example" }), "cid", 1000), null);
  assert.equal(emailFromIdToken(tok({ ...good, exp: 999 }), "cid", 1000), null);
  assert.equal(emailFromIdToken(tok({ ...good, email_verified: false }), "cid", 1000), null);
  assert.equal(emailFromIdToken(undefined, "cid", 1000), null);
});

test("sign-in methods appear only when configured", async () => {
  const { googleConfig, createCodeMailer } = await import("../lib/login");
  assert.equal(googleConfig({}), null);
  assert.deepEqual(googleConfig({ GOOGLE_CLIENT_ID: "i", GOOGLE_CLIENT_SECRET: "s", PUBLIC_APP_URL: "https://x.app/" }), {
    clientId: "i",
    clientSecret: "s",
    redirectUri: "https://x.app/api/auth/google/callback",
  });
  assert.equal(createCodeMailer({}).configured, false);
  assert.equal(createCodeMailer({ RESEND_API_KEY: "k", MAIL_FROM: "Ramadan Map <signin@example.org>" }).configured, true);
});

test("pin suggestion validation accepts a complete suggestion and trims fields", async () => {
  const { parsePinSuggestion } = await import("../lib/pin-suggestion");
  const r = parsePinSuggestion({
    place: "  Masjid Example ",
    city: "Chicago",
    region: "",
    year: 1995,
    summary: "Held an open iftar.",
    sourceUrl: "https://example.org/story",
    quote: "We opened our doors to everyone.",
    contactEmail: "",
  });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.values.place, "Masjid Example");
    assert.equal(r.values.region, null);
    assert.equal(r.values.contactEmail, null);
    assert.equal(r.values.year, 1995);
  }
});

test("pin suggestion validation enforces required fields and length limits", async () => {
  const { parsePinSuggestion } = await import("../lib/pin-suggestion");
  const base: Record<string, string> = { place: "P", summary: "S", sourceUrl: "https://example.org/a", quote: "Q" };
  assert.ok(parsePinSuggestion(base).ok);
  for (const missing of ["place", "summary", "sourceUrl", "quote"]) {
    const rest = { ...base };
    delete rest[missing];
    assert.equal(parsePinSuggestion(rest).ok, false, missing);
  }
  assert.equal(parsePinSuggestion({ ...base, summary: "x".repeat(501) }).ok, false);
  assert.ok(parsePinSuggestion({ ...base, summary: "x".repeat(500) }).ok);
  assert.equal(parsePinSuggestion({ ...base, quote: "x".repeat(401) }).ok, false);
  assert.ok(parsePinSuggestion({ ...base, quote: "x".repeat(400) }).ok);
  assert.equal(parsePinSuggestion({ ...base, year: "abc" }).ok, false);
  assert.equal(parsePinSuggestion(null).ok, false);
});

test("pin suggestion source must be http or https and never Eventbrite", async () => {
  const { parsePinSuggestion } = await import("../lib/pin-suggestion");
  const base = { place: "P", summary: "S", quote: "Q" };
  assert.equal(parsePinSuggestion({ ...base, sourceUrl: "javascript:alert(1)" }).ok, false);
  assert.equal(parsePinSuggestion({ ...base, sourceUrl: "ftp://example.org/a" }).ok, false);
  assert.equal(parsePinSuggestion({ ...base, sourceUrl: "not a url" }).ok, false);
  for (const u of ["https://www.eventbrite.com/e/123", "http://eventbrite.com/e/1", "https://EVENTBRITE.com/x"]) {
    const r = parsePinSuggestion({ ...base, sourceUrl: u });
    assert.equal(r.ok, false, u);
    if (!r.ok) assert.match(r.error, /Eventbrite/);
  }
  assert.ok(parsePinSuggestion({ ...base, sourceUrl: "https://noteventbrite.com/x" }).ok);
});

test("only role admin counts as an admin", async () => {
  const { isAdmin } = await import("../lib/admin");
  assert.equal(isAdmin({ role: "admin" }), true);
  assert.equal(isAdmin({ role: "host" }), false);
  assert.equal(isAdmin(null), false);
  assert.equal(isAdmin(undefined), false);
});

test("pin suggestion rejects a malformed contact email", async () => {
  const { parsePinSuggestion } = await import("../lib/pin-suggestion");
  const base = { place: "P", summary: "S", quote: "Q", sourceUrl: "https://example.org/a" };
  assert.equal(parsePinSuggestion({ ...base, contactEmail: "nope" }).ok, false);
  assert.ok(parsePinSuggestion({ ...base, contactEmail: "a@b.org" }).ok);
});

test("LaunchGood map payload keeps coordinates in each known shape", () => {
  const items = [
    { id: 1, name: "A", url: "https://www.launchgood.com/a", lat: 41.88, lng: -87.63 },
    { id: "2", name: "B", url: "https://www.launchgood.com/b", latitude: "42.3", longitude: "-83.1" },
    { id: "3", name: "C", url: "https://www.launchgood.com/c", location: { lat: 40.7, lng: -74 } },
    { id: "4", name: "D", url: "https://www.launchgood.com/d", location: { coordinates: [-118.2, 34.05] } },
  ];
  const parsed = parseCampaignsPayload(items);
  assert.equal(parsed.length, 4);
  assert.deepEqual([parsed[0].lat, parsed[0].lon], [41.88, -87.63]);
  assert.deepEqual([parsed[1].lat, parsed[1].lon], [42.3, -83.1]);
  assert.deepEqual([parsed[2].lat, parsed[2].lon], [40.7, -74]);
  assert.deepEqual([parsed[3].lat, parsed[3].lon], [34.05, -118.2]);
});

test("LaunchGood map payload with only a location string leaves coordinates for the Wikidata step", () => {
  const parsed = parseCampaignsPayload([
    { id: "9", name: "Well", tagline: "Clean water", url: "https://www.launchgood.com/w", location: "Dearborn, United States", imageUrl: "https://img.example/w.png" },
    { id: "10", name: "Food", url: "https://www.launchgood.com/f", location: { city: "Hamtramck", country: "United States" } },
  ]);
  assert.equal(parsed[0].lat, null);
  assert.equal(parsed[0].location, "Dearborn, United States");
  assert.equal(parsed[0].tagline, "Clean water");
  assert.equal(parsed[1].location, "Hamtramck, United States");
  assert.equal(parsed[1].lon, null);
});

test("LaunchGood map payload drops malformed items, bad coordinates, and unsafe URLs", () => {
  const parsed = parseCampaignsPayload([
    null,
    "text",
    { name: "No id", url: "https://www.launchgood.com/x" },
    { id: "1", url: "https://www.launchgood.com/x" },
    { id: "2", name: "No url" },
    { id: "3", name: "Bad scheme", url: "javascript:alert(1)" },
    { id: "4", name: "Out of range", url: "https://www.launchgood.com/o", lat: 123, lng: 500 },
    { id: "5", name: "Zero", url: "https://www.launchgood.com/z", lat: 0, lng: 0 },
    { id: "6", name: "Ok", url: "https://www.launchgood.com/ok" },
    { id: "6", name: "Duplicate", url: "https://www.launchgood.com/ok" },
  ]);
  assert.deepEqual(parsed.map((p) => p.id), ["4", "5", "6"]);
  assert.ok(parsed.every((p) => p.lat === null && p.lon === null));
});

test("LaunchGood map payload honors the limit", () => {
  const items = Array.from({ length: 40 }, (_, i) => ({ id: String(i), name: `C${i}`, url: "https://www.launchgood.com/c" }));
  assert.equal(parseCampaignsPayload(items, 25).length, 25);
});

test("Wikidata place keys are normalized for the cache", () => {
  assert.equal(normalizePlaceKey("  Dearborn,   United States "), "dearborn, united states");
});

test("Wikidata place query escapes the label and filters to settlements", () => {
  assert.equal(sparqlLiteral('a"b\\c'), '"a\\"b\\\\c"');
  const q = buildPlaceQuery('Bad" } DROP');
  assert.ok(q.includes('rdfs:label "Bad\\" } DROP"@en'));
  assert.ok(q.includes("wd:Q486972"));
});

test("Wikidata place pick honors the country and prefers the larger settlement", () => {
  const rows = [
    { coord: { value: "Point(-81.2 42.98)" }, countryLabel: { value: "Canada" }, iso: { value: "CA" }, pop: { value: "422324" } },
    { coord: { value: "Point(-0.1 51.5)" }, countryLabel: { value: "United Kingdom" }, iso: { value: "GB" }, pop: { value: "8000000" } },
    { coord: { value: "Point(-79.0 43.0)" }, countryLabel: { value: "Canada" }, iso: { value: "CA" }, pop: { value: "1000" } },
  ];
  assert.deepEqual(pickPoint(rows, "Canada"), { lat: 42.98, lon: -81.2 });
  assert.deepEqual(pickPoint(rows, "UK"), { lat: 51.5, lon: -0.1 });
  assert.equal(pickPoint(rows, "France"), null);
  assert.deepEqual(pickPoint(rows, ""), { lat: 51.5, lon: -0.1 });
});

test("LaunchGood map views round so nearby pans share a cache entry", () => {
  assert.equal(mapViewKey(42.31, -83.21, 110, 25), mapViewKey(42.4, -83.1, 105, 25));
  assert.notEqual(mapViewKey(42.31, -83.21, 110, 25), mapViewKey(43.4, -83.1, 110, 25));
});

test("postal parsing and normalization for US, Canada, and UK", () => {
  assert.deepEqual(parsePostal("48120-1234"), { country: "US", normalized: "48120", precision: "full", district: "48120" });
  assert.equal(parsePostal("m5v2t6")?.normalized, "M5V 2T6");
  assert.equal(parsePostal("M5V 2T6")?.district, "M5V");
  assert.equal(parsePostal("M5V")?.precision, "partial");
  assert.equal(parsePostal("D1A 1A1"), null);
  assert.equal(parsePostal("sw1a1aa")?.normalized, "SW1A 1AA");
  assert.equal(parsePostal("sw1a")?.normalized, "SW1A");
  assert.equal(parsePostal("M1")?.country, "GB");
  assert.equal(parsePostal("B11")?.district, "B11");
  assert.equal(parsePostal("M5V")?.country, "CA");
  assert.equal(parsePostal("M5V", "GB")?.country, "GB");
  assert.equal(parsePostal("12345", "GB"), null);
  assert.equal(parsePostal("Leeds"), null);
  assert.equal(extractPostal("1 High St, Leeds LS1 4AB")?.normalized, "LS1 4AB");
  assert.equal(normalizeCountryCode("uk"), "GB");
  assert.equal(normalizeCountryCode("FR"), null);
});

test("curated Canada and UK centroids carry Wikidata QIDs and resolve city-level lookups", () => {
  const names = ["toronto", "mississauga", "montreal", "ottawa", "calgary", "edmonton", "vancouver", "winnipeg",
    "london", "birmingham", "manchester", "bradford", "leeds", "leicester", "glasgow", "cardiff", "luton", "blackburn"];
  for (const n of names) {
    const p = CURATED_INTL_CITIES[n];
    assert.ok(p, n);
    assert.match(p.qid, /^Q\d+$/);
  }
  assert.equal(CURATED_INTL_CITIES.toronto!.qid, "Q172");
  assert.equal(lookupCuratedIntlCity("Toronto, ON")?.city, "Toronto");
  assert.equal(lookupCuratedIntlCity("London, ON"), null);
  assert.equal(lookupCuratedIntlCity("Montréal")?.city, "Montreal");
  assert.equal(lookupCuratedIntlCity("Leeds", "CA"), null);
  assert.equal(lookupCuratedPostal(parsePostal("SW1A 1AA")!)?.city, "London");
  assert.equal(lookupCuratedPostal(parsePostal("M1")!)?.city, "Manchester");
  assert.equal(lookupCuratedPostal(parsePostal("B11")!)?.city, "Birmingham");
  assert.equal(lookupCuratedPostal(parsePostal("L5B 1M2")!)?.city, "Mississauga");
  assert.equal(lookupCuratedPostal(parsePostal("H2Y 1C6")!)?.city, "Montreal");
  assert.equal(lookupCuratedPostal(parsePostal("48120")!), null);
});

test("place source labels follow the row's source, not a US default", () => {
  assert.equal(placeSourceName("nrhp"), "National Register (NPS)");
  assert.equal(placeSourceName("nps"), "National Register (NPS)");
  assert.equal(placeSourceName("wikidata"), "Wikidata");
  assert.equal(placeSourceName("gnis"), "USGS GNIS");
  assert.equal(placeSourceName("some_other_source"), "some_other_source");
});

test("postal parsing for Australia, New Zealand, and Ireland", () => {
  assert.deepEqual(parsePostal("2000", "AU"), { country: "AU", normalized: "2000", precision: "full", district: "2000" });
  assert.equal(parsePostal("1010", "NZ")?.country, "NZ");
  assert.equal(parsePostal("0600", "NZ")?.normalized, "0600");
  assert.equal(parsePostal("200", "AU"), null);
  assert.equal(parsePostal("20000", "AU"), null);
  assert.equal(parsePostal("2000A", "NZ"), null);
  assert.deepEqual(parsePostal("d02x285"), { country: "IE", normalized: "D02 X285", precision: "full", district: "D02" });
  assert.equal(parsePostal("D02 X285", "IE")?.district, "D02");
  assert.equal(parsePostal("A65 F4E2")?.country, "IE");
  assert.equal(parsePostal("D6W 1234", "IE")?.district, "D6W");
  assert.equal(parsePostal("D02", "IE")?.precision, "partial");
  assert.equal(parsePostal("d02")?.country, "IE");
  assert.equal(parsePostal("D6W")?.country, "IE");
  assert.equal(parsePostal("B11")?.country, "GB");
  assert.equal(parsePostal("M1")?.country, "GB");
  assert.equal(parsePostal("D02 X28", "IE"), null);
  assert.equal(parsePostal("2000", "IE"), null);
  assert.equal(parsePostal("D02 X285", "AU"), null);
  assert.equal(extractPostal("12 Pitt St, Sydney NSW 2000", "AU")?.normalized, "2000");
  assert.equal(extractPostal("1 Main St, Dublin D02 X285")?.normalized, "D02 X285");
  assert.equal(normalizeCountryCode("au"), "AU");
  assert.equal(normalizeCountryCode("nz"), "NZ");
  assert.equal(normalizeCountryCode("ie"), "IE");
});

test("a bare 4 digit code needs a country hint and is never read as AU, NZ, or a US ZIP", () => {
  assert.equal(parsePostal("2000"), null);
  assert.equal(parsePostal("3000"), null);
  assert.equal(parsePostal("2000", "US"), null);
  assert.equal(parsePostal("2000", "GB"), null);
  assert.equal(parsePostal("2000", "AU")?.country, "AU");
  assert.equal(parsePostal("2000", "NZ")?.country, "NZ");
  assert.equal(extractPostal("Sydney 2000"), null);
  assert.equal(parsePostal("48120")?.country, "US");
  assert.equal(parsePostal("48120", "AU"), null);
});

test("curated Australia, New Zealand, and Ireland centroids carry Wikidata QIDs", () => {
  const expected: Record<string, [string, string]> = {
    sydney: ["AU", "Q3130"], melbourne: ["AU", "Q3141"], brisbane: ["AU", "Q34932"], perth: ["AU", "Q3183"],
    adelaide: ["AU", "Q5112"], canberra: ["AU", "Q3114"],
    auckland: ["NZ", "Q37100"], wellington: ["NZ", "Q23661"], christchurch: ["NZ", "Q79990"], hamilton: ["NZ", "Q200028"],
    dublin: ["IE", "Q1761"], cork: ["IE", "Q36647"], galway: ["IE", "Q129610"], limerick: ["IE", "Q133315"],
  };
  for (const [name, [country, qid]] of Object.entries(expected)) {
    const p = CURATED_INTL_CITIES[name];
    assert.ok(p, name);
    assert.equal(p.country, country);
    assert.equal(p.qid, qid);
    assert.match(p.qid, /^Q\d+$/);
  }
});

test("curated AU, NZ, and IE city lookups need a country and stay out of US searches", () => {
  assert.equal(lookupCuratedIntlCity("Sydney", "AU")?.city, "Sydney");
  assert.equal(lookupCuratedIntlCity("Sydney, Australia")?.city, "Sydney");
  assert.equal(lookupCuratedIntlCity("Sydney, NSW, Australia")?.city, "Sydney");
  assert.equal(lookupCuratedIntlCity("Sydney, Canada"), null);
  assert.equal(lookupCuratedIntlCity("Sydney", "NZ"), null);
  assert.equal(lookupCuratedIntlCity("Hamilton, New Zealand")?.country, "NZ");
  assert.equal(lookupCuratedIntlCity("Hamilton", "NZ")?.city, "Hamilton");
  assert.equal(lookupCuratedIntlCity("Auckland", "NZ")?.region, "Auckland");
  assert.equal(lookupCuratedIntlCity("Dublin, Ireland")?.country, "IE");
  assert.equal(lookupCuratedIntlCity("Cork", "IE")?.city, "Cork");
  assert.equal(lookupCuratedIntlCity("Galway, IE")?.city, "Galway");
  // Bare names stay with US search: Dublin OH, Perth Amboy, Hamilton, Wellington FL.
  for (const n of ["Dublin", "Perth", "Hamilton", "Wellington", "Melbourne", "Limerick", "Adelaide"]) assert.equal(lookupCuratedIntlCity(n), null, n);
  // Existing behavior: Canada and UK names resolve without a country.
  assert.equal(lookupCuratedIntlCity("Toronto")?.city, "Toronto");
});

test("curated postal lookups for AU and IE map only documented ranges", () => {
  assert.equal(lookupCuratedPostal(parsePostal("2000", "AU")!)?.city, "Sydney");
  assert.equal(lookupCuratedPostal(parsePostal("2234", "AU")!)?.city, "Sydney");
  assert.equal(lookupCuratedPostal(parsePostal("2235", "AU")!), null);
  assert.equal(lookupCuratedPostal(parsePostal("3000", "AU")!)?.city, "Melbourne");
  assert.equal(lookupCuratedPostal(parsePostal("3207", "AU")!)?.city, "Melbourne");
  assert.equal(lookupCuratedPostal(parsePostal("3208", "AU")!), null);
  assert.equal(lookupCuratedPostal(parsePostal("2600", "AU")!)?.city, "Canberra");
  assert.equal(lookupCuratedPostal(parsePostal("0800", "AU")!), null);
  assert.equal(lookupCuratedPostal(parsePostal("1010", "NZ")!), null);
  assert.equal(lookupCuratedPostal(parsePostal("D02 X285")!)?.city, "Dublin");
  assert.equal(lookupCuratedPostal(parsePostal("D24")!)?.city, "Dublin");
  assert.equal(lookupCuratedPostal(parsePostal("D6W")!)?.city, "Dublin");
  assert.equal(lookupCuratedPostal(parsePostal("D6W 1234", "IE")!)?.city, "Dublin");
  assert.equal(lookupCuratedPostal(parsePostal("T12 AC34")!)?.city, "Cork");
  assert.equal(lookupCuratedPostal(parsePostal("H91 AC12")!)?.city, "Galway");
  assert.equal(lookupCuratedPostal(parsePostal("V94 AC12")!)?.city, "Limerick");
  assert.equal(lookupCuratedPostal(parsePostal("X91 AC12")!), null);
});

test("country configs for Australia, New Zealand, and Ireland", () => {
  for (const code of ["AU", "NZ", "IE"] as const) {
    const c = getEnabledCountryConfig(code.toLowerCase());
    assert.ok(c, code);
    assert.equal(c.prayerMethod, 3);
    assert.equal(c.prayerMethodLabel, "Muslim World League");
    assert.deepEqual(c.addressVisibility, COUNTRIES.US.addressVisibility);
    assert.deepEqual(c.dataCredits, COUNTRIES.GB.dataCredits);
  }
  assert.equal(COUNTRIES.AU.locale, "en-AU");
  assert.equal(COUNTRIES.NZ.locale, "en-NZ");
  assert.equal(COUNTRIES.IE.locale, "en-IE");
  assert.equal(COUNTRIES.US.prayerMethod, 2);
  assert.equal(COUNTRIES.GB.prayerMethod, 15);
});

test("osm-places limit param defaults to 30, caps at 200", () => {
  assert.equal(parsePlacesLimit(undefined), 30);
  assert.equal(parsePlacesLimit(""), 30);
  assert.equal(parsePlacesLimit("abc"), 30);
  assert.equal(parsePlacesLimit("0"), 30);
  assert.equal(parsePlacesLimit("-5"), 30);
  assert.equal(parsePlacesLimit("10"), 10);
  assert.equal(parsePlacesLimit("10.9"), 10);
  assert.equal(parsePlacesLimit("200"), 200);
  assert.equal(parsePlacesLimit("5000"), 200);
  assert.equal(parsePlacesLimit(["5"]), 30);
});

test("osm-places bounding box covers the radius and skips unusable input", () => {
  const box = milesBoundingBox(41.88, -87.63, 35)!;
  assert.ok(box.minLat < 41.88 - 35 / 69 && box.maxLat > 41.88 + 35 / 69);
  assert.ok(box.minLon < -87.63 && box.maxLon > -87.63);
  // A point 35 miles due east must fall inside the box.
  const eastLon = -87.63 + 35 / (69.17 * Math.cos((41.88 * Math.PI) / 180));
  assert.ok(eastLon <= box.maxLon);
  assert.equal(milesBoundingBox(41.88, -87.63, 0), null);
  assert.equal(milesBoundingBox(41.88, -87.63, Number.NaN), null);
  assert.equal(milesBoundingBox(89.9, 0, 10), null);
  assert.equal(milesBoundingBox(0, 179.9, 50), null);
});

test("Mosques layer keeps only mosques from mixed OSM rows", () => {
  assert.equal(isMosqueListing("place_of_worship", { religion: "muslim" }, "Community Center"), true);
  assert.equal(isMosqueListing("place_of_worship", { religion: "christian" }, "Islamic Center Road Church"), false);
  assert.equal(isMosqueListing("place_of_worship", {}, "Masjid Al-Noor"), true);
  assert.equal(isMosqueListing("place_of_worship", null, "Islamic Center of America"), true);
  assert.equal(isMosqueListing("place_of_worship", {}, "First Baptist Church"), false);
  assert.equal(isMosqueListing("school", { religion: "muslim" }, "Islamic Center School"), false);
  assert.equal(isMosqueListing("library", {}, "Mosque Street Library"), false);
});

test("card input guards reject bad time zones, non-web links and oversize text", async () => {
  const { cardInputError, isUuid, publicBaseUrl } = await import("../lib/input-guards");
  const { dateInTimeZone } = await import("../lib/local-date");
  assert.equal(cardInputError({ timezone: "America/Detroit", registrationUrl: "https://example.org/rsvp" }), null);
  assert.match(cardInputError({ timezone: "Not/AZone" }) ?? "", /time zone/);
  assert.match(cardInputError({ timezone: "America/Detroit\r\nX-EVIL:1" }) ?? "", /time zone/);
  assert.match(cardInputError({ registrationUrl: "javascript:alert(1)" }) ?? "", /web address/);
  assert.match(cardInputError({ title: "x".repeat(201) }) ?? "", /too long/);
  assert.match(cardInputError({ languages: Array(31).fill("en") }) ?? "", /too long/);
  assert.doesNotThrow(() => dateInTimeZone(new Date("2027-02-08T12:00:00Z"), "Not/AZone"));
  assert.equal(isUuid("not-a-uuid"), false);
  const req = { protocol: "http", get: () => "evil.example" };
  const before = process.env.PUBLIC_APP_URL;
  process.env.PUBLIC_APP_URL = "https://ramadanmap.example/";
  assert.equal(publicBaseUrl(req), "https://ramadanmap.example");
  if (before === undefined) delete process.env.PUBLIC_APP_URL; else process.env.PUBLIC_APP_URL = before;
});

test("calendar files cannot be given extra lines through card text", () => {
  const ics = generateCardIcs({ ...({} as Card), id: "c1", slug: "s", title: "Iftar\rATTENDEE:mailto:x@example.com", timezone: "America/Detroit\r\nX-EVIL:1", startsAt: new Date("2027-02-20T23:00:00Z"), endsAt: null } as Card, "https://example.org");
  assert.ok(!/^ATTENDEE/m.test(ics.replace(/\r\n/g, "\n").replace(/\r/g, "\n")));
  assert.ok(!/^X-EVIL/m.test(ics.replace(/\r\n/g, "\n")));
});

test("SALAM weekend iftar lists no registration and a way to help, and stays a public-source record", () => {
  const card = PUBLIC_RECORDS.find((record) => record.slug === "2027-salam-sacramento-weekend-community-iftar");
  assert.ok(card);
  assert.equal(card.trust, "public_source");
  assert.equal(card.registrationType, "none");
  assert.equal(card.registrationUrl, null);
  assert.equal(card.costType, "");
  assert.equal(hasHelpNote(card.helpNeeded), true);
  assert.match(card.arrivalNote ?? "", /^Arrive before Maghrib\./);
  assert.equal(card.publicSourceUrl, "https://salamcenter.org/ramadan-2027/");
  const withHelp = PUBLIC_RECORDS.filter((record) => hasHelpNote(record.helpNeeded)).map((record) => record.slug);
  assert.deepEqual(withHelp.sort(), [
    "2027-ca-irc-grand-iftar-winnipeg-centro-caboto",
    "2027-icf-interfaith-iftar-frisco",
    card.slug,
    "2027-temple-emanu-el-annual-interfaith-iftar-nyc",
  ]);
});

test("family guidance stays specific to the eight Washington registrations", () => {
  const dinners = PUBLIC_RECORDS.filter((r) => r.slug.startsWith("2027-almaidah-"));
  assert.equal(dinners.length, 8);
  for (const dinner of dinners) {
    assert.equal(dinner.trust, "public_source");
    assert.deepEqual(dinner.whoIsWelcome, ["everyone"]);
    assert.equal(dinner.childrenPolicy, "children_welcome");
    assert.match(dinner.arrivalNote ?? "", /Count children in your RSVP.*no separate childcare/);
    assert.match(dinner.foodDietaryNote ?? "", /halal/);
  }
  const ravenna = dinners.find((r) => r.slug.includes("ravenna"));
  assert.equal(ravenna?.endTime, null);
  assert.match(ravenna?.parkingTransitNote ?? "", /street parking only/);
  assert.match(ravenna?.arrivalNote ?? "", /7:30 PM.*8:15 PM/);
});

test("meal notes preserve source limits", () => {
  const meal = (prefix: string) => PUBLIC_RECORDS.find((r) => r.slug.startsWith(prefix))?.foodDietaryNote ?? "";
  assert.match(meal("2027-ca-yrp-"), /halal or kosher/);
  assert.match(meal("2027-three-iftars-"), /RSVP form/);
  assert.match(meal("2027-salam-"), /Feb 12 menu/);
});

test("Westminster and Winnipeg announcements retain their sourced map points and ticket links", () => {
  for (const [slug, postal, lat, lon] of [
    ["2027-gb-uow-world-in-westminster-iftar-marylebone", "NW1 5LS", 51.522025, -0.154574],
    ["2027-ca-irc-grand-iftar-winnipeg-centro-caboto", "R3P 2L7", 49.84770978614603, -97.19246845908182],
  ] as const) {
    const card = PUBLIC_RECORDS.find((record) => record.slug === slug);
    assert.ok(card);
    assert.deepEqual([card.postalCode, card.lat, card.lon], [postal, lat, lon]);
    assert.equal(card.trust, "public_source");
    assert.equal(card.registrationType, "required_link");
    assert.match(card.registrationUrl ?? "", /^https:\/\//);
    if (postal === "NW1 5LS") assert.match(card.arrivalNote ?? "", /approximate/);
  }
});
