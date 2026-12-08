import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pool } from "@workspace/db";

const execFileAsync = promisify(execFile);

interface StateEntry {
  name: string;
  code: string;
  slug: string;
  tz: string;
}

const US_STATES: StateEntry[] = [
  { name: "Alabama", code: "AL", slug: "alabama", tz: "America/Chicago" },
  { name: "Alaska", code: "AK", slug: "alaska", tz: "America/Anchorage" },
  { name: "Arizona", code: "AZ", slug: "arizona", tz: "America/Phoenix" },
  { name: "Arkansas", code: "AR", slug: "arkansas", tz: "America/Chicago" },
  { name: "California", code: "CA", slug: "california", tz: "America/Los_Angeles" },
  { name: "Colorado", code: "CO", slug: "colorado", tz: "America/Denver" },
  { name: "Connecticut", code: "CT", slug: "connecticut", tz: "America/New_York" },
  { name: "Delaware", code: "DE", slug: "delaware", tz: "America/New_York" },
  { name: "District of Columbia", code: "DC", slug: "district-of-columbia", tz: "America/New_York" },
  { name: "Florida", code: "FL", slug: "florida", tz: "America/New_York" },
  { name: "Georgia", code: "GA", slug: "georgia", tz: "America/New_York" },
  { name: "Hawaii", code: "HI", slug: "hawaii", tz: "Pacific/Honolulu" },
  { name: "Idaho", code: "ID", slug: "idaho", tz: "America/Boise" },
  { name: "Illinois", code: "IL", slug: "illinois", tz: "America/Chicago" },
  { name: "Indiana", code: "IN", slug: "indiana", tz: "America/Indiana/Indianapolis" },
  { name: "Iowa", code: "IA", slug: "iowa", tz: "America/Chicago" },
  { name: "Kansas", code: "KS", slug: "kansas", tz: "America/Chicago" },
  { name: "Kentucky", code: "KY", slug: "kentucky", tz: "America/New_York" },
  { name: "Louisiana", code: "LA", slug: "louisiana", tz: "America/Chicago" },
  { name: "Maine", code: "ME", slug: "maine", tz: "America/New_York" },
  { name: "Maryland", code: "MD", slug: "maryland", tz: "America/New_York" },
  { name: "Massachusetts", code: "MA", slug: "massachusetts", tz: "America/New_York" },
  { name: "Michigan", code: "MI", slug: "michigan", tz: "America/Detroit" },
  { name: "Minnesota", code: "MN", slug: "minnesota", tz: "America/Chicago" },
  { name: "Mississippi", code: "MS", slug: "mississippi", tz: "America/Chicago" },
  { name: "Missouri", code: "MO", slug: "missouri", tz: "America/Chicago" },
  { name: "Montana", code: "MT", slug: "montana", tz: "America/Denver" },
  { name: "Nebraska", code: "NE", slug: "nebraska", tz: "America/Chicago" },
  { name: "Nevada", code: "NV", slug: "nevada", tz: "America/Los_Angeles" },
  { name: "New Hampshire", code: "NH", slug: "new-hampshire", tz: "America/New_York" },
  { name: "New Jersey", code: "NJ", slug: "new-jersey", tz: "America/New_York" },
  { name: "New Mexico", code: "NM", slug: "new-mexico", tz: "America/Denver" },
  { name: "New York", code: "NY", slug: "new-york", tz: "America/New_York" },
  { name: "North Carolina", code: "NC", slug: "north-carolina", tz: "America/New_York" },
  { name: "North Dakota", code: "ND", slug: "north-dakota", tz: "America/Chicago" },
  { name: "Ohio", code: "OH", slug: "ohio", tz: "America/New_York" },
  { name: "Oklahoma", code: "OK", slug: "oklahoma", tz: "America/Chicago" },
  { name: "Oregon", code: "OR", slug: "oregon", tz: "America/Los_Angeles" },
  { name: "Pennsylvania", code: "PA", slug: "pennsylvania", tz: "America/New_York" },
  { name: "Rhode Island", code: "RI", slug: "rhode-island", tz: "America/New_York" },
  { name: "South Carolina", code: "SC", slug: "south-carolina", tz: "America/New_York" },
  { name: "South Dakota", code: "SD", slug: "south-dakota", tz: "America/Chicago" },
  { name: "Tennessee", code: "TN", slug: "tennessee", tz: "America/Chicago" },
  { name: "Texas", code: "TX", slug: "texas", tz: "America/Chicago" },
  { name: "Utah", code: "UT", slug: "utah", tz: "America/Denver" },
  { name: "Vermont", code: "VT", slug: "vermont", tz: "America/New_York" },
  { name: "Virginia", code: "VA", slug: "virginia", tz: "America/New_York" },
  { name: "Washington", code: "WA", slug: "washington", tz: "America/Los_Angeles" },
  { name: "West Virginia", code: "WV", slug: "west-virginia", tz: "America/New_York" },
  { name: "Wisconsin", code: "WI", slug: "wisconsin", tz: "America/Chicago" },
  { name: "Wyoming", code: "WY", slug: "wyoming", tz: "America/Denver" },
];

const DROPPED_HISTORIC = new Set([
  "archaeological_site",
  "tomb",
  "tumulus",
  "barrow",
  "megalith",
  "rune_stone",
  "battlefield",
]);

const DROPPED_SITE_TYPE = new Set([
  "burial_mound",
  "necropolis",
  "megalith",
  "petroglyph",
  "tumulus",
  "mound",
]);

const SUPPRESSED_NAME_RE =
  /\b(archaeological|archeological|burial\s+ground|burial\s+mound|indian\s+mound|effigy\s+mound|sacred\s+site|ceremonial\s+site|petroglyph|cemetery|graveyard|mausoleum)\b/i;

const KEPT_AMENITIES = new Set([
  "library",
  "community_centre",
  "townhall",
  "place_of_worship",
  "school",
]);

const PROGRESS_FILE = "/tmp/geofabrik-osm-progress.json";
const WORK_DIR = "/tmp/geofabrik-osm";

function loadProgress(): Record<string, { extractDate: string; rows: number; sourceUrl: string; completedAt: string }> {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, "utf8"));
    }
  } catch {
    // ignore corrupt progress file
  }
  return {};
}

function saveProgress(data: Record<string, { extractDate: string; rows: number; sourceUrl: string; completedAt: string }>) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(data, null, 2));
}

function isDroppedTag(tags: Record<string, string>, name: string): boolean {
  const historic = (tags.historic || "").toLowerCase();
  const siteType = (tags.site_type || "").toLowerCase();
  const landuse = (tags.landuse || "").toLowerCase();
  const amenity = (tags.amenity || "").toLowerCase();
  if (DROPPED_HISTORIC.has(historic)) return true;
  if (DROPPED_SITE_TYPE.has(siteType)) return true;
  if (landuse === "cemetery" || amenity === "grave_yard" || Boolean(tags.cemetery)) return true;
  if (SUPPRESSED_NAME_RE.test(name)) return true;
  return false;
}

function classifyKind(tags: Record<string, string>): string | null {
  if (tags.tourism === "museum") return "museum";
  if (tags.amenity && KEPT_AMENITIES.has(tags.amenity)) return tags.amenity;
  if (tags.leisure === "park") return "park";
  if (tags.historic) return `historic:${tags.historic}`;
  if (tags.heritage) return "heritage";
  return null;
}

function computeGeometryCentroid(geom: { type: string; coordinates: unknown } | null): { lat: number; lon: number } | null {
  if (!geom || !geom.coordinates) return null;
  if (geom.type === "Point") {
    const [lon, lat] = geom.coordinates as [number, number];
    if (typeof lat === "number" && typeof lon === "number") return { lat, lon };
    return null;
  }
  let sumLat = 0;
  let sumLon = 0;
  let count = 0;
  function walk(coords: unknown) {
    if (!Array.isArray(coords)) return;
    if (coords.length >= 2 && typeof coords[0] === "number" && typeof coords[1] === "number") {
      sumLon += coords[0];
      sumLat += coords[1];
      count += 1;
      return;
    }
    for (const c of coords) walk(c);
  }
  walk(geom.coordinates);
  if (count === 0) return null;
  return { lat: sumLat / count, lon: sumLon / count };
}

function extractTags(props: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  const keepKeys = new Set([
    "historic",
    "heritage",
    "tourism",
    "amenity",
    "leisure",
    "wikidata",
    "ref:nrhp",
    "website",
    "addr:housenumber",
    "addr:street",
    "addr:city",
    "addr:state",
    "addr:postcode",
    "opening_hours",
    "wheelchair",
  ]);
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === "string" && keepKeys.has(k)) {
      out[k] = v;
    }
  }
  return out;
}

async function importState(state: StateEntry): Promise<{ sourceUrl: string; extractDate: string; rows: number }> {
  fs.mkdirSync(WORK_DIR, { recursive: true });
  const sourceUrl = `https://download.geofabrik.de/north-america/us/${state.slug}-latest.osm.pbf`;
  const pbfPath = path.join(WORK_DIR, `${state.slug}.osm.pbf`);
  const filteredPath = path.join(WORK_DIR, `${state.slug}-filtered.osm.pbf`);
  const geojsonPath = path.join(WORK_DIR, `${state.slug}.geojsonseq`);

  try {
    // Download PBF with curl (follows 301 redirect and captures Last-Modified)
    const headRes = await fetch(sourceUrl, { method: "HEAD", redirect: "follow" });
    if (!headRes.ok) {
      throw new Error(`HEAD ${sourceUrl} failed with HTTP ${headRes.status}`);
    }
    const extractDate = headRes.headers.get("last-modified") || new Date().toISOString();

    await execFileAsync("curl", ["-fsSL", "-o", pbfPath, sourceUrl], { maxBuffer: 10 * 1024 * 1024 });

    // Filter PBF with osmium tags-filter
    await execFileAsync(
      "osmium",
      [
        "tags-filter",
        pbfPath,
        "nwr/historic",
        "nwr/heritage",
        "nwr/tourism=museum",
        "nwr/amenity=library,community_centre,townhall,place_of_worship,school",
        "nwr/leisure=park",
        "-o",
        filteredPath,
        "--overwrite",
      ],
      { maxBuffer: 20 * 1024 * 1024 },
    );

    // Export points and polygons as GeoJSONSeq with OSM type+id
    await execFileAsync(
      "osmium",
      [
        "export",
        filteredPath,
        "--geometry-types=point,polygon",
        "--add-unique-id=type_id",
        "-f",
        "geojsonseq",
        "-o",
        geojsonPath,
        "--overwrite",
      ],
      { maxBuffer: 20 * 1024 * 1024 },
    );

    // Stream-parse GeoJSONSeq into deduplicated rows
    const rowsMap = new Map<
      string,
      {
        osmId: string;
        osmType: string;
        name: string;
        kind: string;
        lat: number;
        lon: number;
        tags: Record<string, string>;
        address: string | null;
        city: string | null;
        region: string;
        postalCode: string | null;
        timezone: string;
      }
    >();

    const rl = readline.createInterface({
      input: fs.createReadStream(geojsonPath, { encoding: "utf8" }),
      crlfDelay: Infinity,
    });

    for await (const rawLine of rl) {
      const line = rawLine.replace(/^\x1e/, "").trim();
      if (!line) continue;
      let feat: {
        id?: string;
        geometry?: { type: string; coordinates: unknown } | null;
        properties?: Record<string, unknown>;
      };
      try {
        feat = JSON.parse(line);
      } catch {
        continue;
      }
      const props = feat.properties || {};
      const name = (typeof props.name === "string" ? props.name : typeof props["name:en"] === "string" ? props["name:en"] : "").trim();
      if (!name) continue;

      const tagsAll: Record<string, string> = {};
      for (const [k, v] of Object.entries(props)) {
        if (typeof v === "string") tagsAll[k] = v;
      }

      if (isDroppedTag(tagsAll, name)) continue;
      const kind = classifyKind(tagsAll);
      if (!kind) continue;

      const centroid = computeGeometryCentroid(feat.geometry || null);
      if (!centroid || Number.isNaN(centroid.lat) || Number.isNaN(centroid.lon)) continue;

      const rawId = typeof feat.id === "string" ? feat.id : "";
      let osmType = "node";
      let numericId = rawId;
      if (rawId.startsWith("n")) {
        osmType = "node";
        numericId = rawId.slice(1);
      } else if (rawId.startsWith("w")) {
        osmType = "way";
        numericId = rawId.slice(1);
      } else if (rawId.startsWith("r")) {
        osmType = "relation";
        numericId = rawId.slice(1);
      }
      if (!numericId) continue;

      const osmId = `${osmType}/${numericId}`;
      const keptTags = extractTags(props);
      const streetParts = [tagsAll["addr:housenumber"], tagsAll["addr:street"]].filter(Boolean).join(" ");
      const city = tagsAll["addr:city"] || null;
      const postalCode = tagsAll["addr:postcode"] || null;
      const address = [streetParts, city, state.code, postalCode].filter(Boolean).join(", ") || null;

      rowsMap.set(osmId, {
        osmId,
        osmType,
        name: name.slice(0, 240),
        kind,
        lat: centroid.lat,
        lon: centroid.lon,
        tags: keptTags,
        address,
        city,
        region: state.code,
        postalCode,
        timezone: state.tz,
      });
    }

    const rows = Array.from(rowsMap.values());
    const now = new Date();

    // Atomic replacement per state: keep existing rows until replacement succeeds
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM osm_places WHERE region = $1", [state.code]);

      const BATCH_SIZE = 500;
      for (let i = 0; i < rows.length; i += BATCH_SIZE) {
        const batch = rows.slice(i, i + BATCH_SIZE);
        const values: unknown[] = [];
        const placeholders: string[] = [];
        batch.forEach((r, idx) => {
          const base = idx * 14;
          placeholders.push(
            `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}::jsonb, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13}, $${base + 14})`,
          );
          values.push(
            r.osmId,
            r.osmType,
            r.name,
            r.kind,
            r.lat,
            r.lon,
            JSON.stringify(r.tags),
            r.address,
            r.city,
            r.region,
            r.postalCode,
            "US",
            r.timezone,
            now,
          );
        });

        await client.query(
          `INSERT INTO osm_places (
            osm_id, osm_type, name, kind, lat, lon, tags, address, city, region, postal_code, country, timezone, retrieved_at
          ) VALUES ${placeholders.join(", ")}
          ON CONFLICT (osm_id) DO UPDATE SET
            osm_type = EXCLUDED.osm_type,
            name = EXCLUDED.name,
            kind = EXCLUDED.kind,
            lat = EXCLUDED.lat,
            lon = EXCLUDED.lon,
            tags = EXCLUDED.tags,
            address = EXCLUDED.address,
            city = EXCLUDED.city,
            region = EXCLUDED.region,
            postal_code = EXCLUDED.postal_code,
            timezone = EXCLUDED.timezone,
            retrieved_at = EXCLUDED.retrieved_at,
            last_imported_at = EXCLUDED.retrieved_at`,
          values,
        );
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }

    return { sourceUrl, extractDate, rows: rows.length };
  } finally {
    for (const f of [pbfPath, filteredPath, geojsonPath]) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch {
        // ignore cleanup error
      }
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const stateArg = args.find((a) => a.startsWith("--state="))?.slice("--state=".length);
  const force = args.includes("--force");

  let targets = US_STATES;
  if (stateArg) {
    const requestedList = stateArg.split(",").map((s) => s.trim().toUpperCase());
    targets = requestedList
      .map((req) => US_STATES.find((s) => s.code === req || s.name.toUpperCase() === req))
      .filter((s): s is StateEntry => Boolean(s));
  }

  const progress = loadProgress();
  console.log(`Geofabrik OSM importer starting for ${targets.length} state(s)...`);

  let totalRows = 0;
  for (let i = 0; i < targets.length; i++) {
    const st = targets[i];
    if (!force && progress[st.code]) {
      console.log(`[${i + 1}/${targets.length}] ${st.code} (${st.name}): already imported (${progress[st.code].rows} rows, extract ${progress[st.code].extractDate}), skipping`);
      totalRows += progress[st.code].rows;
      continue;
    }

    try {
      const res = await importState(st);
      progress[st.code] = {
        extractDate: res.extractDate,
        rows: res.rows,
        sourceUrl: res.sourceUrl,
        completedAt: new Date().toISOString(),
      };
      saveProgress(progress);
      totalRows += res.rows;
      console.log(
        `[${i + 1}/${targets.length}] ${st.code} (${st.name}): ${res.rows} rows | extract: ${res.extractDate} | source: ${res.sourceUrl}`,
      );
    } catch (err) {
      console.error(`[${i + 1}/${targets.length}] ${st.code} (${st.name}) FAILED:`, err instanceof Error ? err.message : err);
    }
  }

  console.log(`Geofabrik OSM import complete. Processed total rows: ${totalRows}`);
  await pool.end();
}

main().catch(async (err) => {
  console.error("Geofabrik OSM importer fatal error:", err);
  await pool.end();
  process.exit(1);
});
