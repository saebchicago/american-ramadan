import { logger } from "./logger";
import { getWikimediaUserAgent } from "./wikimedia";

// City-level coordinates for a "city, country" string via Wikidata SPARQL on query-next.wikidata.org
// (the only Wikidata host this project uses). Exact English label, human settlement, P625.
// Never uses Nominatim. Results, including misses, are cached in memory for 24 hours.
const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 2000;
const ENDPOINT = "https://query-next.wikidata.org/sparql";

export type GeoPoint = { lat: number; lon: number } | null;
const cache = new Map<string, { value: GeoPoint; expiresAt: number }>();

export function normalizePlaceKey(place: string): string {
  return place.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 120);
}

function remember(key: string, value: GeoPoint): void {
  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { value, expiresAt: Date.now() + TTL_MS });
}

export function clearWikidataGeoCache(): void {
  cache.clear();
}

// SPARQL string literal: escape backslash and double quote; drop control characters.
export function sparqlLiteral(s: string): string {
  return `"${s.replace(/[\u0000-\u001f]/g, " ").replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export function buildPlaceQuery(city: string): string {
  return `SELECT ?coord ?countryLabel ?iso ?pop WHERE {
  ?item rdfs:label ${sparqlLiteral(city)}@en;
        wdt:P31/wdt:P279* wd:Q486972;
        wdt:P625 ?coord.
  OPTIONAL { ?item wdt:P17 ?country. ?country rdfs:label ?countryLabel. FILTER(LANG(?countryLabel) = "en")
             OPTIONAL { ?country wdt:P297 ?iso } }
  OPTIONAL { ?item wdt:P1082 ?pop }
} LIMIT 20`;
}

function parseWktPoint(wkt: string): GeoPoint {
  const m = wkt.match(/Point\(\s*([-+]?\d+(?:\.\d+)?)\s+([-+]?\d+(?:\.\d+)?)\s*\)/i);
  if (!m) return null;
  const lon = Number(m[1]);
  const lat = Number(m[2]);
  return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
}

type Row = Record<string, { value: string } | undefined>;

// With a country part, only rows in that country (by English name or ISO code) count.
// Among those, the most populous settlement wins.
export function pickPoint(rows: Row[], country: string): GeoPoint {
  const want = country.trim().toLowerCase();
  const inCountry = (r: Row) =>
    !want ||
    r.countryLabel?.value.toLowerCase() === want ||
    r.iso?.value.toLowerCase() === want ||
    (want === "usa" || want === "united states of america" ? r.iso?.value === "US" : false) ||
    (want === "uk" ? r.iso?.value === "GB" : false);
  const ranked = rows
    .filter(inCountry)
    .map((r) => ({ pt: r.coord ? parseWktPoint(r.coord.value) : null, pop: Number(r.pop?.value ?? 0) || 0 }))
    .filter((x) => x.pt !== null)
    .sort((a, b) => b.pop - a.pop);
  return ranked[0]?.pt ?? null;
}

export async function resolvePlaceViaWikidata(place: string): Promise<GeoPoint> {
  const key = normalizePlaceKey(place);
  if (!key) return null;
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;
  if (hit) cache.delete(key);

  // Labels are case sensitive, so query with the original spelling of the first part.
  const parts = place.trim().replace(/\s+/g, " ").split(",").map((s) => s.trim()).filter(Boolean);
  const city = (parts[0] ?? "").slice(0, 80);
  const country = parts.length > 1 ? parts[parts.length - 1]! : "";
  if (!city) {
    remember(key, null);
    return null;
  }

  try {
    const url = `${ENDPOINT}?format=json&query=${encodeURIComponent(buildPlaceQuery(city))}`;
    const res = await fetch(url, {
      headers: { Accept: "application/sparql-results+json", "User-Agent": getWikimediaUserAgent() },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Wikidata query-next HTTP ${res.status}`);
    const data = (await res.json()) as { results?: { bindings?: Row[] } };
    const point = pickPoint(data.results?.bindings ?? [], country);
    remember(key, point);
    return point;
  } catch (err) {
    // Do not cache failures: a transient error should not hide a place for a day.
    logger.warn({ err }, "Wikidata place lookup failed quietly");
    return null;
  }
}
