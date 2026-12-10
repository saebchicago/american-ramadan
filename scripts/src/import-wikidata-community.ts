import { getCommunityCenters, hasFlag, parseCountryArg } from "./lib/countries";
import { buildCommunityQuery, WIKIDATA_SPARQL_ENDPOINT } from "./lib/place-queries";
const LICENSE = "CC0 1.0";
const ATTRIBUTION = "Wikidata";

// Confirmed on wikidata.org via wbgetentities:
// P625 = coordinate location, P571 = inception, P1435 = heritage designation,
// P649 = NRHP reference number, P18 = image, P856 = official website
// Q33506 = museum, Q7075 = library, Q22698 = park, Q35112127 = historic building,
// Q4989906 = monument, Q1370598 = structure of worship, Q3914 = school,
// Q543654 = town hall (Rathaus), Q77115 = community center, Q30 = United States
const TYPE_QIDS: Record<string, string> = {
  Q33506: "museum",
  Q7075: "library",
  Q22698: "park",
  Q35112127: "historic_building",
  Q4989906: "monument",
  Q1370598: "place_of_worship",
  Q3914: "school",
  Q543654: "town_hall",
  Q77115: "community_centre",
};

const SENSITIVE_NAME_RE =
  /\b(archaeological|archeological|burial\s+ground|burial\s+mound|indian\s+mound|effigy\s+mound|sacred\s+site|ceremonial\s+site|petroglyph|cemetery|graveyard|necropolis)\b/i;

function getWikimediaUserAgent(): string {
  const publicAppUrl = (process.env.PUBLIC_APP_URL || "https://Ramadanmap.replit.app").trim();
  const contactEmail = (process.env.CONTACT_EMAIL || "").trim();
  if (!contactEmail) {
    throw new Error("CONTACT_EMAIL secret is required for Wikimedia requests.");
  }
  return `AmericanRamadan/0.1 (${publicAppUrl}; ${contactEmail}) node/${process.versions.node}`;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function parseWktPoint(wkt: string): { lat: number; lon: number } | null {
  const m = wkt.match(/Point\(\s*([-+]?\d+(?:\.\d+)?)\s+([-+]?\d+(?:\.\d+)?)\s*\)/i);
  if (!m) return null;
  const lon = Number(m[1]);
  const lat = Number(m[2]);
  if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
  return { lat, lon };
}

function parseYear(raw?: string): string | null {
  if (!raw) return null;
  const m = raw.match(/^(\d{4})/);
  return m ? m[1] : null;
}

async function runSparql(query: string): Promise<Array<Record<string, { value: string }>>> {
  const url = `${WIKIDATA_SPARQL_ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
  const ua = getWikimediaUserAgent();

  for (let attempt = 0; attempt <= 3; attempt++) {
    const res = await fetch(url, {
      headers: {
        Accept: "application/sparql-results+json",
        "Accept-Encoding": "gzip",
        "User-Agent": ua,
      },
      signal: AbortSignal.timeout(60000),
    });

    if (res.status === 429 || res.status === 503 || res.status === 504) {
      if (attempt === 3) {
        console.warn(`  Wikidata HTTP ${res.status} after retries, skipping cell`);
        return [];
      }
      const retryAfter = Number(res.headers.get("retry-after"));
      const waitMs = !Number.isNaN(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 5000 * Math.pow(2, attempt);
      console.warn(`  Wikidata HTTP ${res.status}, backing off ${waitMs}ms...`);
      await sleep(waitMs);
      continue;
    }

    if (!res.ok) {
      console.warn(`  Wikidata HTTP ${res.status}, skipping cell`);
      return [];
    }

    const data = (await res.json()) as { results?: { bindings?: Array<Record<string, { value: string }>> } };
    return data.results?.bindings || [];
  }
  return [];
}

async function main() {
  const args = process.argv.slice(2);
  const country = parseCountryArg(args);
  const dryRun = hasFlag(args, "--dry-run");
  const centers = getCommunityCenters(country);
  const typeQids = Object.keys(TYPE_QIDS);

  if (dryRun) {
    console.log(`[dry-run] Wikidata community import for ${country.code} (${country.name}, ${country.qid}). No network, no DB writes.`);
    console.log(`[dry-run] Endpoint: ${WIKIDATA_SPARQL_ENDPOINT}`);
    console.log(`[dry-run] Timezones: ${country.timezones.join(", ")}`);
    console.log(`[dry-run] Planned grid (${centers.length} anchors, 25 km radius each):`);
    for (const c of centers) console.log(`  ${c.label}${c.qid ? ` (${c.qid})` : ""}: ${c.lat}, ${c.lon}`);
    console.log(`[dry-run] Query for the first anchor (${centers[0].label}); the other anchors differ only in the point:`);
    console.log(buildCommunityQuery(country, centers[0], typeQids));
    return;
  }

  const { pool } = await import("@workspace/db");
  const vintage = new Date().toISOString().slice(0, 10);
  console.log(`Importing Wikidata community places for ${country.code} | source: ${WIKIDATA_SPARQL_ENDPOINT} | vintage: ${vintage}`);

  // Pre-load known public NRHP refnums from NPS spatial layer so we can enforce Hard Rule 9 (US rows only)
  const nrhpRes =
    country.code === "US"
      ? await pool.query<{ source_id: string }>(
          `SELECT source_id FROM place_items WHERE source = 'nrhp' AND suppressed = false`,
        )
      : { rows: [] as Array<{ source_id: string }> };
  const publicNrhpSet = new Set(nrhpRes.rows.map((r) => r.source_id.trim()));
  console.log(`Loaded ${publicNrhpSet.size} public NPS NRHP reference numbers for coordinate verification.`);

  let totalUpserted = 0;
  let totalSuppressed = 0;

  for (let i = 0; i < centers.length; i++) {
    const center = centers[i];
    const sparql = buildCommunityQuery(country, center, typeQids);

    const bindings = await runSparql(sparql);
    const now = new Date();
    const dedup = new Map<
      string,
      {
        sourceId: string;
        name: string;
        kind: string;
        lat: number;
        lon: number;
        inception: string | null;
        designation: string | null;
        suppressed: boolean;
        suppressReason: string | null;
      }
    >();

    for (const row of bindings) {
      const uri = row.item?.value;
      const name = row.itemLabel?.value?.trim();
      const coordStr = row.coord?.value;
      if (!uri || !name || !coordStr || /^Q\d+$/.test(name)) continue;

      const qid = uri.split("/").pop() || "";
      if (!/^Q\d+$/.test(qid)) continue;
      const pt = parseWktPoint(coordStr);
      if (!pt) continue;

      const typeQid = row.type?.value?.split("/").pop() || "";
      const kind = TYPE_QIDS[typeQid] || "community_place";
      const nrhpRef = row.nrhpRef?.value?.trim() || null;

      // Hard Rule 9: suppress archaeological/burial/sacred sites AND any item whose NRHP refnum is absent from NPS public spatial layer
      let suppressed = false;
      let suppressReason: string | null = null;
      if (SENSITIVE_NAME_RE.test(name)) {
        suppressed = true;
        suppressReason = "sensitive_cultural_site";
      } else if (nrhpRef && publicNrhpSet.size > 0 && !publicNrhpSet.has(nrhpRef)) {
        suppressed = true;
        suppressReason = "nrhp_absent_from_nps_spatial_layer";
      }

      if (!dedup.has(qid)) {
        dedup.set(qid, {
          sourceId: qid,
          name: name.slice(0, 240),
          kind,
          lat: pt.lat,
          lon: pt.lon,
          inception: parseYear(row.inception?.value),
          designation: row.designationLabel?.value && !/^Q\d+$/.test(row.designationLabel.value) ? row.designationLabel.value : null,
          suppressed,
          suppressReason,
        });
      }
    }

    const rows = Array.from(dedup.values());
    for (const r of rows) {
      if (r.suppressed) totalSuppressed += 1;
      await pool.query(
        `INSERT INTO place_items (
          source, source_id, name, kind, lat, lon, inception, designation, source_url, license, attribution, retrieved_at, suppressed, suppress_reason, country
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        ON CONFLICT (source, source_id) DO UPDATE SET
          name = EXCLUDED.name,
          kind = EXCLUDED.kind,
          lat = EXCLUDED.lat,
          lon = EXCLUDED.lon,
          inception = COALESCE(EXCLUDED.inception, place_items.inception),
          designation = COALESCE(EXCLUDED.designation, place_items.designation),
          retrieved_at = EXCLUDED.retrieved_at,
          suppressed = EXCLUDED.suppressed,
          suppress_reason = EXCLUDED.suppress_reason,
          country = EXCLUDED.country`,
        [
          "wikidata",
          r.sourceId,
          r.name,
          r.kind,
          r.lat,
          r.lon,
          r.inception,
          r.designation,
          `https://www.wikidata.org/wiki/${r.sourceId}`,
          LICENSE,
          ATTRIBUTION,
          now,
          r.suppressed,
          r.suppressReason,
          country.code,
        ],
      );
      totalUpserted += 1;
    }

    console.log(`  [${i + 1}/${centers.length}] ${center.label}: ${rows.length} places`);
    // At most 1 query per second
    await sleep(1100);
  }

  console.log(
    `Imported Wikidata | source: ${WIKIDATA_SPARQL_ENDPOINT} | vintage: ${vintage} | rows: ${totalUpserted} | suppressed: ${totalSuppressed}`,
  );
  await pool.end();
}

main().catch((err) => {
  console.error("Wikidata community import failed:", err);
  process.exit(1);
});
