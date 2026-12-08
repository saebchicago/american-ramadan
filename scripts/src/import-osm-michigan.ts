import { db, osmPlacesTable, pool } from "@workspace/db";

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

async function main() {
  const stateName = process.argv[2] || "Michigan";
  const stateCode = process.argv[3] || "MI";
  console.log(`Querying Overpass API for Muslim places of worship in ${stateName} (${stateCode})...`);

  const query = `[out:json][timeout:60];
area["name"="${stateName}"]["admin_level"="4"]["boundary"="administrative"]->.searchArea;
(
  node["amenity"="place_of_worship"]["religion"="muslim"](area.searchArea);
  way["amenity"="place_of_worship"]["religion"="muslim"](area.searchArea);
  relation["amenity"="place_of_worship"]["religion"="muslim"](area.searchArea);
);
out center tags;`;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "AmericanRamadanBuildathon/1.0 (https://github.com/saebchicago/american-ramadan)",
    },
    body: `data=${encodeURIComponent(query)}`,
    signal: AbortSignal.timeout(65000),
  });

  if (!res.ok) {
    throw new Error(`Overpass API returned ${res.status}`);
  }

  const data = (await res.json()) as { elements?: OverpassElement[] };
  const elements = data.elements || [];
  let imported = 0;

  for (const el of elements) {
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    const tags = el.tags || {};
    const name = tags.name || tags["name:en"];
    if (!lat || !lon || !name) continue;

    const streetParts = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
    const city = tags["addr:city"] || null;
    const region = tags["addr:state"] || stateCode;
    const postalCode = tags["addr:postcode"] || null;
    const address =
      [streetParts, city, region, postalCode].filter(Boolean).join(", ") || null;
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
        timezone: stateCode === "MI" ? "America/Detroit" : null,
        lastImportedAt: new Date(),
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
          lastImportedAt: new Date(),
        },
      });
    imported += 1;
  }

  console.log(`Imported ${imported} OpenStreetMap places for ${stateName}.`);
  await pool.end();
}

main().catch(async (err) => {
  console.error("OSM import failed:", err);
  await pool.end();
  process.exit(1);
});
