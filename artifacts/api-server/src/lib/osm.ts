import { db, osmPlacesTable } from "@workspace/db";
import { logger } from "./logger";

export const OSM_ATTRIBUTION =
  "© OpenStreetMap contributors, available under the Open Database License (https://www.openstreetmap.org/copyright)";

export const OSM_TRUST_LABEL =
  "Listed from OpenStreetMap, not confirmed by this community";

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export async function importOsmState(stateName = "Michigan", stateCode = "MI"): Promise<{
  imported: number;
  state: string;
}> {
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
    throw new Error(`Overpass API returned status ${res.status}`);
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

  logger.info({ stateName, imported }, "Completed Overpass OSM import");
  return { imported, state: stateName };
}
