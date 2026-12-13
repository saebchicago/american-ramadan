import { Router, type IRouter } from "express";
import { placeSourceName } from "../lib/place-source";
import { and, asc, between, eq, sql } from "drizzle-orm";
import {
  db,
  pool,
  cardsTable,
  firstTimeGuidesTable,
  historyPlacesTable,
  hostsTable,
  osmPlacesTable,
  ramadanInAmericaTable,
  translationPacksTable,
} from "@workspace/db";
import { getSessionUser } from "../lib/auth";
import { serializeCard } from "../lib/card-serializer";
import { geocodeAddressWithCensus, lookupCityCentroid, lookupZipCentroid } from "../lib/geocode";
import { generateHostIcs } from "../lib/ics";
import { getCachedIftarTime } from "../lib/iftar";
import { dateInTimeZone } from "../lib/local-date";
import { fetchLaunchGoodCampaignsForMap, fetchLaunchGoodCauses, isLaunchGoodConfigured } from "../lib/launchgood";
import { publicBaseUrl } from "../lib/input-guards";
import { heavyReadRateLimiter, mapLayerRateLimiter, publicReadRateLimiter } from "../lib/rate-limit";
import { formatOsmPlaceAddress, isMosqueListing, isWelcomeDirectoryPlace, milesBoundingBox, MOSQUE_NAME_SQL_RE, OSM_ATTRIBUTION, OSM_TRUST_LABEL, parsePlacesLimit } from "../lib/osm";
import { haversineMiles } from "../lib/trust";
import { WELCOME_CARD_JSON_SCHEMA } from "../lib/welcome-card-schema";

const router: IRouter = Router();

router.get("/hosts/:hostSlug/cards", async (req, res) => {
  const [host] = await db
    .select()
    .from(hostsTable)
    .where(eq(hostsTable.slug, req.params.hostSlug))
    .limit(1);

  if (!host) {
    res.status(404).json({ error: "Host not found." });
    return;
  }

  const cards = await db
    .select()
    .from(cardsTable)
    .where(eq(cardsTable.hostId, host.id))
    .orderBy(asc(cardsTable.startsAt));

  const publicCards = cards.filter((c) => c.status === "published");
  const serialized = await Promise.all(
    publicCards.map((c) => serializeCard(c, { hostSlug: host.slug, includeIftar: "cached" })),
  );

  res.json({
    hostName: host.name,
    hostSlug: host.slug,
    cards: serialized,
  });
});

router.get("/hosts/:hostSlug/ics", async (req, res) => {
  const [host] = await db
    .select()
    .from(hostsTable)
    .where(eq(hostsTable.slug, req.params.hostSlug))
    .limit(1);

  if (!host) {
    res.status(404).json({ error: "Host not found." });
    return;
  }

  const cards = await db
    .select()
    .from(cardsTable)
    .where(eq(cardsTable.hostId, host.id))
    .orderBy(asc(cardsTable.startsAt));

  const publicCards = cards.filter((c) => c.status !== "draft");
  const baseUrl = publicBaseUrl(req);
  const ics = generateHostIcs(host.name, publicCards, baseUrl);
  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${host.slug}.ics"`);
  res.send(ics);
});

router.get("/osm-places", publicReadRateLimiter, async (req, res) => {
  const near = typeof req.query.near === "string" ? req.query.near : undefined;
  const radius = req.query.radius ? Number(req.query.radius) : 35;
  const zip = typeof req.query.zip === "string" ? req.query.zip.trim() : undefined;
  const city = typeof req.query.city === "string" ? req.query.city.trim() : undefined;
  const state = typeof req.query.state === "string" ? req.query.state.trim().toUpperCase() : undefined;

  let center: { lat: number; lon: number } | null = null;
  if (near) {
    const [latStr, lonStr] = near.split(",");
    const lat = Number(latStr);
    const lon = Number(lonStr);
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      center = { lat, lon };
    }
  } else if (zip) {
    const g = lookupZipCentroid(zip) || (await geocodeAddressWithCensus(zip));
    if (g) center = { lat: g.lat, lon: g.lon };
  } else if (city) {
    const g = lookupCityCentroid(city) || (await geocodeAddressWithCensus(city));
    if (g) center = { lat: g.lat, lon: g.lon };
  }

  const limit = parsePlacesLimit(req.query.limit);
  // religion=muslim limits results to mosques (the map's Mosques layer); see isMosqueListing.
  const mosquesOnly = req.query.religion === "muslim";
  // With a center and a usable radius, let SQL drop everything outside a lat/lon box first.
  const box = near && center ? milesBoundingBox(center.lat, center.lon, radius) : null;
  const allPlaces = box
    ? await db
        .select()
        .from(osmPlacesTable)
        .where(
          and(
            between(osmPlacesTable.lat, box.minLat, box.maxLat),
            between(osmPlacesTable.lon, box.minLon, box.maxLon),
            ...(mosquesOnly
              ? [
                  eq(osmPlacesTable.kind, "place_of_worship"),
                  sql`(${osmPlacesTable.tags}->>'religion' = 'muslim' OR (${osmPlacesTable.tags}->>'religion' IS NULL AND ${osmPlacesTable.name} ~* ${MOSQUE_NAME_SQL_RE}))`,
                ]
              : []),
          ),
        )
    : await db.select().from(osmPlacesTable);

  const mapped = allPlaces
    .filter((p) => {
      if (mosquesOnly && !isMosqueListing(p.kind, p.tags as Record<string, string> | null, p.name)) return false;
      if (!mosquesOnly && !isWelcomeDirectoryPlace(p)) return false;
      if (state && (p.region || "").toUpperCase() !== state) return false;
      if (city && !center) {
        const q = city.toLowerCase();
        return (
          (p.city || "").toLowerCase().includes(q) ||
          (p.address || "").toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .map((p) => {
      const distanceMiles = center
        ? Math.round(haversineMiles(center.lat, center.lon, p.lat, p.lon) * 10) / 10
        : null;
      return {
        osmId: p.osmId,
        name: p.name,
        lat: p.lat,
        lon: p.lon,
        address: formatOsmPlaceAddress(p.address, p.city, p.region),
        city: p.city,
        region: p.region,
        postalCode: p.postalCode,
        country: p.country,
        distanceMiles,
        trustStatus: "listed_osm_unconfirmed" as const,
        trustLabel: OSM_TRUST_LABEL,
        lastImportedAt: new Date(p.lastImportedAt).toISOString(),
      };
    })
    .filter((p) => {
      if (center && p.distanceMiles !== null && !Number.isNaN(radius) && radius > 0) {
        return p.distanceMiles <= radius;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.distanceMiles !== null && b.distanceMiles !== null) {
        return a.distanceMiles - b.distanceMiles;
      }
      return a.name.localeCompare(b.name);
    })
    .slice(0, limit);

  res.json({
    places: mapped,
    total: mapped.length,
    attribution: OSM_ATTRIBUTION,
  });
});

router.get("/iftar-time", publicReadRateLimiter, async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const date =
    typeof req.query.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : dateInTimeZone(new Date(), typeof req.query.timezone === "string" ? req.query.timezone : "UTC");
  const method = req.query.method ? Number(req.query.method) : 2;

  if (Number.isNaN(lat) || Number.isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    res.status(400).json({ error: "Valid lat and lon query parameters are required." });
    return;
  }

  const result = await getCachedIftarTime(lat, lon, date, method);
  if (!result) {
    res.status(503).json({ error: "Unable to calculate sunset time right now." });
    return;
  }

  res.json(result);
});

router.get("/geocode", heavyReadRateLimiter, async (req, res) => {
  const zip = typeof req.query.zip === "string" ? req.query.zip.trim() : "";
  const address = typeof req.query.address === "string" ? req.query.address.trim() : "";

  if (!zip && !address) {
    res.status(400).json({ error: "Provide a zip or address query parameter." });
    return;
  }

  const country = typeof req.query.country === "string" ? req.query.country.trim() : "";
  const result = zip
    ? lookupZipCentroid(zip) || (await geocodeAddressWithCensus(zip, country))
    : await geocodeAddressWithCensus(address, country);

  if (!result) {
    res.status(404).json({ error: "Could not locate that ZIP code, postcode, or address." });
    return;
  }

  res.json(result);
});

router.get("/causes", async (req, res) => {
  const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
  const lon = req.query.lon !== undefined ? Number(req.query.lon) : undefined;
  const distanceKm = req.query.distanceKm !== undefined ? Number(req.query.distanceKm) : 100;

  const { configured, causes } = await fetchLaunchGoodCauses({
    lat: lat !== undefined && !Number.isNaN(lat) ? lat : undefined,
    lon: lon !== undefined && !Number.isNaN(lon) ? lon : undefined,
    distanceKm: !Number.isNaN(distanceKm) ? distanceKm : 100,
  });

  res.json({
    configured,
    causes,
    attribution: configured
      ? "Ramadan causes via LaunchGood"
      : "LaunchGood (optional integration, not configured)",
  });
});

// Map layer: campaigns near a point, with coordinates (exact when LaunchGood provides them, city level otherwise).
router.get("/causes/map", mapLayerRateLimiter, async (req, res) => {
  const attribution = "Ramadan causes via LaunchGood";
  res.set("Cache-Control", "public, max-age=600");
  if (!isLaunchGoodConfigured()) {
    res.json({ configured: false, campaigns: [], attribution });
    return;
  }
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const km = req.query.distanceKm !== undefined ? Number(req.query.distanceKm) : 100;
  if (req.query.lat === undefined || req.query.lon === undefined || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    res.json({ configured: true, campaigns: [], attribution });
    return;
  }
  const { configured, campaigns } = await fetchLaunchGoodCampaignsForMap({
    lat,
    lon,
    distanceKm: Number.isFinite(km) ? Math.min(Math.max(km, 1), 500) : 100,
    limit: 25,
  });
  res.json({ configured, campaigns, attribution });
});

router.get("/guides", async (req, res) => {
  const user = await getSessionUser(req);
  const rows = await db.select().from(firstTimeGuidesTable);
  const visible = user?.role === "admin" ? rows : rows.filter((g) => g.status === "approved");

  res.json(
    visible.map((g) => ({
      slug: g.slug,
      title: g.title,
      summary: g.summary,
      bodyMarkdown: g.bodyMarkdown,
      status: g.status,
      approvedAt: g.approvedAt ? new Date(g.approvedAt).toISOString() : null,
      updatedAt: new Date(g.updatedAt).toISOString(),
    })),
  );
});

router.get("/guides/:slug", async (req, res) => {
  const user = await getSessionUser(req);
  const [guide] = await db
    .select()
    .from(firstTimeGuidesTable)
    .where(eq(firstTimeGuidesTable.slug, req.params.slug))
    .limit(1);

  if (!guide || (guide.status !== "approved" && user?.role !== "admin")) {
    res.status(404).json({ error: "Guide not found or pending editor review." });
    return;
  }

  res.json({
    slug: guide.slug,
    title: guide.title,
    summary: guide.summary,
    bodyMarkdown: guide.bodyMarkdown,
    status: guide.status,
    approvedAt: guide.approvedAt ? new Date(guide.approvedAt).toISOString() : null,
    updatedAt: new Date(guide.updatedAt).toISOString(),
  });
});

router.get("/ramadan-in-america", async (_req, res) => {
  const rows = await db.select().from(ramadanInAmericaTable);
  res.json(
    rows
      .filter((r) => Boolean(r.sourceUrl))
      .map((r) => ({
        id: r.id,
        title: r.title,
        summary: r.summary,
        sourceUrl: r.sourceUrl,
        sourceLabel: r.sourceLabel,
        placeName: r.placeName,
        lat: r.lat,
        lon: r.lon,
        publishedAt: r.publishedAt ? new Date(r.publishedAt).toISOString() : null,
      })),
  );
});

router.get("/history", publicReadRateLimiter, async (req, res) => {
  const near = typeof req.query.near === "string" ? req.query.near : undefined;
  const radius = req.query.radius ? Number(req.query.radius) : 50;
  const limit = req.query.limit ? Math.min(Math.max(Number(req.query.limit), 1), 500) : 500;

  let center: { lat: number; lon: number } | null = null;
  if (near) {
    const [latStr, lonStr] = near.split(",");
    const lat = Number(latStr);
    const lon = Number(lonStr);
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      center = { lat, lon };
    }
  }

  const [placeRows, editorialRows] = await Promise.all([
    pool.query<{
      id: string;
      source: string;
      source_id: string;
      name: string;
      kind: string;
      inception: string | null;
      designation: string | null;
      lat: number;
      lon: number;
      source_url: string;
      license: string;
      attribution: string;
    }>(
      `SELECT id, source, source_id, name, kind, inception, designation, lat, lon, source_url, license, attribution
       FROM place_items
       WHERE suppressed = false
       ORDER BY source ASC, name ASC
       LIMIT 500`,
    ),
    db.select().from(ramadanInAmericaTable),
  ]);

  const items = [
    ...placeRows.rows.map((p) => ({
      id: `${p.source}:${p.source_id}`,
      wikidataQid: p.source === "wikidata" ? p.source_id : null,
      name: p.name,
      kind: p.kind,
      inceptionYear: p.inception && /^\d{4}/.test(p.inception) ? Number(p.inception.slice(0, 4)) : null,
      lat: p.lat,
      lon: p.lon,
      city: null,
      region: placeSourceName(p.source),
      wikipediaUrl: null,
      sourceUrl: p.source_url,
      sourceLabel: `${p.attribution} (${p.license})`,
    })),
    ...editorialRows
      .filter((e) => Boolean(e.sourceUrl) && e.lat !== null && e.lon !== null)
      .map((e) => ({
        id: e.id,
        wikidataQid: null,
        name: e.placeName || e.title,
        kind: "editorial_record",
        inceptionYear: e.publishedAt ? new Date(e.publishedAt).getUTCFullYear() : null,
        lat: e.lat as number,
        lon: e.lon as number,
        city: null,
        region: "Editorial records",
        wikipediaUrl: null,
        sourceUrl: e.sourceUrl,
        sourceLabel: e.sourceLabel,
      })),
  ];

  const mapped = items
    .map((item) => {
      const distanceMiles = center
        ? Math.round(haversineMiles(center.lat, center.lon, item.lat, item.lon) * 10) / 10
        : null;
      return { ...item, distanceMiles };
    })
    .filter((item) => {
      if (center && item.distanceMiles !== null && !Number.isNaN(radius) && radius > 0) {
        return item.distanceMiles <= radius;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.distanceMiles !== null && b.distanceMiles !== null) {
        return a.distanceMiles - b.distanceMiles;
      }
      const regCmp = (a.region || "ZZ").localeCompare(b.region || "ZZ");
      if (regCmp !== 0) return regCmp;
      return a.name.localeCompare(b.name);
    })
    .slice(0, limit);

  res.json({
    items: mapped,
    total: mapped.length,
    disclaimer: "From public records. Verify before citing.",
  });
});

router.get("/translations", async (req, res) => {
  const user = await getSessionUser(req);
  const rows = await db.select().from(translationPacksTable);
  const visible = user?.role === "admin" ? rows : rows.filter((r) => r.status === "approved");
  res.json({
    languages: visible.map((r) => ({
      locale: r.locale,
      label: r.label,
      dir: r.dir,
      status: r.status,
      approvedAt: r.approvedAt ? new Date(r.approvedAt).toISOString() : null,
    })),
  });
});

router.patch("/admin/translations/:locale", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Admin access required." });
    return;
  }
  const locale = String(req.params.locale);
  const status = req.body?.status === "approved" ? "approved" : "review_pending";
  const [updated] = await db
    .update(translationPacksTable)
    .set({
      status,
      approvedAt: status === "approved" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(translationPacksTable.locale, locale))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Translation pack not found." });
    return;
  }
  res.json({
    locale: updated.locale,
    label: updated.label,
    dir: updated.dir,
    status: updated.status,
    approvedAt: updated.approvedAt ? new Date(updated.approvedAt).toISOString() : null,
  });
});

router.get("/welcome-card.schema.json", (_req, res) => {
  res.setHeader("Content-Type", "application/schema+json; charset=utf-8");
  res.json(WELCOME_CARD_JSON_SCHEMA);
});

export default router;
