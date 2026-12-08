import { db, historyPlacesTable, pool } from "@workspace/db";

interface SparqlBinding {
  item?: { value: string };
  itemLabel?: { value: string };
  coord?: { value: string };
  inception?: { value: string };
  article?: { value: string };
  adminLabel?: { value: string };
}

const STATE_NAME_TO_CODE: Record<string, string> = {
  alabama: "AL", alaska: "AK", arizona: "AZ", arkansas: "AR", california: "CA", colorado: "CO",
  connecticut: "CT", delaware: "DE", "district of columbia": "DC", florida: "FL", georgia: "GA",
  hawaii: "HI", idaho: "ID", illinois: "IL", indiana: "IN", iowa: "IA", kansas: "KS", kentucky: "KY",
  louisiana: "LA", maine: "ME", maryland: "MD", massachusetts: "MA", michigan: "MI", minnesota: "MN",
  mississippi: "MS", missouri: "MO", montana: "MT", nebraska: "NE", nevada: "NV",
  "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM", "new york": "NY",
  "north carolina": "NC", "north dakota": "ND", ohio: "OH", oklahoma: "OK", oregon: "OR",
  pennsylvania: "PA", "rhode island": "RI", "south carolina": "SC", "south dakota": "SD",
  tennessee: "TN", texas: "TX", utah: "UT", vermont: "VT", virginia: "VA", washington: "WA",
  "west virginia": "WV", wisconsin: "WI", wyoming: "WY",
};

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

function normalizeState(raw?: string): string | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase();
  if (STATE_NAME_TO_CODE[lower]) return STATE_NAME_TO_CODE[lower];
  for (const [name, code] of Object.entries(STATE_NAME_TO_CODE)) {
    if (lower.includes(name)) return code;
  }
  return null;
}

async function main() {
  console.log("Querying Wikidata SPARQL for mosques and Islamic centers in the United States...");

  const sparql = `
SELECT DISTINCT ?item ?itemLabel ?coord ?inception ?article ?adminLabel WHERE {
  VALUES ?type { wd:Q32815 wd:Q11748801 }
  ?item wdt:P31 ?type ;
        wdt:P17 wd:Q30 ;
        wdt:P625 ?coord .
  OPTIONAL { ?item wdt:P571 ?inception . }
  OPTIONAL {
    ?article schema:about ?item ;
             schema:isPartOf <https://en.wikipedia.org/> .
  }
  OPTIONAL { ?item wdt:P131 ?admin . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 600
`;

  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/sparql-results+json",
      "User-Agent": "AmericanRamadanBuildathon/1.0 (https://github.com/saebchicago/american-ramadan; contact: usmuslim.org)",
    },
    signal: AbortSignal.timeout(60000),
  });

  if (!res.ok) {
    throw new Error(`Wikidata SPARQL returned HTTP ${res.status}`);
  }

  const data = (await res.json()) as { results?: { bindings?: SparqlBinding[] } };
  const bindings = data.results?.bindings || [];
  console.log(`Received ${bindings.length} rows from Wikidata SPARQL.`);

  const deduped = new Map<string, typeof historyPlacesTable.$inferInsert>();
  const now = new Date();

  for (const row of bindings) {
    const uri = row.item?.value;
    const name = row.itemLabel?.value?.trim();
    const coordStr = row.coord?.value;
    if (!uri || !name || !coordStr) continue;
    // Skip raw QID labels
    if (/^Q\d+$/.test(name)) continue;

    const qid = uri.split("/").pop() || "";
    if (!/^Q\d+$/.test(qid)) continue;

    const pt = parseWktPoint(coordStr);
    if (!pt) continue;

    const inceptionYear = parseInceptionYear(row.inception?.value);
    const wikipediaUrl = row.article?.value || null;
    const adminRaw = row.adminLabel?.value?.trim() || null;
    const region = normalizeState(adminRaw || undefined) || null;
    const city = adminRaw && !/^Q\d+$/.test(adminRaw) && !STATE_NAME_TO_CODE[adminRaw.toLowerCase()] ? adminRaw : null;
    const kind = name.toLowerCase().includes("center") || name.toLowerCase().includes("centre")
      ? "islamic_center"
      : "mosque";

    const existing = deduped.get(qid);
    if (!existing) {
      deduped.set(qid, {
        wikidataQid: qid,
        name,
        kind,
        inceptionYear,
        lat: pt.lat,
        lon: pt.lon,
        city,
        region,
        wikipediaUrl,
        sourceUrl: `https://www.wikidata.org/wiki/${qid}`,
        fetchedAt: now,
      });
    } else {
      // Fill missing optional fields if another binding had them
      if (!existing.inceptionYear && inceptionYear) existing.inceptionYear = inceptionYear;
      if (!existing.wikipediaUrl && wikipediaUrl) existing.wikipediaUrl = wikipediaUrl;
      if (!existing.region && region) existing.region = region;
      if (!existing.city && city) existing.city = city;
    }
  }

  let upserted = 0;
  for (const item of deduped.values()) {
    await db
      .insert(historyPlacesTable)
      .values(item)
      .onConflictDoUpdate({
        target: historyPlacesTable.wikidataQid,
        set: {
          name: item.name,
          kind: item.kind,
          inceptionYear: item.inceptionYear,
          lat: item.lat,
          lon: item.lon,
          city: item.city,
          region: item.region,
          wikipediaUrl: item.wikipediaUrl,
          sourceUrl: item.sourceUrl,
          fetchedAt: now,
        },
      });
    upserted += 1;
  }

  console.log(`Upserted ${upserted} US historical places into history_places.`);
  await pool.end();
}

main().catch(async (err) => {
  console.error("Wikidata history import failed:", err);
  await pool.end();
  process.exit(1);
});
