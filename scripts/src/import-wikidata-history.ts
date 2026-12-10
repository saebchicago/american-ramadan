import { getHistoryCenters, hasFlag, parseCountryArg } from "./lib/countries";
import { buildHistoryQuery, WIKIDATA_SPARQL_ENDPOINT } from "./lib/place-queries";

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

async function main() {
  const args = process.argv.slice(2);
  const country = parseCountryArg(args);
  const dryRun = hasFlag(args, "--dry-run");
  const centers = getHistoryCenters(country);

  if (dryRun) {
    console.log(`[dry-run] Wikidata history import for ${country.code} (${country.name}, ${country.qid}). No network, no DB writes.`);
    console.log(`[dry-run] Endpoint: ${WIKIDATA_SPARQL_ENDPOINT}`);
    console.log(`[dry-run] Timezones: ${country.timezones.join(", ")}`);
    console.log(`[dry-run] Planned grid (${centers.length} anchors, 25 km radius each):`);
    for (const c of centers) console.log(`  ${c.label}${c.qid ? ` (${c.qid})` : ""}: ${c.lat}, ${c.lon}`);
    console.log(`[dry-run] Query for the first anchor (${centers[0].label}); the other anchors differ only in the point:`);
    console.log(buildHistoryQuery(country, centers[0]));
    return;
  }

  const { db, historyPlacesTable, pool } = await import("@workspace/db");
  console.log(`Querying ${WIKIDATA_SPARQL_ENDPOINT} for ${country.code} using geof:distance (25 km radius)...`);
  let totalUpserted = 0;

  for (const center of centers) {
    const sparql = buildHistoryQuery(country, center);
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
          region: center.region ?? country.code,
          country: country.code,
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
            region: center.region ?? country.code,
            country: country.code,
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

  console.log(`Wikidata query-next import complete for ${country.code} (${totalUpserted} rows).`);
  await pool.end();
}

main().catch((err) => {
  console.error("Wikidata import failed:", err);
  process.exit(1);
});
