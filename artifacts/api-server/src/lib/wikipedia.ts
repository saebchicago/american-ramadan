import { and, eq } from "drizzle-orm";
import { db, wikiCacheTable } from "@workspace/db";
import { wikimediaFetch, type WikimediaFetchOptions } from "./wikimedia";
import { logger } from "./logger";

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

const SENSITIVE_RE =
  /\b(archaeological|archeological|burial\s+ground|burial\s+mound|indian\s+mound|effigy\s+mound|sacred\s+site|ceremonial\s+site|petroglyph|cemetery|graveyard|necropolis)\b/i;

export interface CachedWikiArticle {
  pageid: number;
  revid: number | null;
  title: string;
  lat: number;
  lon: number;
  url: string;
  extract: string | null;
  retrievedAt: string;
}

export function roundCellKey(lat: number, lon: number): { cellKey: string; roundedLat: number; roundedLon: number } {
  const roundedLat = Math.round(lat * 100) / 100;
  const roundedLon = Math.round(lon * 100) / 100;
  return {
    cellKey: `${roundedLat.toFixed(2)},${roundedLon.toFixed(2)}`,
    roundedLat,
    roundedLon,
  };
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371.0088;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function fetchNearbyWikipediaArticles(
  lat: number,
  lon: number,
  radiusKm: number,
  options: WikimediaFetchOptions & { bypassFreshCache?: boolean } = {},
): Promise<Array<CachedWikiArticle & { distanceKm: number }>> {
  const { cellKey, roundedLat, roundedLon } = roundCellKey(lat, lon);
  const clampedRadiusKm = Math.min(10, Math.max(0.5, radiusKm));
  const now = Date.now();

  const [cached] = await db
    .select()
    .from(wikiCacheTable)
    .where(and(eq(wikiCacheTable.cellKey, cellKey), eq(wikiCacheTable.lang, "en")))
    .limit(1);

  const cachedPayload = Array.isArray(cached?.payload) ? (cached.payload as CachedWikiArticle[]) : null;
  const isFresh =
    Boolean(cached) &&
    !options.bypassFreshCache &&
    now - new Date(cached!.fetchedAt).getTime() < FOURTEEN_DAYS_MS;

  if (isFresh && cachedPayload) {
    return filterAndScore(cachedPayload, lat, lon, clampedRadiusKm);
  }

  try {
    const geoUrl = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${roundedLat}|${roundedLon}&gsradius=10000&gslimit=50&format=json`;
    const geoRes = await wikimediaFetch(geoUrl, options);

    if (!geoRes.ok) {
      logger.warn({ status: geoRes.status, cellKey }, "Wikipedia geosearch non-OK; serving cached fallback if available");
      return cachedPayload ? filterAndScore(cachedPayload, lat, lon, clampedRadiusKm) : [];
    }

    const geoData = (await geoRes.json()) as {
      query?: { geosearch?: Array<{ pageid: number; title: string; lat: number; lon: number }> };
    };
    const hits = (geoData.query?.geosearch || []).filter((h) => !SENSITIVE_RE.test(h.title));

    if (hits.length === 0) {
      await upsertCache(cellKey, []);
      return [];
    }

    // Hydrate all titles in one batched API call (max 50 pageids)
    const pageIds = hits.slice(0, 50).map((h) => h.pageid).join("|");
    const hydrateUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|info&exintro=1&explaintext=1&exsentences=2&inprop=url&pageids=${pageIds}&format=json`;
    const hydRes = await wikimediaFetch(hydrateUrl, options);

    const pagesById = new Map<number, { revid: number | null; fullurl?: string; extract?: string }>();
    if (hydRes.ok) {
      const hydData = (await hydRes.json()) as {
        query?: {
          pages?: Record<string, { pageid?: number; lastrevid?: number; fullurl?: string; extract?: string }>;
        };
      };
      for (const page of Object.values(hydData.query?.pages || {})) {
        if (page.pageid) {
          pagesById.set(page.pageid, {
            revid: typeof page.lastrevid === "number" ? page.lastrevid : null,
            fullurl: page.fullurl,
            extract: page.extract?.trim() || undefined,
          });
        }
      }
    }

    const retrievedAt = new Date().toISOString();
    const articles: CachedWikiArticle[] = hits.map((h) => {
      const extra = pagesById.get(h.pageid);
      return {
        pageid: h.pageid,
        revid: extra?.revid ?? null,
        title: h.title,
        lat: h.lat,
        lon: h.lon,
        url: extra?.fullurl || `https://en.wikipedia.org/?curid=${h.pageid}`,
        extract: extra?.extract ? extra.extract.slice(0, 360) : null,
        retrievedAt,
      };
    });

    await upsertCache(cellKey, articles);
    return filterAndScore(articles, lat, lon, clampedRadiusKm);
  } catch (err) {
    logger.warn(
      { err: err instanceof Error ? err.message : String(err), cellKey },
      "Wikipedia lookup failed; serving cached fallback if available",
    );
    return cachedPayload ? filterAndScore(cachedPayload, lat, lon, clampedRadiusKm) : [];
  }
}

async function upsertCache(cellKey: string, articles: CachedWikiArticle[]): Promise<void> {
  const now = new Date();
  await db
    .insert(wikiCacheTable)
    .values({
      cellKey,
      lang: "en",
      fetchedAt: now,
      payload: articles,
    })
    .onConflictDoUpdate({
      target: [wikiCacheTable.cellKey, wikiCacheTable.lang],
      set: {
        fetchedAt: now,
        payload: articles,
      },
    });
}

function filterAndScore(
  articles: CachedWikiArticle[],
  lat: number,
  lon: number,
  radiusKm: number,
): Array<CachedWikiArticle & { distanceKm: number }> {
  return articles
    .filter((a) => !SENSITIVE_RE.test(a.title))
    .map((a) => ({
      ...a,
      distanceKm: Math.round(haversineKm(lat, lon, a.lat, a.lon) * 100) / 100,
    }))
    .filter((a) => a.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 15);
}
