import { logger } from "./logger";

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

export async function fetchLaunchGoodCauses(opts: {
  lat?: number;
  lon?: number;
  distanceKm?: number;
}): Promise<{ configured: boolean; causes: LaunchGoodCause[] }> {
  if (!isLaunchGoodConfigured()) {
    return { configured: false, causes: [] };
  }

  if (Date.now() < rateLimitedUntilMs) {
    return { configured: true, causes: [] };
  }

  try {
    const token = await getAccessToken();
    if (!token) {
      return { configured: true, causes: [] };
    }

    const params = new URLSearchParams();
    params.set("limit", "3");

    if (
      typeof opts.lat === "number" &&
      typeof opts.lon === "number" &&
      !Number.isNaN(opts.lat) &&
      !Number.isNaN(opts.lon)
    ) {
      const clampedKm = Math.min(Math.max(Math.round(opts.distanceKm ?? 100), 1), 500);
      params.set("nearMe", `${opts.lat.toFixed(4)},${opts.lon.toFixed(4)},${clampedKm}`);
    } else {
      params.set("countries", "US");
      params.set("categories", "mosque-community,food-water");
    }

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
      return { configured: true, causes: [] };
    }

    if (res.status === 401) {
      // Token invalidated early; clear cache and fail quietly for this request
      tokenCache = null;
      return { configured: true, causes: [] };
    }

    if (!res.ok) {
      logger.warn({ status: res.status }, "LaunchGood campaigns fetch returned non-OK status");
      return { configured: true, causes: [] };
    }

    const payload = (await res.json()) as {
      data?: Array<{
        id?: string | number;
        name?: string;
        tagline?: string;
        url?: string;
        location?: string | { city?: string; country?: string; name?: string };
        imageUrl?: string;
      }>;
      meta?: { limit?: number; offset?: number; hasMore?: boolean };
    };

    const causes: LaunchGoodCause[] = (payload.data || [])
      .filter((c) => c.id && c.name && c.url)
      .slice(0, 3)
      .map((c) => {
        let loc: string | null = null;
        if (typeof c.location === "string") {
          loc = c.location;
        } else if (c.location && typeof c.location === "object") {
          loc =
            c.location.name ||
            [c.location.city, c.location.country].filter(Boolean).join(", ") ||
            null;
        }
        const name = String(c.name);
        const tagline = c.tagline ? String(c.tagline) : null;
        return {
          id: String(c.id),
          title: name,
          name,
          summary: tagline,
          tagline,
          url: String(c.url),
          location: loc,
          imageUrl: c.imageUrl ? String(c.imageUrl) : null,
        };
      });

    return { configured: true, causes };
  } catch (err) {
    logger.warn({ err }, "LaunchGood causes fetch failed quietly");
    return { configured: true, causes: [] };
  }
}
