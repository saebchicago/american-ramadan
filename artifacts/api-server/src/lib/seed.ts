import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import {
  db,
  hostsTable,
  hostUsersTable,
  authTokensTable,
  cardsTable,
  firstTimeGuidesTable,
  translationPacksTable,
} from "@workspace/db";
import { hashPassword } from "./auth";
import { logger } from "./logger";
import { geocodeAddressWithCensus, lookupCityCentroid, lookupZipCentroid } from "./geocode";
import { PUBLIC_RECORDS, PUBLIC_RECORDS_HOST_SLUG, RETIRED_SAMPLE_SLUGS } from "./public-records";

export const DEMO_HOST_EMAIL = "judge@ramadanmap-demo.example";
export const DEMO_HOST_PASSWORD = "BuildGood2027!";

/**
 * Compute a UTC Date for a local YYYY-MM-DD + HH:MM in an IANA timezone, minus offsetMinutes.
 */
function zonedLocalTimeToUtc(
  dateLocal: string,
  hhmm: string,
  timeZone: string,
  subtractMinutes: number,
): Date {
  const [y, m, d] = dateLocal.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  // Start with UTC guess and adjust by the timezone's offset at that instant
  const utcGuess = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(utcGuess);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const zonedAsUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), 0);
  const offsetMs = zonedAsUtc - utcGuess.getTime();
  const exactUtcMs = utcGuess.getTime() - offsetMs - subtractMinutes * 60_000;
  return new Date(exactUtcMs);
}

// Aladhan calculation method per country for seeded public records
// (2 ISNA, 3 Muslim World League, 15 Moonsighting Committee Worldwide).
const PRAYER_METHOD_BY_COUNTRY: Record<string, number> = { US: 2, CA: 2, GB: 15 };

/**
 * Runs the seed one process at a time. Two servers starting together on an empty
 * database would otherwise both try to create the demo host and one would fail.
 */
export async function runSeed(): Promise<void> {
  await db.transaction(async (tx) => {
    // Wait at most a minute for another process; the caller starts the server either way.
    await tx.execute(sql`set local lock_timeout = '60s'`);
    await tx.execute(sql`select pg_advisory_xact_lock(727027)`);
    await seedOnce();
  });
}

async function seedOnce(): Promise<void> {
  // 1. Seed one demo host account for judges (is_demo=true). It publishes no gatherings;
  //    cards made with it are labeled Sample and reset on every server start.
  let [demoHost] = await db
    .select()
    .from(hostsTable)
    .where(eq(hostsTable.slug, "cedar-bridge-community-center-sample"))
    .limit(1);

  if (!demoHost) {
    [demoHost] = await db
      .insert(hostsTable)
      .values({
        name: "Ramadan Map demo host",
        slug: "cedar-bridge-community-center-sample",
        organizationType: "community_center",
        country: "US",
        locale: "en-US",
        timezone: "America/Chicago",
        isDemo: true,
      })
      .returning();
  }

  if (demoHost.name !== "Ramadan Map demo host") {
    [demoHost] = await db
      .update(hostsTable)
      .set({ name: "Ramadan Map demo host", websiteUrl: null, publicContactChannel: null, region: null })
      .where(eq(hostsTable.id, demoHost.id))
      .returning();
  }

  const [existingUser] = await db
    .select()
    .from(hostUsersTable)
    .where(eq(hostUsersTable.email, DEMO_HOST_EMAIL))
    .limit(1);

  if (!existingUser) {
    const passwordHash = await hashPassword(DEMO_HOST_PASSWORD);
    await db.insert(hostUsersTable).values({
      hostId: demoHost.id,
      email: DEMO_HOST_EMAIL,
      passwordHash,
      role: "host",
      isDemo: true,
    });
  } else if (existingUser.role !== "host") {
    await db
      .update(hostUsersTable)
      .set({ role: "host", hostId: demoHost.id, isDemo: true })
      .where(eq(hostUsersTable.id, existingUser.id));
  }

  // Provision admin user from ADMIN_EMAIL and ADMIN_PASSWORD env secrets if set (never displayed anywhere)
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (adminEmail && adminPassword) {
    const [existingAdmin] = await db
      .select()
      .from(hostUsersTable)
      .where(eq(hostUsersTable.email, adminEmail))
      .limit(1);

    const passwordHash = await hashPassword(adminPassword);
    if (!existingAdmin) {
      // A new admin gets its own host, never the demo host, so its cards are not demo records.
      let [adminHost] = await db
        .select()
        .from(hostsTable)
        .where(eq(hostsTable.slug, "field-guide-admin"))
        .limit(1);
      if (!adminHost) {
        [adminHost] = await db
          .insert(hostsTable)
          .values({ name: "Field Guide admin", slug: "field-guide-admin", isDemo: false })
          .returning();
      }
      await db.insert(hostUsersTable).values({
        hostId: adminHost.id,
        email: adminEmail,
        passwordHash,
        role: "admin",
        isDemo: false,
        emailVerifiedAt: new Date(),
      });
    } else {
      await db
        .update(hostUsersTable)
        .set({ role: "admin", passwordHash, emailVerifiedAt: existingAdmin.emailVerifiedAt ?? new Date() })
        .where(eq(hostUsersTable.id, existingAdmin.id));
      if (!existingAdmin.emailVerifiedAt) {
        // Someone may have registered this address before it was made the admin: end their sessions.
        await db.delete(authTokensTable).where(eq(authTokensTable.hostUserId, existingAdmin.id));
      }
      if (existingAdmin.hostId === demoHost.id) {
        logger.warn("Admin account is linked to the demo host. Its cards are kept; move it to its own host by hand.");
      }
    }
    logger.info("Admin account synced from environment secrets");
  }

  // On every server start, clear demo cards. If a non-demo user (an admin) shares the demo host,
  // its cards are kept; otherwise every card on the demo host came from the judge account.
  const [realUserOnDemoHost] = await db
    .select({ id: hostUsersTable.id })
    .from(hostUsersTable)
    .where(and(eq(hostUsersTable.hostId, demoHost.id), eq(hostUsersTable.isDemo, false)))
    .limit(1);
  await db
    .delete(cardsTable)
    .where(
      realUserOnDemoHost
        ? and(eq(cardsTable.hostId, demoHost.id), eq(cardsTable.isDemo, true))
        : eq(cardsTable.hostId, demoHost.id),
    );

  // 2. Retire the old fictional sample cards and seed real programs from
  //    organizers' public announcements. Each card is labeled Previous Ramadan, links to its
  //    source, and fills only fields the source states. Everything else stays blank so the
  //    card shows "Not yet confirmed". Location comes from the US Census geocoder, falling
  //    back to the ZIP or city centroid.
  await db.delete(cardsTable).where(inArray(cardsTable.slug, RETIRED_SAMPLE_SLUGS));

  let [recordsHost] = await db
    .select()
    .from(hostsTable)
    .where(eq(hostsTable.slug, PUBLIC_RECORDS_HOST_SLUG))
    .limit(1);
  if (!recordsHost) {
    [recordsHost] = await db
      .insert(hostsTable)
      .values({
        name: "Ramadan Map public records",
        slug: PUBLIC_RECORDS_HOST_SLUG,
        organizationType: "community",
        country: "US",
        locale: "en-US",
        timezone: "America/Detroit",
        isDemo: false,
      })
      .returning();
  }

  // A record dropped from the file is also removed from databases seeded earlier.
  await db
    .delete(cardsTable)
    .where(
      and(
        eq(cardsTable.hostId, recordsHost.id),
        notInArray(cardsTable.slug, PUBLIC_RECORDS.map((r) => r.slug)),
      ),
    );

  // Coordinates in the record file are authoritative, so a corrected or removed point
  // also updates databases seeded earlier. Outside the US a record without coordinates
  // has its stored point cleared. US records reuse a stored geocode and geocode only the
  // ones missing a location, in parallel, so a slow geocoder costs one timeout at most.
  const existing = await db
    .select({ slug: cardsTable.slug, lat: cardsTable.lat, lon: cardsTable.lon })
    .from(cardsTable)
    .where(inArray(cardsTable.slug, PUBLIC_RECORDS.map((r) => r.slug)));
  const stored = new Map(existing.map((row) => [row.slug, row]));
  const points = await Promise.all(
    PUBLIC_RECORDS.map(async (record) => {
      const prior = stored.get(record.slug);
      if (record.lat != null && record.lon != null) return { lat: record.lat, lon: record.lon };
      // The Census geocoder and ZIP/city centroids cover the US only.
      if ((record.country ?? "US") !== "US") return { lat: null, lon: null };
      if (prior?.lat != null && prior?.lon != null) return { lat: prior.lat, lon: prior.lon };
      const point =
        (await geocodeAddressWithCensus(record.publicAddress).catch(() => null)) ??
        (record.postalCode ? lookupZipCentroid(record.postalCode) : null) ??
        (record.city ? lookupCityCentroid(record.city) : null);
      return point ? { lat: point.lat, lon: point.lon } : null;
    }),
  );

  let seededRecords = 0;
  for (const [index, record] of PUBLIC_RECORDS.entries()) {
    const point = points[index];
    const { startTime, endTime, dateLocal, trust, country: recordCountry, lat: _lat, lon: _lon, ...fields } = record;
    const country = recordCountry ?? "US";
    const values = {
      ...fields,
      startsAt: zonedLocalTimeToUtc(dateLocal, startTime, record.timezone, 0),
      endsAt: endTime ? zonedLocalTimeToUtc(dateLocal, endTime, record.timezone, 0) : null,
      country,
      countryCode: country,
      locale: `en-${country}`,
      prayerMethod: PRAYER_METHOD_BY_COUNTRY[country] ?? 3,
      venueType: "public_venue",
      adminTrustStatus: trust ?? "previous_ramadan",
      status: "published",
      isDemo: false,
      requestsEnabled: false,
      confirmedAt: null,
      hostId: recordsHost.id,
      // A failed US geocode returns no point and leaves any stored location in place.
      ...(point ? { lat: point.lat, lon: point.lon } : {}),
    };
    await db
      .insert(cardsTable)
      .values(values)
      .onConflictDoUpdate({ target: cardsTable.slug, set: values });
    seededRecords += 1;
  }

  // 3. Seed the two First-Time Guides (marked "editor_review_pending" per spec;
  //    visible publicly only after an admin toggles approval).
  const guides = [
    {
      slug: "first-iftar-any-faith",
      title: "Your first iftar: a guide for guests of any faith",
      summary:
        "Practical, plain-language notes on arriving, what happens at sunset, where to sit, food, and how to say thanks.",
      bodyMarkdown: `## Before you arrive
Plan to arrive about 15 to 20 minutes before sunset (Maghrib). That gives you time to find parking, walk in without rushing, and greet the welcome contact listed on the Welcome Card.

## What happens at sunset
At sunset, people break the daytime fast together with a date and a sip of water. Many guests then step into the prayer space for a brief evening prayer (about 10 minutes). You are welcome to sit quietly, observe from the back, or stay in the dining area until dinner begins.

## Where to sit and what to wear
Most community iftars have open tables or floor seating with chairs along the wall. Comfortable, modest everyday clothing is always appropriate. Check the Welcome Card for any venue-specific notes, such as removing shoes in a prayer room.

## Food and sharing a meal
Iftar meals are usually served buffet-style or family-style after the brief sunset prayer. Halal food is standard, and many hosts label vegetarian or allergy-friendly options. You do not need to bring anything unless the Welcome Card says it is a potluck.

## How to say thanks
A simple "Thank you for having me" or "Ramadan Mubarak" (blessed Ramadan) is warmly appreciated. No special phrases are required.`,
      status: "editor_review_pending",
    },
    {
      slug: "going-on-your-own",
      title: "Going to a community iftar on your own",
      summary:
        "What to expect when you walk in solo, how to find the welcome contact, and easy ways to feel settled.",
      bodyMarkdown: `## Walking in solo is common
Students, travelers, new movers, and people whose families live far away attend community iftars alone every night of Ramadan. Hosts who publish a Welcome Card specifically want first-timers and solo guests to feel at ease.

## Start with the Welcome Card
Before you leave home, check three lines on the card: which entrance to use, the arrival time relative to sunset, and the Welcome Contact role (for example, "Welcome Desk Volunteer"). Saying "Hi, it is my first time here" to that person gives them an immediate way to help you settle in.

## The rhythm of the evening
1. Arrive 15 to 20 minutes before sunset and grab a seat near others.
2. Break the fast with dates and water at sunset.
3. Join the short Maghrib prayer if you wish, or wait comfortably in the hall.
4. Share dinner. You can stay for dessert and conversation or head home whenever you are ready.

## Easy ways to connect without pressure
Offering to help pass water bottles or clear a table is one of the easiest ways to meet people naturally. And if you prefer a quiet meal, that is completely welcome too.`,
      status: "editor_review_pending",
    },
  ];

  for (const guide of guides) {
    const [existing] = await db
      .select({ slug: firstTimeGuidesTable.slug })
      .from(firstTimeGuidesTable)
      .where(eq(firstTimeGuidesTable.slug, guide.slug))
      .limit(1);

    if (!existing) {
      await db.insert(firstTimeGuidesTable).values(guide);
    }
  }

  // 4. Seed bilingual fixed-label packs (review_pending until admin approves)
  const packs = [
    { locale: "ar", label: "Arabic (العربية)", dir: "rtl", status: "review_pending" },
    { locale: "es", label: "Spanish (Español)", dir: "ltr", status: "review_pending" },
    { locale: "ur", label: "Urdu (اردو)", dir: "rtl", status: "review_pending" },
  ];
  for (const pack of packs) {
    await db
      .insert(translationPacksTable)
      .values(pack)
      .onConflictDoNothing({ target: translationPacksTable.locale });
  }

  logger.info(
    { seededRecords },
    "Seed completed (demo host account, Ramadan 2026 public-record cards, 2 pending guides)",
  );
}
