export const OSM_ATTRIBUTION =
  "© OpenStreetMap contributors, available under the Open Database License (https://www.openstreetmap.org/copyright)";

export const OSM_TRUST_LABEL =
  "Listed from OpenStreetMap, not confirmed by this community";

export const OSM_COPYRIGHT_URL = "https://www.openstreetmap.org/copyright";

export const OSM_PLACES_DEFAULT_LIMIT = 30;
export const OSM_PLACES_MAX_LIMIT = 200;

export function formatOsmPlaceAddress(
  address?: string | null,
  city?: string | null,
  region?: string | null,
): string {
  const parts: string[] = [];
  const seen = new Set<string>();
  for (const part of (address ?? "").split(",")) {
    const value = part.trim();
    const key = value.toLocaleLowerCase().replace(/\s+/g, " ");
    if (value && !seen.has(key)) {
      parts.push(value);
      seen.add(key);
    }
  }

  const contains = (value?: string | null) => {
    const target = value?.trim().toLocaleLowerCase().replace(/\s+/g, " ");
    return Boolean(target && parts.some((part) => {
      const normalized = part.toLocaleLowerCase().replace(/\s+/g, " ");
      return normalized === target || ` ${normalized} `.includes(` ${target} `);
    }));
  };

  if (city?.trim() && !contains(city)) {
    parts.push(city.trim());
    seen.add(city.trim().toLocaleLowerCase().replace(/\s+/g, " "));
  }
  if (region?.trim() && !contains(region)) {
    const regionKey = region.trim().toLocaleLowerCase().replace(/\s+/g, " ");
    if (!seen.has(regionKey)) parts.push(region.trim());
  }

  if (!city?.trim() && parts.length === 1 && region?.trim()) {
    const onlyPart = parts[0]!.toLocaleLowerCase().replace(/\s+/g, " ");
    const regionKey = region.trim().toLocaleLowerCase().replace(/\s+/g, " ");
    if (onlyPart === regionKey) return "";
  }
  return parts.join(", ");
}

export function isWelcomeDirectoryPlace(place: {
  kind: string;
  name: string;
  tags?: Record<string, string> | null;
}): boolean {
  const kind = place.kind.trim().toLowerCase();
  const tags = place.tags ?? {};
  const amenity = (tags.amenity ?? "").trim().toLowerCase();
  const religion = (tags.religion ?? "").trim().toLowerCase();
  const nameSuggestsMosque = /\b(mosque|masjid|islamic\s+(center|centre))\b/i.test(place.name);
  const isMuslimWorship =
    (kind === "place_of_worship" || amenity === "place_of_worship") &&
    (religion === "muslim" || religion === "islam" || nameSuggestsMosque);
  const isCommunityCentre = kind === "community_centre" || amenity === "community_centre";
  return isMuslimWorship || isCommunityCentre;
}

// Optional `limit` query param for /osm-places. Missing, non-numeric, or below 1 falls back to the default; values above the max are capped.
export function parsePlacesLimit(raw: unknown): number {
  if (typeof raw !== "string" || raw.trim() === "") return OSM_PLACES_DEFAULT_LIMIT;
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return OSM_PLACES_DEFAULT_LIMIT;
  return Math.min(OSM_PLACES_MAX_LIMIT, n);
}

// Lat/lon box that contains every point within `radiusMiles` of the center, for a cheap SQL prefilter.
// Returns null when the radius is unusable or the box would cross the poles or the antimeridian, so callers skip the prefilter.
export function milesBoundingBox(
  lat: number,
  lon: number,
  radiusMiles: number,
): { minLat: number; maxLat: number; minLon: number; maxLon: number } | null {
  if (!Number.isFinite(radiusMiles) || radiusMiles <= 0) return null;
  const latDelta = (radiusMiles / 69) * 1.02;
  const cos = Math.cos((lat * Math.PI) / 180);
  if (cos < 0.05) return null;
  const lonDelta = (radiusMiles / (69 * cos)) * 1.02;
  const box = { minLat: lat - latDelta, maxLat: lat + latDelta, minLon: lon - lonDelta, maxLon: lon + lonDelta };
  if (box.minLat < -90 || box.maxLat > 90 || box.minLon < -180 || box.maxLon > 180) return null;
  return box;
}

// Words that mark an OSM place of worship as a mosque when the row has no religion tag
// (rows imported before the importer kept that tag). Kept in step with MOSQUE_NAME_SQL_RE.
const MOSQUE_NAME_RE = /\b(mosque|masjid|masjed|musalla|islamic (center|centre|society|association|foundation|institute))\b/i;
export const MOSQUE_NAME_SQL_RE = "\\m(mosque|masjid|masjed|musalla|islamic (center|centre|society|association|foundation|institute))\\M";

// The map's Mosques layer: an OSM place of worship tagged religion=muslim, or one with no
// religion tag whose name says so. A row tagged with any other religion never matches.
export function isMosqueListing(kind: string, tags: Record<string, string> | null | undefined, name: string): boolean {
  if (kind !== "place_of_worship") return false;
  const religion = tags?.religion;
  if (religion) return religion === "muslim";
  return MOSQUE_NAME_RE.test(name);
}
