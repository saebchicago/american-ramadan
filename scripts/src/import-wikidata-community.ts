import { pool } from "@workspace/db";

const WIKIDATA_SPARQL_ENDPOINT = "https://query-next.wikidata.org/sparql";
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

// Grid of US regional centers (25 km radius each; covers key metros + rural Wyoming + regional anchors)
const US_GRID_CENTERS: Array<{ label: string; lat: number; lon: number }> = [
  { label: "Detroit MI (48201)", lat: 42.34, lon: -83.06 },
  { label: "Chicago IL (60601)", lat: 41.89, lon: -87.62 },
  { label: "Houston TX (77002)", lat: 29.76, lon: -95.36 },
  { label: "San Jose CA (95113)", lat: 37.33, lon: -121.89 },
  { label: "Cody WY (82414 rural)", lat: 44.53, lon: -109.06 },
  { label: "Cheyenne WY (82001)", lat: 41.14, lon: -104.82 },
  { label: "Washington DC", lat: 38.90, lon: -77.04 },
  { label: "New York NY", lat: 40.71, lon: -74.01 },
  { label: "Los Angeles CA", lat: 34.05, lon: -118.24 },
  { label: "Boston MA", lat: 42.36, lon: -71.06 },
  { label: "Philadelphia PA", lat: 39.95, lon: -75.17 },
  { label: "Atlanta GA", lat: 33.75, lon: -84.39 },
  { label: "Seattle WA", lat: 47.61, lon: -122.33 },
  { label: "Denver CO", lat: 39.74, lon: -104.99 },
  { label: "Minneapolis MN", lat: 44.98, lon: -93.27 },
  { label: "Phoenix AZ", lat: 33.45, lon: -112.07 },
  { label: "New Orleans LA", lat: 29.95, lon: -90.07 },
  { label: "Miami FL", lat: 25.76, lon: -80.19 },
];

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
  const vintage = new Date().toISOString().slice(0, 10);
  console.log(`Importing Wikidata community places | source: ${WIKIDATA_SPARQL_ENDPOINT} | vintage: ${vintage}`);

  // Pre-load known public NRHP refnums from NPS spatial layer so we can enforce Hard Rule 9
  const nrhpRes = await pool.query<{ source_id: string }>(
    `SELECT source_id FROM place_items WHERE source = 'nrhp' AND suppressed = false`,
  );
  const publicNrhpSet = new Set(nrhpRes.rows.map((r) => r.source_id.trim()));
  console.log(`Loaded ${publicNrhpSet.size} public NPS NRHP reference numbers for coordinate verification.`);

  const typeValues = Object.keys(TYPE_QIDS)
    .map((q) => `wd:${q}`)
    .join(" ");

  let totalUpserted = 0;
  let totalSuppressed = 0;

  for (let i = 0; i < US_GRID_CENTERS.length; i++) {
    const center = US_GRID_CENTERS[i];
    const sparql = `
PREFIX geof: <http://www.opengis.net/def/function/geosparql/>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
SELECT DISTINCT ?item ?itemLabel ?type ?coord ?inception ?designationLabel ?nrhpRef ?website WHERE {
  VALUES ?type { ${typeValues} }
  ?item wdt:P31 ?type ;
        wdt:P17 wd:Q30 ;
        wdt:P625 ?coord .
  BIND(geof:distance(?coord, "Point(${center.lon} ${center.lat})"^^geo:wktLiteral) AS ?distKm)
  FILTER(?distKm <= 25)
  OPTIONAL { ?item wdt:P571 ?inception . }
  OPTIONAL { ?item wdt:P1435 ?designation . }
  OPTIONAL { ?item wdt:P649 ?nrhpRef . }
  OPTIONAL { ?item wdt:P856 ?website . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 250
`;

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
          source, source_id, name, kind, lat, lon, inception, designation, source_url, license, attribution, retrieved_at, suppressed, suppress_reason
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
        ON CONFLICT (source, source_id) DO UPDATE SET
          name = EXCLUDED.name,
          kind = EXCLUDED.kind,
          lat = EXCLUDED.lat,
          lon = EXCLUDED.lon,
          inception = COALESCE(EXCLUDED.inception, place_items.inception),
          designation = COALESCE(EXCLUDED.designation, place_items.designation),
          retrieved_at = EXCLUDED.retrieved_at,
          suppressed = EXCLUDED.suppressed,
          suppress_reason = EXCLUDED.suppress_reason`,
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
        ],
      );
      totalUpserted += 1;
    }

    console.log(`  [${i + 1}/${US_GRID_CENTERS.length}] ${center.label}: ${rows.length} places`);
    // At most 1 query per second
    await sleep(1100);
  }

  console.log(
    `Imported Wikidata | source: ${WIKIDATA_SPARQL_ENDPOINT} | vintage: ${vintage} | rows: ${totalUpserted} | suppressed: ${totalSuppressed}`,
  );
  await pool.end();
}

main().catch(async (err) => {
  console.error("Wikidata community import failed:", err);
  await pool.end();
  process.exit(1);
});
