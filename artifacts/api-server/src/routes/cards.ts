import { Router, type IRouter } from "express";
import { and, eq, isNull, or, sql } from "drizzle-orm";
import { db, cardsTable, cardEventsTable, cardReportsTable, translationPacksTable, belongingResponsesTable } from "@workspace/db";
import { getBilingualPack } from "../lib/bilingual";
import {
  CreateCardBody,
  RecordCardEventBody,
  SubmitBelongingResponseBody,
} from "@workspace/api-zod";
import { getSessionUser } from "../lib/auth";
import { getCardCountsMap, serializeCard } from "../lib/card-serializer";
import { geocodeAddressWithCensus, geocodeIntl, lookupCityCentroid, lookupZipCentroid } from "../lib/geocode";
import { normalizeCountryCode } from "../lib/postal";
import { generateCardIcs } from "../lib/ics";
import { dateInTimeZone } from "../lib/local-date";
import { hashDeviceToken } from "../lib/belonging";
import { generateQrSvg } from "../lib/qr";
import { renderShareImagePng } from "../lib/share-image";
import { canAttend, deriveTrustStatus, haversineMiles, matchesGatheringType, slugify } from "../lib/trust";
import { cardInputError, publicBaseUrl } from "../lib/input-guards";
import { hasHelpNote, isCurrentCardResult, sortCardResults } from "../lib/card-list";
import { cardCreateRateLimiter, eventRateLimiter, heavyReadRateLimiter, interactionRateLimiter, publicReadRateLimiter, reportRateLimiter } from "../lib/rate-limit";
import { getEnabledCountryConfig, resolveCardRamadanStartBasis } from "../config/countries";

const router: IRouter = Router();

const REPORTS_TO_HIDE = 3;
const MAX_OPEN_REPORTS_PER_CARD = 20;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function findCardByIdOrSlug(idOrSlug: string) {
  const whereClause = UUID_REGEX.test(idOrSlug)
    ? or(eq(cardsTable.id, idOrSlug), eq(cardsTable.slug, idOrSlug))
    : eq(cardsTable.slug, idOrSlug);

  const [card] = await db.select().from(cardsTable).where(whereClause).limit(1);
  return card ?? null;
}

router.get("/cards", publicReadRateLimiter, async (req, res) => {
  const near = typeof req.query.near === "string" ? req.query.near : undefined;
  const radius = req.query.radius ? Number(req.query.radius) : 50;
  const zip = typeof req.query.zip === "string" ? req.query.zip.trim() : undefined;
  const city = typeof req.query.city === "string" ? req.query.city.trim() : undefined;
  const from = typeof req.query.from === "string" ? req.query.from : undefined;
  const to = typeof req.query.to === "string" ? req.query.to : undefined;
  const type = typeof req.query.type === "string" ? req.query.type : undefined;
  const trustStatus = typeof req.query.trust_status === "string" ? req.query.trust_status : undefined;
  const newcomers = req.query.newcomers === "true";
  const allFaiths = req.query.all_faiths === "true";
  const free = req.query.free === "true";
  const noRegistration = req.query.no_registration === "true";
  const stepFree = req.query.step_free === "true";
  const language = typeof req.query.language === "string" ? req.query.language.trim().toLowerCase() : undefined;
  // Demo cards stay out of guest search unless a caller asks for them.
  const includeSample = req.query.include_sample === "true";
  const sampleOnly = req.query.sample_only === "true";
  const helpNeeded = req.query.help_needed === "true";

  let searchCenter: {
    lat: number;
    lon: number;
    label: string;
    city: string | null;
    region: string | null;
    postalCode: string | null;
    source: string;
  } | null = null;

  if (near) {
    const [latStr, lonStr] = near.split(",");
    const lat = Number(latStr);
    const lon = Number(lonStr);
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      searchCenter = {
        lat,
        lon,
        label: "Your location",
        city: null,
        region: null,
        postalCode: null,
        source: "Device location",
      };
    }
  } else if (zip) {
    searchCenter = lookupZipCentroid(zip) || (await geocodeAddressWithCensus(zip));
    // An unknown ZIP must not fall through to a worldwide list that looks local.
    if (!searchCenter) {
      res.json({ cards: [], total: 0, searchCenter: null, unresolvedLocation: true });
      return;
    }
  } else if (city) {
    searchCenter = lookupCityCentroid(city) || (await geocodeAddressWithCensus(city));
  }

  const allCards = await db.select().from(cardsTable);
  const activeReports = await db
    .select({ cardId: cardReportsTable.cardId })
    .from(cardReportsTable)
    .where(isNull(cardReportsTable.clearedAt));
  // One anonymous report must not hide a card. It takes several open reports; every report still reaches review.
  const reportCounts = new Map<string, number>();
  for (const r of activeReports) reportCounts.set(r.cardId, (reportCounts.get(r.cardId) ?? 0) + 1);
  const reportedCardIds = new Set([...reportCounts].filter(([, n]) => n >= REPORTS_TO_HIDE).map(([id]) => id));

  // When a host publishes their own card for a gathering that is also listed from a
  // public announcement (same venue address, same local date), show only the host's card.
  const venueDayKey = (card: (typeof allCards)[number]) =>
    `${card.publicAddress.toLowerCase().replace(/[^a-z0-9]/g, "")}|${dateInTimeZone(new Date(card.startsAt), card.timezone || "UTC")}`;
  // A venue can hold several gatherings in a day, so the host's card must also match the
  // organization or start within 90 minutes. A reported host card replaces nothing.
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const hostConfirmed = allCards.filter(
    (card) => !card.isDemo && card.status === "published" && !card.adminTrustStatus && card.confirmedAt && !reportedCardIds.has(card.id),
  );
  const supersededPublicSource = (card: (typeof allCards)[number]) =>
    card.adminTrustStatus === "public_source" &&
    hostConfirmed.some(
      (host) =>
        venueDayKey(host) === venueDayKey(card) &&
        (norm(host.hostOrganization) === norm(card.hostOrganization) ||
          Math.abs(new Date(host.startsAt).getTime() - new Date(card.startsAt).getTime()) <= 90 * 60 * 1000),
    );

  const filtered = allCards.filter((card) => {
    if (supersededPublicSource(card)) return false;
    if (card.status === "draft") return false;
    if (!isCurrentCardResult(card, trustStatus)) return false;
    if (reportedCardIds.has(card.id)) return false;
    if (!includeSample && card.isDemo) return false;
    if (sampleOnly && !card.isDemo) return false;
    if (deriveTrustStatus(card) === "previous_ramadan" && trustStatus !== "previous_ramadan") return false;
    if (trustStatus && deriveTrustStatus(card) !== trustStatus) return false;
    if (helpNeeded && !hasHelpNote(card.helpNeeded)) return false;
    if (type && type !== "all" && !matchesGatheringType(card.gatheringType, type)) return false;
    if (newcomers && !(card.whoIsWelcome ?? []).some((w) => w === "newcomers" || w === "converts")) return false;
    if (allFaiths && !(card.whoIsWelcome ?? []).some((w) => w === "everyone" || w === "all_faiths")) return false;
    if (free && card.costType !== "free") return false;
    if (noRegistration && card.registrationType !== "none") return false;
    if (stepFree && card.accessibilityStepFree !== "confirmed") return false;
    if (
      language &&
      !(card.languages ?? []).some((l) => l.toLowerCase().includes(language))
    ) {
      return false;
    }
    // Date filters compare whole calendar days at the venue, so the last day is included.
    const localDay = dateInTimeZone(new Date(card.startsAt), card.timezone || "UTC");
    if (from && /^\d{4}-\d{2}-\d{2}/.test(from) && localDay < from.slice(0, 10)) return false;
    if (to && /^\d{4}-\d{2}-\d{2}/.test(to) && localDay > to.slice(0, 10)) return false;
    return true;
  });

  const withDistances = filtered
    .map((card) => {
      let distanceMiles: number | null = null;
      if (searchCenter && card.lat !== null && card.lon !== null) {
        distanceMiles = Math.round(
          haversineMiles(searchCenter.lat, searchCenter.lon, card.lat, card.lon) * 10,
        ) / 10;
      }
      return { card, distanceMiles };
    })
    .filter((entry) => {
      if (searchCenter && !Number.isNaN(radius) && radius > 0) {
        // A card with no known location is not "nearby", except in a search for its own city.
        if (entry.distanceMiles === null) return !!city && (entry.card.city || "").toLowerCase() === city.trim().toLowerCase();
        return entry.distanceMiles <= radius;
      }
      if (city && !searchCenter) {
        const q = city.toLowerCase();
        return (
          (entry.card.city || "").toLowerCase().includes(q) ||
          entry.card.publicAddress.toLowerCase().includes(q)
        );
      }
      return true;
    });
  const sorted = sortCardResults(withDistances, helpNeeded);

  const countsMap = await getCardCountsMap(sorted.map((e) => e.card.id));

  const serialized = await Promise.all(
    sorted.map((entry) =>
      serializeCard(entry.card, {
        distanceMiles: entry.distanceMiles,
        includeIftar: "cached",
        counts: countsMap.get(entry.card.id),
      }),
    ),
  );

  res.json({
    cards: serialized,
    total: serialized.length,
    searchCenter,
  });
});

router.post("/cards", cardCreateRateLimiter, async (req, res) => {
  const parsed = CreateCardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check the required Welcome Card fields." });
    return;
  }

  const data = parsed.data;
  const inputError = cardInputError(data as Record<string, unknown>);
  if (inputError) {
    res.status(400).json({ error: inputError });
    return;
  }
  const legacyCountryCode = (data.country ?? "US").trim().toUpperCase();
  const countryCode = (data.countryCode ?? legacyCountryCode).trim().toUpperCase();
  if (data.countryCode !== undefined && data.country !== undefined && legacyCountryCode !== countryCode) {
    res.status(400).json({ error: "Country and country code must match." });
    return;
  }
  const countryConfig = getEnabledCountryConfig(countryCode);
  if (!countryConfig) {
    res.status(400).json({ error: "That country is not enabled yet." });
    return;
  }
  if (data.venueType !== "private_home" && data.publicAddress.trim().length < 4) {
    res.status(400).json({ error: "Enter a public venue address or mark the venue as a private home." });
    return;
  }
  if (
    data.recurrenceOption === "every_friday_ramadan" &&
    new Date(`${dateInTimeZone(new Date(data.startsAt), data.timezone)}T12:00:00Z`).getUTCDay() !== 5
  ) {
    res.status(400).json({ error: "Every Friday gatherings must start on a Friday." });
    return;
  }
  if (data.endsAt && new Date(data.endsAt).getTime() <= new Date(data.startsAt).getTime()) {
    res.status(400).json({ error: "Enter an end time after the gathering starts. For an overnight gathering, select the following date." });
    return;
  }
  const user = await getSessionUser(req);
  // Demo status comes from the signed-in identity, never the request body.
  const isDemo = Boolean(user?.isDemo);

  const shouldPublish = Boolean(data.publish) && Boolean(user);
  if (data.publish && !user) {
    res.status(401).json({ error: "Sign in or create a host account to publish your Welcome Card." });
    return;
  }

  let lat = data.lat ?? null;
  let lon = data.lon ?? null;
  let city = data.city ?? null;
  let region = data.region ?? null;
  let postalCode = data.postalCode ?? null;

  if ((lat === null || lon === null) && data.venueType !== "private_home") {
    const intlHint = countryCode === "US" ? null : normalizeCountryCode(countryCode);
    const geo = intlHint
      ? (postalCode ? await geocodeIntl(postalCode, intlHint) : null) ||
        (await geocodeIntl(data.publicAddress, intlHint)) ||
        (city ? await geocodeIntl(city, intlHint) : null)
      : // The full street address first; a ZIP centroid only as an approximate fallback.
        (await geocodeAddressWithCensus(data.publicAddress)) ||
        (postalCode ? lookupZipCentroid(postalCode) : null);
    if (geo) {
      lat = geo.lat;
      lon = geo.lon;
      city = city || geo.city;
      region = region || geo.region;
      postalCode = postalCode || geo.postalCode;
    }
  }

  const slug = `${slugify(data.title)}-${Math.random().toString(36).slice(2, 7)}`;
  const ramadanStartDate = data.ramadanStartDate ?? null;

  const [created] = await db
    .insert(cardsTable)
    .values({
      slug,
      hostId: user ? user.hostId : null,
      gatheringType: data.gatheringType,
      title: data.title.trim(),
      hostOrganization: data.hostOrganization.trim(),
      startsAt: new Date(data.startsAt),
      endsAt: data.endsAt ? new Date(data.endsAt) : null,
      timezone: data.timezone || "America/Detroit",
      recurrenceOption: data.recurrenceOption || "none",
      venueType: data.venueType || "public_venue",
      venueName: data.venueName.trim(),
      publicAddress: data.publicAddress.trim(),
      city,
      region,
      postalCode,
      country: countryCode,
      countryCode,
      locale: data.locale || countryConfig.locale,
      prayerMethod: data.prayerMethod ?? countryConfig.prayerMethod,
      ramadanStartBasis: resolveCardRamadanStartBasis(countryConfig, ramadanStartDate, data.ramadanStartBasis),
      ramadanStartDate,
      secondaryLanguage:
        typeof req.body?.secondaryLanguage === "string" &&
        ["ar", "es", "ur"].includes(req.body.secondaryLanguage)
          ? req.body.secondaryLanguage
          : null,
      lat,
      lon,
      whoIsWelcome: data.whoIsWelcome ?? [],
      registrationType: data.registrationType || "unknown",
      registrationUrl: data.registrationUrl || null,
      // Demo cards never take real place requests.
      requestsEnabled:
        !isDemo &&
        (Boolean(data.requestsEnabled) ||
          data.registrationType === "requests" ||
          data.registrationType === "request_a_place"),
      costType: data.costType || "unknown",
      costNote: data.costNote || null,
      arrivalNote: data.arrivalNote || null,
      entranceNote: data.entranceNote || null,
      comingAloneNote: data.comingAloneNote || null,
      welcomeContactRole: data.welcomeContactRole || null,
      helpNeeded: data.helpNeeded || null,
      dressNote: data.dressNote || null,
      childrenPolicy: data.childrenPolicy || null,
      accessibilityStepFree: data.accessibilityStepFree || "not_yet_confirmed",
      accessibilityRestroom: data.accessibilityRestroom || "not_yet_confirmed",
      accessibilitySeating: data.accessibilitySeating || "not_yet_confirmed",
      foodDietaryNote: data.foodDietaryNote || null,
      foodSource: data.foodSource || null,
      foodVendorName: data.foodVendorName || null,
      foodCertifier: data.foodCertifier || null,
      languages: data.languages ?? [],
      parkingTransitNote: data.parkingTransitNote || null,
      publicContactChannel: data.publicContactChannel || null,
      capacityStatus: data.capacityStatus ?? null,
      status: shouldPublish ? "published" : "draft",
      isDemo,
      confirmedAt: null,
    })
    .returning();

  const serialized = await serializeCard(created, { includeIftar: true });
  res.status(201).json(serialized);
});

router.get("/cards/:idOrSlug", async (req, res) => {
  const card = await findCardByIdOrSlug(req.params.idOrSlug);
  if (!card) {
    res.status(404).json({ error: "Welcome Card not found." });
    return;
  }

  const countsMap = await getCardCountsMap([card.id]);
  const serialized = await serializeCard(card, {
    includeIftar: true,
    counts: countsMap.get(card.id),
  });
  res.json(serialized);
});

router.get("/cards/:idOrSlug/ics", async (req, res) => {
  const card = await findCardByIdOrSlug(req.params.idOrSlug);
  if (!card) {
    res.status(404).json({ error: "Welcome Card not found." });
    return;
  }

  if (!canAttend(card)) {
    res.status(410).json({ error: "This gathering is no longer on the calendar." });
    return;
  }
  const baseUrl = publicBaseUrl(req);
  const ics = generateCardIcs(card, baseUrl);
  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${card.slug}.ics"`);
  res.send(ics);
});

router.get("/cards/:idOrSlug/image", heavyReadRateLimiter, async (req, res) => {
  const card = await findCardByIdOrSlug(String(req.params.idOrSlug));
  if (!card) {
    res.status(404).json({ error: "Welcome Card not found." });
    return;
  }

  const format = req.query.format === "og" ? "og" : "social";
  try {
    let bilingual = null;
    if (card.secondaryLanguage) {
      const [pack] = await db
        .select()
        .from(translationPacksTable)
        .where(eq(translationPacksTable.locale, card.secondaryLanguage))
        .limit(1);
      if (pack?.status === "approved") {
        bilingual = getBilingualPack(card.secondaryLanguage);
      }
    }
    const png = renderShareImagePng(card, format, bilingual);
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=300");
    res.setHeader("Content-Disposition", `inline; filename="${card.slug}-${format}.png"`);
    res.send(png);
  } catch (err) {
    req.log.error({ err, slug: card.slug }, "Failed to render share image");
    res.status(500).json({ error: "Failed to generate share image." });
  }
});

router.get("/cards/:idOrSlug/qr", async (req, res) => {
  const card = await findCardByIdOrSlug(req.params.idOrSlug);
  if (!card) {
    res.status(404).json({ error: "Welcome Card not found." });
    return;
  }

  const baseUrl = publicBaseUrl(req);
  const targetUrl = `${baseUrl}/ramadan/c/${card.slug}`;
  const svg = await generateQrSvg(targetUrl);
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.send(svg);
});

router.post("/cards/:id/events", eventRateLimiter, async (req, res) => {
  const parsed = RecordCardEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid event type." });
    return;
  }

  const card = await findCardByIdOrSlug(String(req.params.id));
  if (!card) {
    res.status(404).json({ error: "Welcome Card not found." });
    return;
  }

  // Demo cards are not counted.
  if (card.isDemo) {
    res.json({ views: 0, shares: 0, calendarAdds: 0, invitesCreated: 0 });
    return;
  }

  const today = dateInTimeZone(new Date(), card.timezone);
  await db
    .insert(cardEventsTable)
    .values({
      cardId: card.id,
      eventType: parsed.data.eventType,
      eventDate: today,
      count: 1,
    })
    .onConflictDoUpdate({
      target: [cardEventsTable.cardId, cardEventsTable.eventType, cardEventsTable.eventDate],
      set: {
        count: sql`${cardEventsTable.count} + 1`,
      },
    });

  const countsMap = await getCardCountsMap([card.id]);
  const trust = deriveTrustStatus(card);
  req.log.debug({ cardId: card.id, eventType: parsed.data.eventType, trust }, "Recorded aggregate card event");
  res.json(countsMap.get(card.id) || { views: 0, shares: 0, calendarAdds: 0, invitesCreated: 0 });
});

router.post("/cards/:id/belonging", interactionRateLimiter, async (req, res) => {
  const parsed = SubmitBelongingResponseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please select a response from 1 to 5 for each question." });
    return;
  }
  const card = await findCardByIdOrSlug(String(req.params.id));
  if (!card || card.isDemo || card.status !== "published") {
    res.status(404).json({ error: "Welcome Card not found." });
    return;
  }
  const eventEnd = card.endsAt ? new Date(card.endsAt) : new Date(new Date(card.startsAt).getTime() + 3 * 60 * 60 * 1000);
  if (Date.now() < eventEnd.getTime()) {
    res.status(403).json({ error: "Feedback opens after the gathering ends." });
    return;
  }
  const [created] = await db
    .insert(belongingResponsesTable)
    .values({
      cardId: card.id,
      deviceTokenHash: hashDeviceToken(parsed.data.deviceTokenHash),
      answerWelcome: parsed.data.answerWelcome,
      answerBelonging: parsed.data.answerBelonging,
    })
    .onConflictDoNothing()
    .returning({ cardId: belongingResponsesTable.cardId });
  if (!created) {
    res.status(409).json({ error: "This device has already responded." });
    return;
  }
  res.status(201).json({ accepted: true });
});

router.post("/cards/:id/report", reportRateLimiter, async (req, res) => {
  const card = await findCardByIdOrSlug(String(req.params.id));
  if (!card) {
    res.status(404).json({ error: "Welcome Card not found." });
    return;
  }

  const reason =
    typeof req.body?.reason === "string" && req.body.reason.trim()
      ? req.body.reason.trim().slice(0, 100)
      : "inaccurate_or_unsafe";
  const note =
    typeof req.body?.note === "string" && req.body.note.trim()
      ? req.body.note.trim().slice(0, 500)
      : null;

  // Cap open reports per card so the review queue cannot be flooded.
  const open = await db
    .select({ id: cardReportsTable.id })
    .from(cardReportsTable)
    .where(and(eq(cardReportsTable.cardId, card.id), isNull(cardReportsTable.clearedAt)));
  if (open.length < MAX_OPEN_REPORTS_PER_CARD) {
    await db.insert(cardReportsTable).values({ cardId: card.id, reason, note });
  }

  res.status(201).json({
    ok: true,
    message: "Thank you. A reviewer will look at this card.",
  });
});

export default router;
