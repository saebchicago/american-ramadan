import { Router, type IRouter } from "express";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import {
  db,
  cardsTable,
  cardReportsTable,
  cardSeriesTable,
  firstTimeGuidesTable,
  requestsTable,
  belongingResponsesTable,
} from "@workspace/db";
import {
  CreateCardSeriesBody,
  RunIntakeAssistBody,
  UpdateGuideStatusBody,
  UpdateHostCardBody,
  UpdateHostRequestStatusBody,
  UpdateSeriesNightsBody,
} from "@workspace/api-zod";
import { getSessionUser } from "../lib/auth";
import { getCardCountsMap, serializeCard } from "../lib/card-serializer";
import { isIntakeAssistEnabled, parseFlyerText } from "../lib/intake-assist";
import { KEY_CONFIRMATION_FIELDS, slugify } from "../lib/trust";
import { dateInTimeZone } from "../lib/local-date";
import { geocodeAddressWithCensus, geocodeIntl, lookupZipCentroid } from "../lib/geocode";
import { normalizeCountryCode } from "../lib/postal";
import { cardInputError } from "../lib/input-guards";
import { getEnabledCountryConfig } from "../config/countries";

const router: IRouter = Router();

router.get("/host/cards", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Please sign in to access the Host Dashboard." });
    return;
  }

  const cards = await db
    .select()
    .from(cardsTable)
    .where(eq(cardsTable.hostId, user.hostId))
    .orderBy(desc(cardsTable.updatedAt));

  const series = await db
    .select()
    .from(cardSeriesTable)
    .where(eq(cardSeriesTable.hostId, user.hostId))
    .orderBy(desc(cardSeriesTable.createdAt));

  const guides =
    user.role === "admin"
      ? await db.select().from(firstTimeGuidesTable)
      : (await db.select().from(firstTimeGuidesTable)).filter((g) => g.status === "approved");

  const countsMap = await getCardCountsMap(cards.map((c) => c.id));
  const belongingRows = await db
    .select({
      cardId: belongingResponsesTable.cardId,
      responseCount: sql<number>`count(*)::int`,
      welcomeAverage: sql<number>`round(avg(${belongingResponsesTable.answerWelcome})::numeric, 1)::float8`,
      belongingAverage: sql<number>`round(avg(${belongingResponsesTable.answerBelonging})::numeric, 1)::float8`,
    })
    .from(belongingResponsesTable)
    .groupBy(belongingResponsesTable.cardId);
  const belongingMap = new Map(belongingRows.filter((row) => row.responseCount >= 5).map((row) => [row.cardId, row]));
  const serializedCards = await Promise.all(
    cards.map((c) =>
      serializeCard(c, {
        hostSlug: user.hostSlug,
        includeIftar: false,
        includePrivateDetails: true,
        counts: countsMap.get(c.id),
        ...(belongingMap.has(c.id) ? { belongingSummary: belongingMap.get(c.id) } : {}),
      }),
    ),
  );

  res.json({
    host: user,
    cards: serializedCards,
    series: series.map((s) => ({
      id: s.id,
      hostId: s.hostId,
      title: s.title,
      recurrencePattern: s.recurrencePattern,
      startDate: s.startDate,
      endDate: s.endDate,
      timezone: s.timezone,
      nightOverrides: s.nightOverrides ?? {},
    })),
    guides: guides.map((g) => ({
      slug: g.slug,
      title: g.title,
      summary: g.summary,
      bodyMarkdown: g.bodyMarkdown,
      status: g.status,
      approvedAt: g.approvedAt ? new Date(g.approvedAt).toISOString() : null,
      updatedAt: new Date(g.updatedAt).toISOString(),
    })),
    intakeAssistEnabled: isIntakeAssistEnabled(),
  });
});

router.patch("/host/cards/:id", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const parsed = UpdateHostCardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid card update payload." });
    return;
  }
  const [existing] = await db
    .select()
    .from(cardsTable)
    .where(and(eq(cardsTable.id, req.params.id), eq(cardsTable.hostId, user.hostId)))
    .limit(1);

  if (!existing) {
    res.status(404).json({ error: "Card not found or not owned by your host account." });
    return;
  }

  const data = parsed.data;
  const inputError = cardInputError(data as Record<string, unknown>);
  if (inputError) {
    res.status(400).json({ error: inputError });
    return;
  }
  if (data.status !== undefined && !["draft", "published", "cancelled"].includes(data.status)) {
    res.status(400).json({ error: "Invalid card status." });
    return;
  }
  const adminTrustFieldsRequested = data.adminTrustStatus !== undefined || data.publicSourceUrl !== undefined;
  if (adminTrustFieldsRequested && user.role !== "admin") {
    res.status(403).json({ error: "Only an administrator can set public-source or historical labels." });
    return;
  }
  const nextAdminTrustStatus = data.adminTrustStatus !== undefined ? data.adminTrustStatus : existing.adminTrustStatus;
  const nextSourceUrl = data.publicSourceUrl !== undefined ? data.publicSourceUrl?.trim() || null : existing.publicSourceUrl;
  const sourceUrlIsPublicHttp = (value: string | null) => {
    if (!value) return false;
    try {
      const protocol = new URL(value).protocol;
      return protocol === "https:" || protocol === "http:";
    } catch {
      return false;
    }
  };
  if (nextAdminTrustStatus === "public_source" && !sourceUrlIsPublicHttp(nextSourceUrl)) {
    res.status(400).json({ error: "Add a public announcement link before selecting Public source." });
    return;
  }
  const historyCheckStartsAt = data.startsAt ? new Date(data.startsAt) : new Date(existing.startsAt);
  const nextEndsAt = data.endsAt !== undefined ? (data.endsAt ? new Date(data.endsAt) : null) : existing.endsAt;
  if (nextEndsAt && nextEndsAt.getTime() <= historyCheckStartsAt.getTime()) {
    res.status(400).json({ error: "Enter an end time after the gathering starts. For an overnight gathering, select the following date." });
    return;
  }
  const eventEndsAt = nextEndsAt ?? new Date(historyCheckStartsAt.getTime() + 4 * 60 * 60 * 1000);
  if (nextAdminTrustStatus === "previous_ramadan" && eventEndsAt.getTime() >= Date.now()) {
    res.status(400).json({ error: "Previous Ramadan is only for past programs." });
    return;
  }
  const legacyCountryCode = data.country?.trim().toUpperCase();
  const requestedCountryCode = (data.countryCode ?? legacyCountryCode ?? existing.countryCode).trim().toUpperCase();
  if (data.countryCode !== undefined && legacyCountryCode !== undefined && legacyCountryCode !== requestedCountryCode) {
    res.status(400).json({ error: "Country and country code must match." });
    return;
  }
  const countryConfig = getEnabledCountryConfig(requestedCountryCode);
  if (!countryConfig) {
    res.status(400).json({ error: "That country is not enabled yet." });
    return;
  }
  const nextVenueType = data.venueType ?? existing.venueType;
  const nextPublicAddress = data.publicAddress ?? existing.publicAddress;
  if (nextVenueType !== "private_home" && nextPublicAddress.trim().length < 4) {
    res.status(400).json({ error: "Enter a public venue address or mark the venue as a private home." });
    return;
  }
  const nextRecurrence = data.recurrenceOption ?? existing.recurrenceOption;
  const nextStartsAt = data.startsAt ? new Date(data.startsAt) : new Date(existing.startsAt);
  const nextTimezone = data.timezone ?? existing.timezone;
  if (
    nextRecurrence === "every_friday_ramadan" &&
    new Date(`${dateInTimeZone(nextStartsAt, nextTimezone)}T12:00:00Z`).getUTCDay() !== 5
  ) {
    res.status(400).json({ error: "Every Friday gatherings must start on a Friday." });
    return;
  }
  const inferredHostDateBasisChanged =
    Boolean(data.ramadanStartDate) &&
    data.ramadanStartBasis === undefined &&
    existing.ramadanStartBasis !== "host_date";
  const keyFieldChanged = inferredHostDateBasisChanged || KEY_CONFIRMATION_FIELDS.some((key) => {
    const incoming = data[key as keyof typeof data];
    if (incoming === undefined) return false;
    const current = existing[key as keyof typeof existing];
    return JSON.stringify(incoming) !== JSON.stringify(current);
  });

  const updatePayload: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (data.gatheringType !== undefined) updatePayload.gatheringType = data.gatheringType;
  if (data.title !== undefined) updatePayload.title = data.title.trim();
  if (data.hostOrganization !== undefined) updatePayload.hostOrganization = data.hostOrganization.trim();
  if (data.startsAt !== undefined) updatePayload.startsAt = new Date(data.startsAt);
  if (data.endsAt !== undefined) updatePayload.endsAt = data.endsAt ? new Date(data.endsAt) : null;
  if (data.timezone !== undefined) updatePayload.timezone = data.timezone;
  if (data.recurrenceOption !== undefined) updatePayload.recurrenceOption = data.recurrenceOption;
  if (data.venueType !== undefined) updatePayload.venueType = data.venueType;
  if (data.venueName !== undefined) updatePayload.venueName = data.venueName.trim();
  if (data.publicAddress !== undefined) updatePayload.publicAddress = data.publicAddress.trim();
  if (data.city !== undefined) updatePayload.city = data.city;
  if (data.region !== undefined) updatePayload.region = data.region;
  if (data.postalCode !== undefined) updatePayload.postalCode = data.postalCode;
  if (data.country !== undefined) updatePayload.country = data.country;
  if (data.countryCode !== undefined || data.country !== undefined) {
    updatePayload.country = requestedCountryCode;
    updatePayload.countryCode = requestedCountryCode;
  }
  if (data.locale !== undefined) updatePayload.locale = data.locale;
  if (data.prayerMethod !== undefined) updatePayload.prayerMethod = data.prayerMethod;
  if (data.ramadanStartBasis !== undefined) {
    updatePayload.ramadanStartBasis = data.ramadanStartBasis;
  } else if (data.ramadanStartDate) {
    updatePayload.ramadanStartBasis = "host_date";
  }
  if (data.ramadanStartDate !== undefined) updatePayload.ramadanStartDate = data.ramadanStartDate;
  if (req.body?.secondaryLanguage !== undefined) {
    const sl = req.body.secondaryLanguage;
    updatePayload.secondaryLanguage =
      typeof sl === "string" && ["ar", "es", "ur"].includes(sl) ? sl : null;
  }
  if (data.whoIsWelcome !== undefined) updatePayload.whoIsWelcome = data.whoIsWelcome;
  if (data.registrationType !== undefined) updatePayload.registrationType = data.registrationType;
  if (data.registrationUrl !== undefined) updatePayload.registrationUrl = data.registrationUrl;
  if (data.requestsEnabled !== undefined) updatePayload.requestsEnabled = data.requestsEnabled;
  if (data.costType !== undefined) updatePayload.costType = data.costType;
  if (data.costNote !== undefined) updatePayload.costNote = data.costNote;
  if (data.arrivalNote !== undefined) updatePayload.arrivalNote = data.arrivalNote;
  if (data.entranceNote !== undefined) updatePayload.entranceNote = data.entranceNote;
  if (data.comingAloneNote !== undefined) updatePayload.comingAloneNote = data.comingAloneNote;
  if (data.welcomeContactRole !== undefined) updatePayload.welcomeContactRole = data.welcomeContactRole;
  if (data.helpNeeded !== undefined) updatePayload.helpNeeded = data.helpNeeded;
  if (data.dressNote !== undefined) updatePayload.dressNote = data.dressNote;
  if (data.childrenPolicy !== undefined) updatePayload.childrenPolicy = data.childrenPolicy;
  if (data.accessibilityStepFree !== undefined) updatePayload.accessibilityStepFree = data.accessibilityStepFree;
  if (data.accessibilityRestroom !== undefined) updatePayload.accessibilityRestroom = data.accessibilityRestroom;
  if (data.accessibilitySeating !== undefined) updatePayload.accessibilitySeating = data.accessibilitySeating;
  if (data.foodDietaryNote !== undefined) updatePayload.foodDietaryNote = data.foodDietaryNote;
  if (data.foodSource !== undefined) updatePayload.foodSource = data.foodSource;
  if (data.foodVendorName !== undefined) updatePayload.foodVendorName = data.foodVendorName;
  if (data.foodCertifier !== undefined) updatePayload.foodCertifier = data.foodCertifier;
  if (data.languages !== undefined) updatePayload.languages = data.languages;
  if (data.parkingTransitNote !== undefined) updatePayload.parkingTransitNote = data.parkingTransitNote;
  if (data.publicContactChannel !== undefined) updatePayload.publicContactChannel = data.publicContactChannel;
  if (data.adminTrustStatus !== undefined) updatePayload.adminTrustStatus = data.adminTrustStatus;
  if (data.publicSourceUrl !== undefined) updatePayload.publicSourceUrl = data.publicSourceUrl?.trim() || null;
  if (data.capacityStatus !== undefined) updatePayload.capacityStatus = data.capacityStatus;
  // A host's own card carries no outside source. An archived record keeps its source.
  if (data.adminTrustStatus === null) updatePayload.publicSourceUrl = null;
  if (data.adminTrustStatus === "previous_ramadan" || data.adminTrustStatus === "public_source") {
    const nextSource = data.publicSourceUrl !== undefined ? data.publicSourceUrl?.trim() : existing.publicSourceUrl?.trim();
    if (!nextSource || !/^https:\/\//.test(nextSource)) {
      res.status(400).json({ error: "A sourced record needs its announcement link, starting with https://" });
      return;
    }
  }
  if (data.status !== undefined) updatePayload.status = data.status;

  if (keyFieldChanged) {
    updatePayload.keyFieldsUpdatedAt = new Date();
  }

  // A moved venue gets a fresh pin, or none, never the old one.
  const addressChanged =
    (data.publicAddress !== undefined && data.publicAddress.trim() !== existing.publicAddress) ||
    (data.postalCode !== undefined && (data.postalCode ?? null) !== existing.postalCode) ||
    (data.venueType !== undefined && data.venueType !== existing.venueType);
  if (addressChanged) {
    let point: { lat: number; lon: number } | null = null;
    if (nextVenueType !== "private_home") {
      const postal = (data.postalCode !== undefined ? data.postalCode : existing.postalCode) ?? null;
      const intl = requestedCountryCode === "US" ? null : normalizeCountryCode(requestedCountryCode);
      point = intl
        ? (await geocodeIntl(nextPublicAddress, intl).catch(() => null)) || (postal ? await geocodeIntl(postal, intl).catch(() => null) : null)
        : (await geocodeAddressWithCensus(nextPublicAddress).catch(() => null)) || (postal ? lookupZipCentroid(postal) : null);
    }
    updatePayload.lat = point?.lat ?? null;
    updatePayload.lon = point?.lon ?? null;
  }

  const [updated] = await db
    .update(cardsTable)
    .set(updatePayload)
    .where(and(eq(cardsTable.id, existing.id), eq(cardsTable.hostId, user.hostId)))
    .returning();

  const countsMap = await getCardCountsMap([updated.id]);
  res.json(
    await serializeCard(updated, {
      hostSlug: user.hostSlug,
      counts: countsMap.get(updated.id),
    }),
  );
});

router.post("/host/cards/:id/duplicate", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const [source] = await db
    .select()
    .from(cardsTable)
    .where(and(eq(cardsTable.id, req.params.id), eq(cardsTable.hostId, user.hostId)))
    .limit(1);

  if (!source) {
    res.status(404).json({ error: "Card not found or not owned by your host account." });
    return;
  }

  const newTitle = `${source.title} (Copy)`;
  const newSlug = `${slugify(newTitle)}-${Math.random().toString(36).slice(2, 7)}`;

  const [created] = await db
    .insert(cardsTable)
    .values({
      ...source,
      id: undefined,
      slug: newSlug,
      title: newTitle,
      status: "draft",
      isDemo: source.isDemo,
      confirmedAt: null,
      keyFieldsUpdatedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  res.status(201).json(await serializeCard(created, { hostSlug: user.hostSlug }));
});

router.post("/host/cards/:id/confirm", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const now = new Date();
  const [updated] = await db
    .update(cardsTable)
    .set({
      status: "published",
      confirmedAt: now,
      keyFieldsUpdatedAt: null,
      updatedAt: now,
    })
    .where(and(eq(cardsTable.id, req.params.id), eq(cardsTable.hostId, user.hostId)))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Card not found or not owned by your host account." });
    return;
  }

  const countsMap = await getCardCountsMap([updated.id]);
  res.json(
    await serializeCard(updated, {
      hostSlug: user.hostSlug,
      counts: countsMap.get(updated.id),
    }),
  );
});

router.post("/host/cards/:id/cancel", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const [updated] = await db
    .update(cardsTable)
    .set({
      status: "cancelled",
      updatedAt: new Date(),
    })
    .where(and(eq(cardsTable.id, req.params.id), eq(cardsTable.hostId, user.hostId)))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Card not found or not owned by your host account." });
    return;
  }

  const countsMap = await getCardCountsMap([updated.id]);
  res.json(
    await serializeCard(updated, {
      hostSlug: user.hostSlug,
      counts: countsMap.get(updated.id),
    }),
  );
});

router.post("/host/series", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const parsed = CreateCardSeriesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please provide valid series details." });
    return;
  }
  if (
    parsed.data.recurrencePattern === "weekly" &&
    new Date(`${parsed.data.startDate}T12:00:00Z`).getUTCDay() !== 5
  ) {
    res.status(400).json({ error: "Weekly series must start on a Friday." });
    return;
  }

  const [created] = await db
    .insert(cardSeriesTable)
    .values({
      hostId: user.hostId,
      title: parsed.data.title.trim(),
      recurrencePattern: parsed.data.recurrencePattern,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      timezone: parsed.data.timezone,
      nightOverrides: {},
    })
    .returning();

  res.status(201).json({
    id: created.id,
    hostId: created.hostId,
    title: created.title,
    recurrencePattern: created.recurrencePattern,
    startDate: created.startDate,
    endDate: created.endDate,
    timezone: created.timezone,
    nightOverrides: created.nightOverrides ?? {},
  });
});

router.patch("/host/series/:id/nights", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const parsed = UpdateSeriesNightsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid night overrides." });
    return;
  }

  const [updated] = await db
    .update(cardSeriesTable)
    .set({
      nightOverrides: parsed.data.nightOverrides,
      updatedAt: new Date(),
    })
    .where(and(eq(cardSeriesTable.id, req.params.id), eq(cardSeriesTable.hostId, user.hostId)))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Series not found or not owned by your host account." });
    return;
  }

  res.json({
    id: updated.id,
    hostId: updated.hostId,
    title: updated.title,
    recurrencePattern: updated.recurrencePattern,
    startDate: updated.startDate,
    endDate: updated.endDate,
    timezone: updated.timezone,
    nightOverrides: updated.nightOverrides ?? {},
  });
});

router.get("/host/cards/:id/requests", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const [card] = await db
    .select({ id: cardsTable.id })
    .from(cardsTable)
    .where(and(eq(cardsTable.id, req.params.id), eq(cardsTable.hostId, user.hostId)))
    .limit(1);

  if (!card) {
    res.status(404).json({ error: "Card not found or not owned by your host account." });
    return;
  }

  const rows = await db
    .select()
    .from(requestsTable)
    .where(eq(requestsTable.cardId, card.id))
    .orderBy(desc(requestsTable.createdAt));

  res.json(
    rows.map((r) => ({
      id: r.id,
      cardId: r.cardId,
      guestName: r.guestName,
      contactValue: r.contactValue,
      partySize: r.partySize,
      note: r.note,
      status: r.status,
      deleteAfter: new Date(r.deleteAfter).toISOString(),
      createdAt: new Date(r.createdAt).toISOString(),
    })),
  );
});

router.patch("/host/requests/:id", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const parsed = UpdateHostRequestStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request status." });
    return;
  }

  const [reqRow] = await db
    .select({
      request: requestsTable,
      cardHostId: cardsTable.hostId,
    })
    .from(requestsTable)
    .innerJoin(cardsTable, eq(requestsTable.cardId, cardsTable.id))
    .where(eq(requestsTable.id, req.params.id))
    .limit(1);

  if (!reqRow || reqRow.cardHostId !== user.hostId) {
    res.status(404).json({ error: "Request not found or not owned by your host account." });
    return;
  }

  const [updated] = await db
    .update(requestsTable)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(eq(requestsTable.id, reqRow.request.id))
    .returning();

  res.json({
    id: updated.id,
    cardId: updated.cardId,
    guestName: updated.guestName,
    contactValue: updated.contactValue,
    partySize: updated.partySize,
    note: updated.note,
    status: updated.status,
    deleteAfter: new Date(updated.deleteAfter).toISOString(),
    createdAt: new Date(updated.createdAt).toISOString(),
  });
});

router.patch("/admin/guides/:slug", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Admin permission required to approve first-time guides." });
    return;
  }

  const parsed = UpdateGuideStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid guide status." });
    return;
  }

  const now = new Date();
  const [updated] = await db
    .update(firstTimeGuidesTable)
    .set({
      status: parsed.data.status,
      approvedAt: parsed.data.status === "approved" ? now : null,
      updatedAt: now,
    })
    .where(eq(firstTimeGuidesTable.slug, req.params.slug))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Guide not found." });
    return;
  }

  res.json({
    slug: updated.slug,
    title: updated.title,
    summary: updated.summary,
    bodyMarkdown: updated.bodyMarkdown,
    status: updated.status,
    approvedAt: updated.approvedAt ? new Date(updated.approvedAt).toISOString() : null,
    updatedAt: new Date(updated.updatedAt).toISOString(),
  });
});

router.post("/host/intake-assist", async (req, res) => {
  if (!isIntakeAssistEnabled()) {
    res.status(403).json({ error: "Intake assist is currently disabled by feature flag." });
    return;
  }

  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  const parsed = RunIntakeAssistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Paste at least 10 characters of flyer text." });
    return;
  }

  res.json(parseFlyerText(parsed.data.rawText));
});

router.get("/admin/reports", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Admin permission required." });
    return;
  }

  const rows = await db
    .select({
      report: cardReportsTable,
      cardTitle: cardsTable.title,
      cardSlug: cardsTable.slug,
    })
    .from(cardReportsTable)
    .innerJoin(cardsTable, eq(cardReportsTable.cardId, cardsTable.id))
    .where(isNull(cardReportsTable.clearedAt))
    .orderBy(desc(cardReportsTable.createdAt));

  res.json(
    rows.map((r) => ({
      id: r.report.id,
      cardId: r.report.cardId,
      cardTitle: r.cardTitle,
      cardSlug: r.cardSlug,
      reason: r.report.reason,
      note: r.report.note,
      createdAt: new Date(r.report.createdAt).toISOString(),
    })),
  );
});

router.post("/admin/cards/:id/clear-reports", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Admin permission required." });
    return;
  }

  await db
    .update(cardReportsTable)
    .set({ clearedAt: new Date() })
    .where(and(eq(cardReportsTable.cardId, req.params.id), isNull(cardReportsTable.clearedAt)));

  res.json({ ok: true });
});

export default router;
