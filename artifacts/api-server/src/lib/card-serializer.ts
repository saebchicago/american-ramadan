import { eq, sql } from "drizzle-orm";
import { db, cardEventsTable, hostsTable, type Card } from "@workspace/db";
import { deriveTrustStatus } from "./trust";
import { getCachedIftarTime } from "./iftar";
import { dateInTimeZone } from "./local-date";

export async function getCardCountsMap(cardIds: string[]): Promise<
  Map<string, { views: number; shares: number; calendarAdds: number; invitesCreated: number }>
> {
  const map = new Map<
    string,
    { views: number; shares: number; calendarAdds: number; invitesCreated: number }
  >();
  if (cardIds.length === 0) return map;

  for (const id of cardIds) {
    map.set(id, { views: 0, shares: 0, calendarAdds: 0, invitesCreated: 0 });
  }

  const rows = await db
    .select({
      cardId: cardEventsTable.cardId,
      eventType: cardEventsTable.eventType,
      total: sql<number>`coalesce(sum(${cardEventsTable.count}), 0)::int`,
    })
    .from(cardEventsTable)
    .groupBy(cardEventsTable.cardId, cardEventsTable.eventType);

  for (const row of rows) {
    const entry = map.get(row.cardId);
    if (!entry) continue;
    if (row.eventType === "view") entry.views = row.total;
    if (row.eventType === "share") entry.shares = row.total;
    if (row.eventType === "calendar_add") entry.calendarAdds = row.total;
    if (row.eventType === "invite_created") entry.invitesCreated = row.total;
  }

  return map;
}

export async function serializeCard(
  card: Card,
  opts?: {
    hostSlug?: string | null;
    distanceMiles?: number | null;
    includeIftar?: boolean | "cached";
    includePrivateDetails?: boolean;
    counts?: { views: number; shares: number; calendarAdds: number; invitesCreated: number };
    belongingSummary?: { responseCount: number; welcomeAverage: number; belongingAverage: number };
  },
) {
  let hostSlug = opts?.hostSlug ?? null;
  if (hostSlug === null && card.hostId) {
    const [h] = await db
      .select({ slug: hostsTable.slug })
      .from(hostsTable)
      .where(eq(hostsTable.id, card.hostId))
      .limit(1);
    hostSlug = h?.slug ?? null;
  }

  let iftarTime = null;
  if (opts?.includeIftar && card.lat !== null && card.lon !== null) {
    const localDate = dateInTimeZone(new Date(card.startsAt), card.timezone);
    iftarTime = await getCachedIftarTime(card.lat, card.lon, localDate, card.prayerMethod, opts.includeIftar === "cached");
  }

  const trustStatus = deriveTrustStatus(card);
  return {
    id: card.id,
    slug: card.slug,
    hostId: card.hostId,
    hostSlug,
    seriesId: card.seriesId,
    gatheringType: card.gatheringType,
    title: card.title,
    hostOrganization: card.hostOrganization,
    startsAt: new Date(card.startsAt).toISOString(),
    endsAt: card.endsAt ? new Date(card.endsAt).toISOString() : null,
    timezone: card.timezone,
    recurrenceOption: card.recurrenceOption,
    venueType: card.venueType,
    venueName: card.venueName,
    publicAddress: card.venueType === "private_home" && !opts?.includePrivateDetails ? "" : card.publicAddress,
    city: card.city,
    region: card.region,
    postalCode: card.venueType === "private_home" && !opts?.includePrivateDetails ? null : card.postalCode,
    country: card.country,
    countryCode: card.countryCode,
    locale: card.locale,
    prayerMethod: card.prayerMethod,
    ramadanStartBasis: card.ramadanStartBasis,
    ramadanStartDate: card.ramadanStartDate,
    secondaryLanguage: card.secondaryLanguage ?? null,
    lat: card.venueType === "private_home" && !opts?.includePrivateDetails ? null : card.lat,
    lon: card.venueType === "private_home" && !opts?.includePrivateDetails ? null : card.lon,
    whoIsWelcome: card.whoIsWelcome ?? [],
    registrationType: card.registrationType,
    registrationUrl: card.registrationUrl,
    requestsEnabled: card.requestsEnabled,
    costType: card.costType,
    costNote: card.costNote,
    arrivalNote: card.arrivalNote,
    entranceNote: card.entranceNote,
    comingAloneNote: card.comingAloneNote,
    welcomeContactRole: card.welcomeContactRole,
    helpNeeded: card.helpNeeded,
    dressNote: card.dressNote,
    childrenPolicy: card.childrenPolicy,
    accessibilityStepFree: card.accessibilityStepFree as "confirmed" | "not_yet_confirmed",
    accessibilityRestroom: card.accessibilityRestroom as "confirmed" | "not_yet_confirmed",
    accessibilitySeating: card.accessibilitySeating as "confirmed" | "not_yet_confirmed",
    foodDietaryNote: card.foodDietaryNote,
    foodSource: card.foodSource,
    foodVendorName: card.foodVendorName,
    foodCertifier: card.foodCertifier,
    languages: card.languages ?? [],
    parkingTransitNote: card.parkingTransitNote,
    publicContactChannel: card.publicContactChannel,
    publicSourceUrl: trustStatus === "public_source" || trustStatus === "previous_ramadan" ? card.publicSourceUrl : null,
    capacityStatus: card.capacityStatus ?? null,
    status: card.status,
    isDemo: card.isDemo,
    confirmedAt: card.confirmedAt ? new Date(card.confirmedAt).toISOString() : null,
    keyFieldsUpdatedAt: card.keyFieldsUpdatedAt ? new Date(card.keyFieldsUpdatedAt).toISOString() : null,
    trustStatus,
    distanceMiles: opts?.distanceMiles ?? null,
    iftarTime,
    counts: opts?.counts ?? { views: 0, shares: 0, calendarAdds: 0, invitesCreated: 0 },
    belongingSummary: opts?.belongingSummary,
    createdAt: new Date(card.createdAt).toISOString(),
    updatedAt: new Date(card.updatedAt).toISOString(),
  };
}
