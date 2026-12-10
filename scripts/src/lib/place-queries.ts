import type { CountryConfig, GridAnchor } from "./countries";

export const WIKIDATA_SPARQL_ENDPOINT = "https://query-next.wikidata.org/sparql";

const SPARQL_PREFIXES = `PREFIX geof: <http://www.opengis.net/def/function/geosparql/>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>`;

/** Mosques (Q32815) and structures of worship (Q1370598), 25 km around one anchor, in one country. */
export function buildHistoryQuery(country: CountryConfig, center: Pick<GridAnchor, "lat" | "lon">): string {
  return `
${SPARQL_PREFIXES}
SELECT DISTINCT ?item ?itemLabel ?coord ?inception ?article WHERE {
  VALUES ?type { wd:Q32815 wd:Q1370598 }
  ?item wdt:P31 ?type ;
        wdt:P17 wd:${country.qid} ;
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
}

/** Community places (museums, libraries, parks, and so on), 25 km around one anchor, in one country. */
export function buildCommunityQuery(
  country: CountryConfig,
  center: Pick<GridAnchor, "lat" | "lon">,
  typeQids: string[],
): string {
  const typeValues = typeQids.map((q) => `wd:${q}`).join(" ");
  return `
${SPARQL_PREFIXES}
SELECT DISTINCT ?item ?itemLabel ?type ?coord ?inception ?designationLabel ?nrhpRef ?website WHERE {
  VALUES ?type { ${typeValues} }
  ?item wdt:P31 ?type ;
        wdt:P17 wd:${country.qid} ;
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
}

/** Geofabrik country extract URL (OSM data only comes from Geofabrik, never Overpass). */
export function geofabrikCountryUrl(country: CountryConfig): string {
  return `https://download.geofabrik.de/${country.geofabrikPath}-latest.osm.pbf`;
}
