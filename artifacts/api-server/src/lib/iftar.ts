import { and, eq } from "drizzle-orm";
import { db, iftarTimeCacheTable } from "@workspace/db";
import { logger } from "./logger";

export const IFTAR_DISCLAIMER = "Calculated sunset time. Confirm with your host.";

const METHOD_LABELS: Record<number, string> = {
  2: "ISNA (North America)",
  3: "Muslim World League",
  4: "Umm Al-Qura University",
  1: "University of Islamic Sciences, Karachi",
  5: "Egyptian General Authority of Survey",
};

let lastFetchAt = 0;
let pausedUntil = 0;

function roundCoord(val: number): string {
  return (Math.round(val * 100) / 100).toFixed(2);
}

export function getMethodLabel(method: number): string {
  return METHOD_LABELS[method] || `Method ${method}`;
}

export async function getCachedIftarTime(
  lat: number,
  lon: number,
  dateLocal: string,
  method = 2,
  cacheOnly = false,
): Promise<{
  maghribTime: string;
  dateLocal: string;
  method: number;
  methodLabel: string;
  timezone: string | null;
  disclaimer: string;
} | null> {
  const latRounded = roundCoord(lat);
  const lonRounded = roundCoord(lon);

  const existing = await db
    .select()
    .from(iftarTimeCacheTable)
    .where(
      and(
        eq(iftarTimeCacheTable.latRounded, latRounded),
        eq(iftarTimeCacheTable.lonRounded, lonRounded),
        eq(iftarTimeCacheTable.dateLocal, dateLocal),
        eq(iftarTimeCacheTable.method, method),
      ),
    )
    .limit(1);

  if (existing[0]) {
    return {
      maghribTime: existing[0].maghribTime,
      dateLocal: existing[0].dateLocal,
      method: existing[0].method,
      methodLabel: getMethodLabel(existing[0].method),
      timezone: existing[0].timezone,
      disclaimer: IFTAR_DISCLAIMER,
    };
  }

  // Lists never fan out to the provider. Reserve a slot before awaiting so
  // concurrent detail requests do not all wake at the same time.
  const now = Date.now();
  if (cacheOnly || now < pausedUntil) return null;
  const slot = Math.max(now, lastFetchAt + 100);
  if (slot - now > 1000) return null;
  lastFetchAt = slot;
  if (slot > now) await new Promise((resolve) => setTimeout(resolve, slot - now));
  if (Date.now() < pausedUntil) return null;

  try {
    const [year, month, day] = dateLocal.split("-");
    const aladhanDate = `${day}-${month}-${year}`;
    const url = `https://api.aladhan.com/v1/timings/${aladhanDate}?latitude=${encodeURIComponent(latRounded)}&longitude=${encodeURIComponent(lonRounded)}&method=${method}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      if (res.status === 429) {
        const retry = res.headers.get("retry-after")?.trim() ?? "";
        const now = Date.now();
        const until = /^\d+$/.test(retry) ? now + Number(retry) * 1000 : Date.parse(retry);
        pausedUntil = Math.max(pausedUntil, Number.isFinite(until) && until > now ? until : now + 60_000);
      }
      logger.warn({ status: res.status }, "Aladhan API returned non-OK status");
      return null;
    }
    const json = (await res.json()) as {
      data?: {
        timings?: { Maghrib?: string };
        meta?: { timezone?: string };
      };
    };
    const rawMaghrib = json.data?.timings?.Maghrib;
    if (!rawMaghrib) return null;
    const maghribTime = rawMaghrib.replace(/\s*\([^)]*\)\s*$/, "").trim();
    const timezone = json.data?.meta?.timezone ?? null;

    await db
      .insert(iftarTimeCacheTable)
      .values({
        latRounded,
        lonRounded,
        dateLocal,
        method,
        maghribTime,
        timezone,
      })
      .onConflictDoNothing();

    return {
      maghribTime,
      dateLocal,
      method,
      methodLabel: getMethodLabel(method),
      timezone,
      disclaimer: IFTAR_DISCLAIMER,
    };
  } catch (err) {
    logger.warn({ err, latRounded, lonRounded }, "Failed to fetch Aladhan iftar time");
    return null;
  }
}
