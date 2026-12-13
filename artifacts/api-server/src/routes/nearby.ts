import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, itemReportsTable, pool, zctaCentroidsTable } from "@workspace/db";
import { fetchNearbyWikipediaArticles, roundCellKey } from "../lib/wikipedia";
import { interactionRateLimiter, publicReadRateLimiter } from "../lib/rate-limit";
import { logger } from "../lib/logger";
import { geocodeAddressWithCensus, lookupZipCentroid } from "../lib/geocode";
import { placeSourceName } from "../lib/place-source";

const router: IRouter = Router();

export interface NearbyItem {
  id: string;
  name: string;
  kind: string;
  distance_km: number;
  lat?: number | null;
  lon?: number | null;
  source_name: string;
  source_url: string;
  license: string;
  attribution: string;
  retrieved_at: string;
  excerpt: string | null;
  inception?: string | null;
  designation?: string | null;
}

const SENSITIVE_RE =
  /\b(archaeological|archeological|burial\s+ground|burial\s+mound|indian\s+mound|effigy\s+mound|sacred\s+site|ceremonial\s+site|petroglyph|cemetery|graveyard|necropolis)\b/i;

function isSensitive(name: string, kind: string): boolean {
  return SENSITIVE_RE.test(name) || SENSITIVE_RE.test(kind);
}

router.get("/nearby", publicReadRateLimiter, async (req, res) => {
  try {
    const zipRaw = typeof req.query.zip === "string" ? req.query.zip.trim() : "";
    const latRaw = typeof req.query.lat === "string" ? Number(req.query.lat) : NaN;
    const lonRaw = typeof req.query.lon === "string" ? Number(req.query.lon) : NaN;
    const radiusRaw = typeof req.query.radius_km === "string" ? Number(req.query.radius_km) : 10;
    const radiusKm = Number.isNaN(radiusRaw) ? 10 : Math.min(10, Math.max(0.5, radiusRaw));

    let lat: number | null = null;
    let lon: number | null = null;
    let resolvedZip: string | null = null;

    if (zipRaw && /^\d{5}$/.test(zipRaw)) {
      // Bundled centroids first, then the database table, so ZIP search works before the table is loaded.
      const bundled = lookupZipCentroid(zipRaw);
      const [zcta] = bundled
        ? []
        : await db.select().from(zctaCentroidsTable).where(eq(zctaCentroidsTable.zcta, zipRaw)).limit(1);
      // Last resort, the same Census lookup Find uses for ZIP codes.
      const center = bundled ?? zcta ?? (await geocodeAddressWithCensus(zipRaw));
      if (!center) {
        res.status(404).json({ error: `ZIP code ${zipRaw} was not found in the 2026 Census ZCTA Gazetteer.` });
        return;
      }
      lat = center.lat;
      lon = center.lon;
      resolvedZip = zipRaw;
    } else if (!Number.isNaN(latRaw) && !Number.isNaN(lonRaw) && Math.abs(latRaw) <= 90 && Math.abs(lonRaw) <= 180) {
      lat = latRaw;
      lon = lonRaw;
    } else {
      res.status(400).json({ error: "Provide a 5-digit zip or valid lat and lon coordinates." });
      return;
    }

    // Hard Rule 7: round to 2 decimals for cache keys and never log raw user coordinates
    const { cellKey } = roundCellKey(lat, lon);
    const latDelta = radiusKm / 110.574 + 0.05;
    const lonDelta = radiusKm / (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180))) + 0.05;

    // Query place_items (nrhp, nps, wikidata, gnis): bounding-box prefilter, then great-circle distance in plain SQL (no PostGIS needed)
    const placeQueryPromise = pool.query<{
      id: string;
      source: string;
      source_id: string;
      name: string;
      kind: string;
      inception: string | null;
      designation: string | null;
      source_url: string;
      license: string;
      attribution: string;
      retrieved_at: Date;
      distance_km: number;
      lat: number;
      lon: number;
    }>(
      `SELECT * FROM (SELECT
        id, source, source_id, name, kind, lat, lon, inception, designation, source_url, license, attribution, retrieved_at,
        ROUND((6371.0 * 2 * ASIN(LEAST(1.0, SQRT(
          POWER(SIN(RADIANS(lat - $2) / 2), 2) +
          COS(RADIANS($2)) * COS(RADIANS(lat)) * POWER(SIN(RADIANS(lon - $1) / 2), 2)
        ))))::numeric, 2)::double precision AS distance_km
      FROM place_items
      WHERE suppressed = false
        AND lat BETWEEN $3 AND $4
        AND lon BETWEEN $5 AND $6) AS near
      WHERE distance_km <= $7
      ORDER BY distance_km ASC
      LIMIT 120`,
      [lon, lat, lat - latDelta, lat + latDelta, lon - lonDelta, lon + lonDelta, radiusKm],
    );

    // Query osm_places separately (Hard Rule 8: never merged or deduped with other sources, no religion ranking)
    const osmQueryPromise = pool.query<{
      osm_id: string;
      osm_type: string;
      name: string;
      kind: string;
      license: string;
      retrieved_at: Date;
      distance_km: number;
    }>(
      `SELECT * FROM (SELECT
        osm_id, osm_type, name, kind, license, retrieved_at,
        ROUND((6371.0 * 2 * ASIN(LEAST(1.0, SQRT(
          POWER(SIN(RADIANS(lat - $2) / 2), 2) +
          COS(RADIANS($2)) * COS(RADIANS(lat)) * POWER(SIN(RADIANS(lon - $1) / 2), 2)
        ))))::numeric, 2)::double precision AS distance_km
      FROM osm_places
      WHERE lat BETWEEN $3 AND $4
        AND lon BETWEEN $5 AND $6) AS near
      WHERE distance_km <= $7
      ORDER BY distance_km ASC
      LIMIT 25`,
      [lon, lat, lat - latDelta, lat + latDelta, lon - lonDelta, lon + lonDelta, radiusKm],
    );

    const wikiPromise = fetchNearbyWikipediaArticles(lat, lon, radiusKm);

    // Each source fails on its own: one unavailable source must not empty the others.
    const [placeSettled, osmSettled, wikiSettled] = await Promise.allSettled([
      placeQueryPromise,
      osmQueryPromise,
      wikiPromise,
    ]);
    const failed = [placeSettled, osmSettled, wikiSettled].filter((r) => r.status === "rejected");
    for (const r of failed) {
      logger.error({ err: r.reason instanceof Error ? r.reason.message : String(r.reason) }, "Nearby source failed");
    }
    if (placeSettled.status === "rejected" && osmSettled.status === "rejected") throw new Error("All nearby database sources failed");
    const placeRows = placeSettled.status === "fulfilled" ? placeSettled.value.rows : [];
    const osmRows = osmSettled.status === "fulfilled" ? osmSettled.value.rows : [];
    const wikiArticles = wikiSettled.status === "fulfilled" ? wikiSettled.value : [];

    const historic_register: NearbyItem[] = [];
    const wikidata_places: NearbyItem[] = [];
    const place_names_gnis: NearbyItem[] = [];

    for (const r of placeRows) {
      if (isSensitive(r.name, r.kind)) continue;
      const item: NearbyItem = {
        id: `${r.source}:${r.source_id}`,
        name: r.name,
        kind: r.kind,
        distance_km: Number(r.distance_km),
        lat: r.lat,
        lon: r.lon,
        source_name: placeSourceName(r.source),
        source_url: r.source_url,
        license: r.license,
        attribution: r.attribution,
        retrieved_at: new Date(r.retrieved_at).toISOString(),
        excerpt: null,
        inception: r.inception,
        designation: r.designation,
      };
      if (r.source === "nrhp" || r.source === "nps") {
        if (historic_register.length < 15) historic_register.push(item);
      } else if (r.source === "wikidata") {
        if (wikidata_places.length < 15) wikidata_places.push(item);
      } else if (r.source === "gnis") {
        if (place_names_gnis.length < 15) place_names_gnis.push(item);
      }
    }

    const wikipedia_articles: NearbyItem[] = wikiArticles.map((a) => ({
      id: `wikipedia:${a.pageid}`,
      name: a.title,
      kind: "encyclopedia_article",
      distance_km: a.distanceKm,
      source_name: "Wikipedia",
      source_url: a.url,
      license: "CC BY-SA 4.0",
      attribution: "Wikipedia contributors",
      retrieved_at: a.retrievedAt,
      excerpt: a.extract,
    }));

    const community_institutions_osm: NearbyItem[] = osmRows
      .filter((r) => !isSensitive(r.name, r.kind))
      .slice(0, 15)
      .map((r) => ({
        id: `osm:${r.osm_id}`,
        name: r.name,
        kind: r.kind,
        distance_km: Number(r.distance_km),
        source_name: "OpenStreetMap",
        source_url: `https://www.openstreetmap.org/${r.osm_id}`,
        license: r.license || "ODbL-1.0",
        attribution: "© OpenStreetMap contributors",
        retrieved_at: new Date(r.retrieved_at).toISOString(),
        excerpt: null,
      }));

    const total =
      historic_register.length +
      wikidata_places.length +
      wikipedia_articles.length +
      community_institutions_osm.length +
      place_names_gnis.length;

    logger.info({ cellKey, zip: resolvedZip, radiusKm, total }, "Served /api/nearby");

    res.json({
      radius_km: radiusKm,
      zip: resolvedZip,
      cell_key: cellKey,
      total,
      groups: {
        historic_register,
        wikidata_places,
        wikipedia_articles,
        community_institutions_osm,
        place_names_gnis,
        archives_dpla: [],
      },
    });
  } catch (err) {
    logger.error({ err: err instanceof Error ? err.message : String(err) }, "Error in /api/nearby");
    res.status(500).json({ error: "Could not load nearby places right now. Please try again." });
  }
});

router.post("/nearby/report", interactionRateLimiter, async (req, res) => {
  try {
    const itemRef = typeof req.body?.item_ref === "string" ? req.body.item_ref.trim().slice(0, 160) : "";
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim().slice(0, 500) : "";
    if (!itemRef || !reason) {
      res.status(400).json({ error: "Please select an item and enter a brief reason for the report." });
      return;
    }

    // Hard Rule: item_reports stores no user location
    await db.insert(itemReportsTable).values({
      itemRef,
      reason,
    });

    res.status(201).json({ reported: true });
  } catch (err) {
    logger.error({ err: err instanceof Error ? err.message : String(err) }, "Error in /api/nearby/report");
    res.status(500).json({ error: "Could not submit your report right now." });
  }
});

export default router;
