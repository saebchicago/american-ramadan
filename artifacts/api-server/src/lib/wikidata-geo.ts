import { logger } from "./logger";
import { wikimediaFetch } from "./wikimedia";

// City-level coordinates for a "city, country" string via Wikidata (wbsearchentities, then P625).
// Never uses Nominatim. Results, including misses, are cached in memory for 24 hours.
const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 2000;
const API = "https://www.wikidata.org/w/api.php";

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

async function getJson(url: string): Promise<any> {
  const res = await wikimediaFetch(url, { timeoutMs: 6000, maxRetries: 0 });
  if (!res.ok) throw new Error(`Wikidata HTTP ${res.status}`);
  return res.json();
}

export async function resolvePlaceViaWikidata(place: string): Promise<GeoPoint> {
  const key = normalizePlaceKey(place);
  if (!key) return null;
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;
  if (hit) cache.delete(key);

  try {
    // Search on the city part; the country part only helps rank when it appears in the description.
    const parts = key.split(",").map((s) => s.trim()).filter(Boolean);
    const city = parts[0] ?? key;
    const country = parts.length > 1 ? parts[parts.length - 1] : "";
    const search = new URLSearchParams({
      action: "wbsearchentities",
      search: city,
      language: "en",
      type: "item",
      limit: "5",
      format: "json",
    });
    const found = await getJson(`${API}?${search.toString()}`);
    const results: Array<{ id?: string; description?: string }> = Array.isArray(found?.search) ? found.search : [];
    const matchesCountry = (r: { description?: string }) => Boolean(country && r.description?.toLowerCase().includes(country));
    const ids = [...results.filter(matchesCountry), ...results.filter((r) => !matchesCountry(r))]
      .map((r) => r.id)
      .filter((id): id is string => typeof id === "string" && /^Q\d+$/.test(id));
    if (!ids.length) {
      remember(key, null);
      return null;
    }
    const ent = new URLSearchParams({
      action: "wbgetentities",
      ids: ids.join("|"),
      props: "claims",
      format: "json",
    });
    const entities = await getJson(`${API}?${ent.toString()}`);
    let point: GeoPoint = null;
    for (const id of ids) {
      const v = entities?.entities?.[id]?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
      if (v && typeof v.latitude === "number" && typeof v.longitude === "number") {
        point = { lat: v.latitude, lon: v.longitude };
        break;
      }
    }
    remember(key, point);
    return point;
  } catch (err) {
    // Do not cache failures: a transient error should not hide a place for a day.
    logger.warn({ err }, "Wikidata place lookup failed quietly");
    return null;
  }
}
