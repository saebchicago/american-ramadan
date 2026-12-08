import { db, osmPlacesTable, pool } from "@workspace/db";

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const US_STATES: Array<[string, string, string]> = [
  ["Alabama", "AL", "America/Chicago"],
  ["Alaska", "AK", "America/Anchorage"],
  ["Arizona", "AZ", "America/Phoenix"],
  ["Arkansas", "AR", "America/Chicago"],
  ["California", "CA", "America/Los_Angeles"],
  ["Colorado", "CO", "America/Denver"],
  ["Connecticut", "CT", "America/New_York"],
  ["Delaware", "DE", "America/New_York"],
  ["District of Columbia", "DC", "America/New_York"],
  ["Florida", "FL", "America/New_York"],
  ["Georgia", "GA", "America/New_York"],
  ["Hawaii", "HI", "Pacific/Honolulu"],
  ["Idaho", "ID", "America/Boise"],
  ["Illinois", "IL", "America/Chicago"],
  ["Indiana", "IN", "America/Indiana/Indianapolis"],
  ["Iowa", "IA", "America/Chicago"],
  ["Kansas", "KS", "America/Chicago"],
  ["Kentucky", "KY", "America/New_York"],
  ["Louisiana", "LA", "America/Chicago"],
  ["Maine", "ME", "America/New_York"],
  ["Maryland", "MD", "America/New_York"],
  ["Massachusetts", "MA", "America/New_York"],
  ["Michigan", "MI", "America/Detroit"],
  ["Minnesota", "MN", "America/Chicago"],
  ["Mississippi", "MS", "America/Chicago"],
  ["Missouri", "MO", "America/Chicago"],
  ["Montana", "MT", "America/Denver"],
  ["Nebraska", "NE", "America/Chicago"],
  ["Nevada", "NV", "America/Los_Angeles"],
  ["New Hampshire", "NH", "America/New_York"],
  ["New Jersey", "NJ", "America/New_York"],
  ["New Mexico", "NM", "America/Denver"],
  ["New York", "NY", "America/New_York"],
  ["North Carolina", "NC", "America/New_York"],
  ["North Dakota", "ND", "America/Chicago"],
  ["Ohio", "OH", "America/New_York"],
  ["Oklahoma", "OK", "America/Chicago"],
  ["Oregon", "OR", "America/Los_Angeles"],
  ["Pennsylvania", "PA", "America/New_York"],
  ["Rhode Island", "RI", "America/New_York"],
  ["South Carolina", "SC", "America/New_York"],
  ["South Dakota", "SD", "America/Chicago"],
  ["Tennessee", "TN", "America/Chicago"],
  ["Texas", "TX", "America/Chicago"],
  ["Utah", "UT", "America/Denver"],
  ["Vermont", "VT", "America/New_York"],
  ["Virginia", "VA", "America/New_York"],
  ["Washington", "WA", "America/Los_Angeles"],
  ["West Virginia", "WV", "America/New_York"],
  ["Wisconsin", "WI", "America/Chicago"],
  ["Wyoming", "WY", "America/Denver"],
];

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function queryState(stateName: string): Promise<OverpassElement[]> {
  const query = `[out:json][timeout:45];
area["name"="${stateName}"]["admin_level"="4"]["boundary"="administrative"]->.st;
(
  node["amenity"="place_of_worship"]["religion"="muslim"](area.st);
  way["amenity"="place_of_worship"]["religion"="muslim"](area.st);
  relation["amenity"="place_of_worship"]["religion"="muslim"](area.st);
);
out center tags;`;

  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  ];

  for (let attempt = 1; attempt <= 3; attempt++) {
    const endpoint = endpoints[(attempt - 1) % endpoints.length];
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "AmericanRamadanBuildathon/1.0 (https://github.com/saebchicago/american-ramadan)",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(45000),
      });

      if (res.status === 429 || res.status === 504 || res.status === 503 || res.status === 502) {
        const waitMs = attempt * 3000;
        console.warn(`  ${stateName}: HTTP ${res.status} (${endpoint}), retrying in ${waitMs}ms...`);
        await sleep(waitMs);
        continue;
      }

      const text = await res.text();
      if (!res.ok || !text.trim().startsWith("{")) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = JSON.parse(text) as { elements?: OverpassElement[] };
      return data.elements || [];
    } catch (err) {
      if (attempt === 3) throw err;
      await sleep(attempt * 2500);
    }
  }
  return [];
}

async function main() {
  let totalImported = 0;
  let statesSucceeded = 0;
  const failedStates: string[] = [];

  for (const [stateName, stateCode, timezone] of US_STATES) {
    try {
      const elements = await queryState(stateName);
      const now = new Date();
      let imported = 0;

      for (const el of elements) {
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        const tags = el.tags || {};
        const name = (tags.name || tags["name:en"] || "").trim();
        if (!lat || !lon || !name) continue;

        const streetParts = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
        const city = tags["addr:city"]?.trim() || null;
        const region = stateCode;
        const postalCode = tags["addr:postcode"]?.trim().slice(0, 10) || null;
        const address = [streetParts, city, region, postalCode].filter(Boolean).join(", ") || null;
        const osmId = `${el.type}/${el.id}`;

        await db
          .insert(osmPlacesTable)
          .values({
            osmId,
            name,
            lat,
            lon,
            address,
            city,
            region,
            postalCode,
            country: "US",
            timezone,
            lastImportedAt: now,
          })
          .onConflictDoUpdate({
            target: osmPlacesTable.osmId,
            set: {
              name,
              lat,
              lon,
              address,
              city,
              region,
              postalCode,
              timezone,
              lastImportedAt: now,
            },
          });
        imported += 1;
      }

      totalImported += imported;
      statesSucceeded += 1;
      console.log(`[${statesSucceeded}/51] ${stateName} (${stateCode}): ${imported} places`);
    } catch (err) {
      failedStates.push(stateCode);
      console.warn(`FAILED ${stateName} (${stateCode}):`, err instanceof Error ? err.message : err);
    }

    await sleep(1200);
  }

  console.log(
    `National OSM import finished: ${totalImported} places across ${statesSucceeded}/51 states/DC. Failed: ${failedStates.join(", ") || "none"}.`,
  );
  await pool.end();
}

main().catch(async (err) => {
  console.error("National OSM import failed:", err);
  await pool.end();
  process.exit(1);
});
