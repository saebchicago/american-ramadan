import { logger } from "./logger";
import { resolvePlaceViaWikidata } from "./wikidata-geo";

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

export interface LaunchGoodCause {
  id: string;
  title: string;
  name: string;
  summary: string | null;
  tagline: string | null;
  url: string;
  location: string | null;
  imageUrl: string | null;
}

let tokenCache: CachedToken | null = null;
let rateLimitedUntilMs = 0;

export function isLaunchGoodConfigured(): boolean {
  return Boolean(
    process.env.LAUNCHGOOD_CLIENT_ID?.trim() && process.env.LAUNCHGOOD_CLIENT_SECRET?.trim(),
  );
}

async function getAccessToken(): Promise<string | null> {
  const clientId = process.env.LAUNCHGOOD_CLIENT_ID?.trim();
  const clientSecret = process.env.LAUNCHGOOD_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const now = Date.now();
  // Renew 60 seconds before expiry
  if (tokenCache && tokenCache.expiresAtMs - 60_000 > now) {
    return tokenCache.accessToken;
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`, "utf8").toString("base64");
  const res = await fetch("https://api2.launchgood.com/oauth/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(5000),
  });

  if (res.status === 429) {
    const retryAfterSec = Number(res.headers.get("retry-after") || "60");
    rateLimitedUntilMs = Date.now() + Math.max(retryAfterSec, 15) * 1000;
    logger.warn({ retryAfterSec }, "LaunchGood token endpoint rate limited");
    return null;
  }

  if (!res.ok) {
    logger.warn({ status: res.status }, "LaunchGood token request failed");
    return null;
  }

  const data = (await res.json()) as {
    access_token?: string;
    token_type?: string;
    expires_in?: number;
    scope?: string;
  };

  if (!data.access_token) return null;
  const expiresInSec = typeof data.expires_in === "number" && data.expires_in > 0 ? data.expires_in : 900;
  tokenCache = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + expiresInSec * 1000,
  };
  return tokenCache.accessToken;
}

type LaunchGoodGet = { ok: true; items: unknown[] } | { ok: false };

// Shared request path: token, rate-limit backoff, 401 reset. Returns the raw data array.
async function launchGoodGetCampaigns(params: URLSearchParams): Promise<LaunchGoodGet> {
  if (Date.now() < rateLimitedUntilMs) return { ok: false };
  const token = await getAccessToken();
  if (!token) return { ok: false };

  const res = await fetch(`https://api2.launchgood.com/campaigns?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(5000),
  });

  if (res.status === 429) {
    const retryAfterSec = Number(res.headers.get("retry-after") || "60");
    rateLimitedUntilMs = Date.now() + Math.max(retryAfterSec, 15) * 1000;
    logger.warn({ retryAfterSec }, "LaunchGood campaigns endpoint rate limited");
    return { ok: false };
  }

  if (res.status === 401) {
    // Token invalidated early; clear cache and fail quietly for this request
    tokenCache = null;
    return { ok: false };
  }

  if (!res.ok) {
    logger.warn({ status: res.status }, "LaunchGood campaigns fetch returned non-OK status");
    return { ok: false };
  }

  const payload = (await res.json()) as { data?: unknown };
  return { ok: true, items: Array.isArray(payload?.data) ? payload.data : [] };
}

function nearMeParam(lat: number, lon: number, distanceKm: number | undefined): string {
  const clampedKm = Math.min(Math.max(Math.round(distanceKm ?? 100), 1), 500);
  return `${lat.toFixed(4)},${lon.toFixed(4)},${clampedKm}`;
}

function isFiniteNum(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n);
}

export async function fetchLaunchGoodCauses(opts: {
  lat?: number;
  lon?: number;
  distanceKm?: number;
}): Promise<{ configured: boolean; causes: LaunchGoodCause[] }> {
  if (!isLaunchGoodConfigured()) {
    return { configured: false, causes: [] };
  }

  try {
    const params = new URLSearchParams();
    params.set("limit", "3");

    if (isFiniteNum(opts.lat) && isFiniteNum(opts.lon)) {
      params.set("nearMe", nearMeParam(opts.lat, opts.lon, opts.distanceKm));
    } else {
      params.set("countries", "US");
      params.set("categories", "mosque-community,food-water");
    }

    const result = await launchGoodGetCampaigns(params);
    if (!result.ok) return { configured: true, causes: [] };

    const causes: LaunchGoodCause[] = [];
    for (const raw of result.items) {
      const base = parseCampaignBase(raw);
      if (!base) continue;
      causes.push({
        id: base.id,
        title: base.title,
        name: base.title,
        summary: base.tagline,
        tagline: base.tagline,
        url: base.url,
        location: base.location,
        imageUrl: base.imageUrl,
      });
      if (causes.length >= 3) break;
    }
    return { configured: true, causes };
  } catch (err) {
    logger.warn({ err }, "LaunchGood causes fetch failed quietly");
    return { configured: true, causes: [] };
  }
}

// ---- Map layer ----

export interface ParsedCampaignBase {
  id: string;
  title: string;
  tagline: string | null;
  url: string;
  location: string | null;
  imageUrl: string | null;
}

export interface ParsedCampaign extends ParsedCampaignBase {
  lat: number | null;
  lon: number | null;
}

export interface LaunchGoodMapCampaign extends ParsedCampaignBase {
  lat: number;
  lon: number;
  approximate: boolean;
}

function str(v: unknown): string | null {
  if (typeof v === "string") return v.trim() || null;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function locationText(loc: unknown): string | null {
  if (typeof loc === "string") return loc.trim() || null;
  const o = asRecord(loc);
  if (!o) return null;
  return str(o.name) || [str(o.city), str(o.country)].filter(Boolean).join(", ") || null;
}

// Only http(s) URLs are passed on, so a odd payload can never produce a javascript: link.
function httpUrl(v: unknown): string | null {
  const s = str(v);
  return s && /^https?:\/\//i.test(s) ? s : null;
}

export function parseCampaignBase(raw: unknown): ParsedCampaignBase | null {
  const c = asRecord(raw);
  if (!c) return null;
  const id = str(c.id);
  const title = str(c.name) ?? str(c.title);
  const url = httpUrl(c.url);
  if (!id || !title || !url) return null;
  return {
    id,
    title,
    tagline: str(c.tagline),
    url,
    location: locationText(c.location),
    imageUrl: httpUrl(c.imageUrl),
  };
}

function validPoint(lat: unknown, lon: unknown): { lat: number; lon: number } | null {
  const la = typeof lat === "string" && lat.trim() ? Number(lat) : lat;
  const lo = typeof lon === "string" && lon.trim() ? Number(lon) : lon;
  if (!isFiniteNum(la) || !isFiniteNum(lo)) return null;
  if (Math.abs(la) > 90 || Math.abs(lo) > 180) return null;
  // 0,0 is a common "unset" placeholder.
  if (la === 0 && lo === 0) return null;
  return { lat: la, lon: lo };
}

function pointFromRecord(o: Record<string, unknown>): { lat: number; lon: number } | null {
  return validPoint(o.lat, o.lng) ?? validPoint(o.lat, o.lon) ?? validPoint(o.latitude, o.longitude);
}

// Defensive: the payload shape for coordinates is not documented, so check the common spellings.
export function extractCoordinates(raw: unknown): { lat: number; lon: number } | null {
  const c = asRecord(raw);
  if (!c) return null;
  const direct = pointFromRecord(c);
  if (direct) return direct;
  const loc = asRecord(c.location);
  if (!loc) return null;
  const nested = pointFromRecord(loc);
  if (nested) return nested;
  const coords = loc.coordinates;
  if (Array.isArray(coords) && coords.length >= 2) {
    // GeoJSON order is [lon, lat].
    return validPoint(coords[1], coords[0]);
  }
  const co = asRecord(coords);
  return co ? pointFromRecord(co) : null;
}

export function parseCampaignsPayload(items: unknown[], limit = 25): ParsedCampaign[] {
  const out: ParsedCampaign[] = [];
  const seen = new Set<string>();
  for (const raw of items) {
    const base = parseCampaignBase(raw);
    if (!base || seen.has(base.id)) continue;
    seen.add(base.id);
    const pt = extractCoordinates(raw);
    out.push({ ...base, lat: pt?.lat ?? null, lon: pt?.lon ?? null });
    if (out.length >= limit) break;
  }
  return out;
}

const mapViewCache = new Map<string, { campaigns: LaunchGoodMapCampaign[]; expiresAt: number }>();

export function mapViewKey(lat: number, lon: number, km: number, limit: number): string {
  const r = (v: number) => (Math.round(v * 2) / 2).toFixed(1);
  return `${r(lat)},${r(lon)},${Math.max(25, Math.round(km / 25) * 25)},${limit}`;
}

export function clearLaunchGoodMapCache(): void {
  mapViewCache.clear();
}

export async function fetchLaunchGoodCampaignsForMap(opts: {
  lat: number;
  lon: number;
  distanceKm: number;
  limit?: number;
}): Promise<{ configured: boolean; campaigns: LaunchGoodMapCampaign[] }> {
  if (!isLaunchGoodConfigured()) return { configured: false, campaigns: [] };
  const limit = Math.min(Math.max(Math.round(opts.limit ?? 25), 1), 25);
  // Nearby views share one upstream call: center rounded to 0.5 degrees, radius to 25 km steps.
  const viewKey = mapViewKey(opts.lat, opts.lon, opts.distanceKm, limit);
  const cached = mapViewCache.get(viewKey);
  if (cached && cached.expiresAt > Date.now()) return { configured: true, campaigns: cached.campaigns };

  try {
    const params = new URLSearchParams();
    params.set("limit", String(limit));
    params.set("nearMe", nearMeParam(opts.lat, opts.lon, opts.distanceKm));
    const result = await launchGoodGetCampaigns(params);
    if (!result.ok) return { configured: true, campaigns: [] };

    const parsed = parseCampaignsPayload(result.items, limit);
    // wikimediaFetch caps concurrency, so resolving in parallel is safe.
    const resolved = await Promise.all(
      parsed.map(async (p): Promise<LaunchGoodMapCampaign | null> => {
        if (p.lat !== null && p.lon !== null) return { ...p, lat: p.lat, lon: p.lon, approximate: false };
        if (!p.location) return null;
        const pt = await resolvePlaceViaWikidata(p.location);
        return pt ? { ...p, lat: pt.lat, lon: pt.lon, approximate: true } : null;
      }),
    );
    const campaigns = resolved.filter((c): c is LaunchGoodMapCampaign => c !== null);
    if (mapViewCache.size >= 500) {
      const oldest = mapViewCache.keys().next().value;
      if (oldest !== undefined) mapViewCache.delete(oldest);
    }
    mapViewCache.set(viewKey, { campaigns, expiresAt: Date.now() + 10 * 60 * 1000 });
    return { configured: true, campaigns };
  } catch (err) {
    logger.warn({ err }, "LaunchGood map campaigns fetch failed quietly");
    return { configured: true, campaigns: [] };
  }
}
