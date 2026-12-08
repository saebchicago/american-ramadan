import { db, historyPlacesTable, pool } from "@workspace/db";

const WIKIDATA_SPARQL_ENDPOINT = "https://query-next.wikidata.org/sparql";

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

async function sparqlQuery(query: string): Promise<Array<Record<string, { value: string }>>> {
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
      if (attempt === 3) throw new Error(`Wikidata query-next returned HTTP ${res.status}`);
      const retryAfter = Number(res.headers.get("retry-after"));
      const waitMs = !Number.isNaN(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 5000 * Math.pow(2, attempt);
      console.warn(`Wikidata HTTP ${res.status}, backing off ${waitMs}ms...`);
      await sleep(waitMs);
      continue;
    }

    if (!res.ok) {
      throw new Error(`Wikidata query-next returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as { results?: { bindings?: Array<Record<string, { value: string }>> } };
    return data.results?.bindings || [];
  }
  return [];
}

function parseWktPoint(wkt: string): { lat: number; lon: number } | null {
  const m = wkt.match(/Point\(\s*([-+]?\d+(?:\.\d+)?)\s+([-+]?\d+(?:\.\d+)?)\s*\)/i);
  if (!m) return null;
  const lon = Number(m[1]);
  const lat = Number(m[2]);
  if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
  return { lat, lon };
}

function parseInceptionYear(raw?: string): number | null {
  if (!raw) return null;
  const m = raw.match(/^(\d{4})/);
  if (!m) return null;
  const yr = Number(m[1]);
  return yr >= 1600 && yr <= 2030 ? yr : null;
}

const SAMPLE_CENTERS: Array<{ label: string; region: string; lat: number; lon: number }> = [
  { label: "Detroit MI", region: "MI", lat: 42.33, lon: -83.05 },
  { label: "Chicago IL", region: "IL", lat: 41.88, lon: -87.63 },
  { label: "Houston TX", region: "TX", lat: 29.76, lon: -95.36 },
  { label: "San Jose CA", region: "CA", lat: 37.34, lon: -121.89 },
];

async function main() {
  console.log(`Querying ${WIKIDATA_SPARQL_ENDPOINT} using geof:distance (25 km radius)...`);
  let totalUpserted = 0;

  for (const center of SAMPLE_CENTERS) {
    const sparql = `
PREFIX geof: <http://www.opengis.net/def/function/geosparql/>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
SELECT DISTINCT ?item ?itemLabel ?coord ?inception ?article WHERE {
  VALUES ?type { wd:Q32815 wd:Q1370598 }
  ?item wdt:P31 ?type ;
        wdt:P17 wd:Q30 ;
        wdt:P625 ?coord .
  BIND(geof:distance(?coord, "Point(${center.lon} ${center.lat})"^^geo:wktLiteral) AS ?distKm)
  FILTER(?distKm <= 25)
  OPTIONAL { ?item wdt:P571 ?inception . }
  OPTIONAL {
    ?article schema:about ?item ;
             schema:isPartOf <https://en.wikipedia.org/> .
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 100
`;
    const bindings = await sparqlQuery(sparql);
    const now = new Date();
    let count = 0;

    for (const row of bindings) {
      const uri = row.item?.value;
      const name = row.itemLabel?.value?.trim();
      const coordStr = row.coord?.value;
      if (!uri || !name || !coordStr || /^Q\d+$/.test(name)) continue;
      const qid = uri.split("/").pop() || "";
      if (!/^Q\d+$/.test(qid)) continue;
      const pt = parseWktPoint(coordStr);
      if (!pt) continue;

      await db
        .insert(historyPlacesTable)
        .values({
          wikidataQid: qid,
          name,
          kind: "place_of_worship",
          inceptionYear: parseInceptionYear(row.inception?.value),
          lat: pt.lat,
          lon: pt.lon,
          city: null,
          region: center.region,
          wikipediaUrl: row.article?.value || null,
          sourceUrl: `https://www.wikidata.org/wiki/${qid}`,
          fetchedAt: now,
        })
        .onConflictDoUpdate({
          target: historyPlacesTable.wikidataQid,
          set: {
            name,
            inceptionYear: parseInceptionYear(row.inception?.value),
            lat: pt.lat,
            lon: pt.lon,
            region: center.region,
            wikipediaUrl: row.article?.value || null,
            fetchedAt: now,
          },
        });
      count += 1;
    }

    totalUpserted += count;
    console.log(`  ${center.label}: ${count} rows`);
    await sleep(1100);
  }

  console.log(`Wikidata query-next import complete (${totalUpserted} rows).`);
  await pool.end();
}

main().catch(async (err) => {
  console.error("Wikidata import failed:", err);
  await pool.end();
  process.exit(1);
});
