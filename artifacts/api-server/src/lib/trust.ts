import type { Card } from "@workspace/db";

export type TrustStatus =
  | "listed_osm_unconfirmed"
  | "sample"
  | "draft"
  | "host_confirmed"
  | "needs_reconfirmation"
  | "cancelled_expired"
  | "public_source"
  | "previous_ramadan";

export const TRUST_LEGEND =
  "Host-confirmed means the host stated these details on that date. It is not a safety guarantee, background check, religious endorsement, or accessibility inspection.";

export const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
/** The one fallback length used when a card has no end time: for lifecycle only, never shown as fact. */
export const DEFAULT_DURATION_MS = 4 * 60 * 60 * 1000;

export const GATHERING_TYPES = [
  { id: "community_iftar", label: "Community iftar" },
  { id: "iftar", label: "Community iftar" },
  { id: "open_iftar", label: "Open iftar (all faiths welcome)" },
  { id: "workplace_open_iftar", label: "Open iftar at work" },
  { id: "school_campus_open_iftar", label: "Open iftar at school or campus" },
  { id: "civic_interfaith_open_iftar", label: "Civic or interfaith open iftar" },
  { id: "interfaith_iftar", label: "Open iftar (all faiths welcome)" },
  { id: "new_muslim_iftar", label: "New Muslim / newcomer iftar" },
  { id: "convert_support", label: "New Muslim / newcomer iftar" },
  { id: "campus_iftar", label: "Campus iftar" },
  { id: "womens_family", label: "Women's or family gathering" },
  { id: "free_meal_distribution", label: "Free iftar meal distribution" },
  { id: "community_meal", label: "Free iftar meal distribution" },
  { id: "taraweeh", label: "Taraweeh night" },
  { id: "eid_celebration", label: "Eid prayer and celebration" },
  { id: "eid", label: "Eid prayer and celebration" },
  { id: "jumuah_welcome", label: "Jumu'ah (Friday prayer) welcome" },
  { id: "jummah", label: "Jumu'ah (Friday prayer) welcome" },
  { id: "community_dinner_class", label: "Community dinner or class" },
  { id: "study_circle", label: "Community dinner or class" },
  { id: "open_mosque", label: "Open mosque welcome" },
  { id: "other", label: "Community gathering" },
] as const;

export const LEGACY_GATHERING_TYPE_ALIASES: Record<string, string> = {
  iftar: "community_iftar",
  interfaith_iftar: "open_iftar",
  convert_support: "new_muslim_iftar",
  community_meal: "free_meal_distribution",
  jummah: "jumuah_welcome",
  eid: "eid_celebration",
};

export function matchesGatheringType(storedType: string, selectedType: string): boolean {
  return storedType === selectedType || LEGACY_GATHERING_TYPE_ALIASES[storedType] === selectedType;
}

export const KEY_CONFIRMATION_FIELDS = [
  "startsAt",
  "endsAt",
  "timezone",
  "countryCode",
  "prayerMethod",
  "ramadanStartBasis",
  "ramadanStartDate",
  "venueName",
  "publicAddress",
  "whoIsWelcome",
  "registrationType",
  "registrationUrl",
  "costType",
  "accessibilityStepFree",
  "accessibilityRestroom",
  "accessibilitySeating",
] as const;

/** Public records remain readable after their event, but attendance actions end. */
export function canAttend(card: Card, now = new Date()): boolean {
  if (card.status !== "published" || card.adminTrustStatus === "previous_ramadan") return false;
  const end = card.endsAt ? new Date(card.endsAt).getTime() : new Date(card.startsAt).getTime() + DEFAULT_DURATION_MS;
  return end > now.getTime();
}

export function deriveTrustStatus(card: Card, now = new Date()): TrustStatus {
  if (card.isDemo) {
    return "sample";
  }
  if (card.status === "draft") {
    return "draft";
  }
  if (card.status === "cancelled") {
    return "cancelled_expired";
  }
  if (card.adminTrustStatus === "previous_ramadan") {
    return "previous_ramadan";
  }
  const endBoundary = card.endsAt
    ? new Date(card.endsAt)
    : new Date(new Date(card.startsAt).getTime() + DEFAULT_DURATION_MS);

  if (card.adminTrustStatus === "public_source" && card.publicSourceUrl?.trim()) {
    // Once the announced gathering has ended it stays as a sourced record, not a current listing.
    return endBoundary.getTime() < now.getTime() ? "previous_ramadan" : "public_source";
  }

  if (endBoundary.getTime() < now.getTime()) {
    return "cancelled_expired";
  }

  if (!card.confirmedAt) {
    return "needs_reconfirmation";
  }

  const confirmedMs = new Date(card.confirmedAt).getTime();
  if (now.getTime() - confirmedMs > FOURTEEN_DAYS_MS) {
    return "needs_reconfirmation";
  }

  if (
    card.keyFieldsUpdatedAt &&
    new Date(card.keyFieldsUpdatedAt).getTime() > confirmedMs
  ) {
    return "needs_reconfirmation";
  }

  return "host_confirmed";
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "gathering";
}

export function haversineMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 3958.8;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getGatheringTypeLabel(type: string): string {
  const found = GATHERING_TYPES.find((t) => t.id === type);
  return found ? found.label : type;
}
