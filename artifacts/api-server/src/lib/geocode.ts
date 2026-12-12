import { logger } from "./logger";
import { COUNTRY_NAMES, countryFromText, extractPostal, normalizeCountryCode, parsePostal, type PostalCountry } from "./postal";
import { lookupCuratedIntlCity, lookupCuratedPostal, type CuratedPlace } from "./intl-places";
import { resolvePlaceViaWikidata } from "./wikidata-geo";

export interface GeocodeResult {
  lat: number;
  lon: number;
  label: string;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  source: string;
}

// Curated US Census ZCTA Gazetteer centroids for Michigan and major US hubs
// (instant offline ZIP lookup; any other US ZIP or address uses the US Census Geocoder API).
// Never uses public Nominatim or openstreetmap.org tiles.
const ZCTA_CENTROIDS: Record<string, { lat: number; lon: number; city: string; region: string }> = {
  // Michigan (primary test state)
  "48120": { lat: 42.3137, lon: -83.1844, city: "Dearborn", region: "MI" },
  "48124": { lat: 42.3005, lon: -83.2571, city: "Dearborn", region: "MI" },
  "48126": { lat: 42.3338, lon: -83.1763, city: "Dearborn", region: "MI" },
  "48127": { lat: 42.3347, lon: -83.2775, city: "Dearborn Heights", region: "MI" },
  "48128": { lat: 42.3071, lon: -83.2682, city: "Dearborn", region: "MI" },
  "48201": { lat: 42.3469, lon: -83.0596, city: "Detroit", region: "MI" },
  "48202": { lat: 42.3712, lon: -83.0762, city: "Detroit", region: "MI" },
  "48212": { lat: 42.3982, lon: -83.0558, city: "Hamtramck", region: "MI" },
  "48226": { lat: 42.3314, lon: -83.0485, city: "Detroit", region: "MI" },
  "48104": { lat: 42.2757, lon: -83.7393, city: "Ann Arbor", region: "MI" },
  "48105": { lat: 42.3087, lon: -83.6939, city: "Ann Arbor", region: "MI" },
  "48108": { lat: 42.2233, lon: -83.7042, city: "Ann Arbor", region: "MI" },
  "48109": { lat: 42.2797, lon: -83.7364, city: "Ann Arbor", region: "MI" },
  "48187": { lat: 42.3087, lon: -83.4822, city: "Canton", region: "MI" },
  "48188": { lat: 42.2889, lon: -83.4813, city: "Canton", region: "MI" },
  "48083": { lat: 42.5582, lon: -83.1206, city: "Troy", region: "MI" },
  "48084": { lat: 42.5586, lon: -83.1782, city: "Troy", region: "MI" },
  "48098": { lat: 42.6061, lon: -83.1684, city: "Troy", region: "MI" },
  "48302": { lat: 42.5795, lon: -83.2712, city: "Bloomfield Hills", region: "MI" },
  "48335": { lat: 42.4673, lon: -83.3763, city: "Farmington Hills", region: "MI" },
  "48375": { lat: 42.4789, lon: -83.4755, city: "Novi", region: "MI" },
  "48823": { lat: 42.7478, lon: -84.4783, city: "East Lansing", region: "MI" },
  "48912": { lat: 42.7392, lon: -84.5197, city: "Lansing", region: "MI" },
  "49503": { lat: 42.9634, lon: -85.6562, city: "Grand Rapids", region: "MI" },
  "49006": { lat: 42.2917, lon: -85.6228, city: "Kalamazoo", region: "MI" },
  "48502": { lat: 43.0125, lon: -83.6875, city: "Flint", region: "MI" },
  // Major US cities
  "60601": { lat: 41.8853, lon: -87.6215, city: "Chicago", region: "IL" },
  "60602": { lat: 41.8832, lon: -87.6324, city: "Chicago", region: "IL" },
  "60611": { lat: 41.8949, lon: -87.6209, city: "Chicago", region: "IL" },
  "60615": { lat: 41.8018, lon: -87.6025, city: "Chicago", region: "IL" },
  "60455": { lat: 41.7376, lon: -87.8042, city: "Bridgeview", region: "IL" },
  "10001": { lat: 40.7506, lon: -73.9972, city: "New York", region: "NY" },
  "11201": { lat: 40.6933, lon: -73.9897, city: "Brooklyn", region: "NY" },
  "07501": { lat: 40.9146, lon: -74.1674, city: "Paterson", region: "NJ" },
  "20001": { lat: 38.9122, lon: -77.0177, city: "Washington", region: "DC" },
  "22041": { lat: 38.8473, lon: -77.1297, city: "Falls Church", region: "VA" },
  "75080": { lat: 32.9675, lon: -96.7378, city: "Richardson", region: "TX" },
  "77002": { lat: 29.7568, lon: -95.3657, city: "Houston", region: "TX" },
  "90001": { lat: 33.9731, lon: -118.2479, city: "Los Angeles", region: "CA" },
  "94102": { lat: 37.7796, lon: -122.4193, city: "San Francisco", region: "CA" },
  "95113": { lat: 37.3382, lon: -121.8863, city: "San Jose", region: "CA" },
  "98101": { lat: 47.6109, lon: -122.3346, city: "Seattle", region: "WA" },
  "02138": { lat: 42.3770, lon: -71.1256, city: "Cambridge", region: "MA" },
  "30303": { lat: 33.7545, lon: -84.3897, city: "Atlanta", region: "GA" },
  "55401": { lat: 44.9852, lon: -93.2686, city: "Minneapolis", region: "MN" },
  "43210": { lat: 40.0029, lon: -83.0197, city: "Columbus", region: "OH" },
};

const CITY_CENTROIDS: Record<string, { lat: number; lon: number; city: string; region: string }> = {
  dearborn: { lat: 42.3223, lon: -83.1763, city: "Dearborn", region: "MI" },
  detroit: { lat: 42.3314, lon: -83.0458, city: "Detroit", region: "MI" },
  "ann arbor": { lat: 42.2808, lon: -83.7430, city: "Ann Arbor", region: "MI" },
  hamtramck: { lat: 42.3928, lon: -83.0496, city: "Hamtramck", region: "MI" },
  canton: { lat: 42.3086, lon: -83.4822, city: "Canton", region: "MI" },
  troy: { lat: 42.6064, lon: -83.1498, city: "Troy", region: "MI" },
  lansing: { lat: 42.7325, lon: -84.5555, city: "Lansing", region: "MI" },
  "east lansing": { lat: 42.7370, lon: -84.4839, city: "East Lansing", region: "MI" },
  "grand rapids": { lat: 42.9634, lon: -85.6681, city: "Grand Rapids", region: "MI" },
  kalamazoo: { lat: 42.2917, lon: -85.5872, city: "Kalamazoo", region: "MI" },
  flint: { lat: 43.0125, lon: -83.6875, city: "Flint", region: "MI" },
  chicago: { lat: 41.8781, lon: -87.6298, city: "Chicago", region: "IL" },
  "new york": { lat: 40.7128, lon: -74.0060, city: "New York", region: "NY" },
  houston: { lat: 29.7604, lon: -95.3698, city: "Houston", region: "TX" },
  "san jose": { lat: 37.3382, lon: -121.8863, city: "San Jose", region: "CA" },
  dallas: { lat: 32.7767, lon: -96.7970, city: "Dallas", region: "TX" },
  "los angeles": { lat: 34.0522, lon: -118.2437, city: "Los Angeles", region: "CA" },
  "san francisco": { lat: 37.7749, lon: -122.4194, city: "San Francisco", region: "CA" },
  seattle: { lat: 47.6062, lon: -122.3321, city: "Seattle", region: "WA" },
  minneapolis: { lat: 44.9778, lon: -93.2650, city: "Minneapolis", region: "MN" },
  washington: { lat: 38.9072, lon: -77.0369, city: "Washington", region: "DC" },
};

const addressCache = new Map<string, GeocodeResult | null>();

export function lookupZipCentroid(zip: string): GeocodeResult | null {
  const clean = zip.trim().slice(0, 5);
  const entry = ZCTA_CENTROIDS[clean];
  if (!entry) return null;
  return {
    lat: entry.lat,
    lon: entry.lon,
    label: `${entry.city}, ${entry.region} ${clean}`,
    city: entry.city,
    region: entry.region,
    postalCode: clean,
    source: "US Census ZCTA Gazetteer",
  };
}

export function lookupCityCentroid(cityQuery: string): GeocodeResult | null {
  const normalized = cityQuery
    .toLowerCase()
    .replace(/,\s*[a-z]{2}$/i, "")
    .trim();
  const entry = CITY_CENTROIDS[normalized];
  if (!entry) return null;
  return {
    lat: entry.lat,
    lon: entry.lon,
    label: `${entry.city}, ${entry.region}`,
    city: entry.city,
    region: entry.region,
    postalCode: null,
    source: "US Census Gazetteer",
  };
}

function curatedResult(p: CuratedPlace, postalCode: string | null): GeocodeResult {
  return {
    lat: p.lat,
    lon: p.lon,
    label: postalCode ? `${postalCode}, ${p.city}, ${p.region}` : `${p.city}, ${p.region}`,
    city: p.city,
    region: p.region,
    postalCode,
    source: "Curated",
  };
}

const COUNTRY_NAME = COUNTRY_NAMES;
const intlCache = new Map<string, GeocodeResult | null>();

// Canada, UK, Australia, New Zealand, Ireland: city or district level only. Order: postal code (curated area
// table), curated city table, then Wikidata (human settlements, with a country hint).
export async function geocodeIntl(query: string, hint: PostalCountry | null): Promise<GeocodeResult | null> {
  const text = query.trim();
  if (!text) return null;
  const key = `${hint ?? "-"}|${text.toLowerCase()}`;
  if (intlCache.has(key)) return intlCache.get(key) ?? null;

  const found = await (async (): Promise<GeocodeResult | null> => {
    const postal = parsePostal(text, hint && hint !== "US" ? hint : null) ?? extractPostal(text, hint && hint !== "US" ? hint : null);
    if (postal && postal.country !== "US") {
      const area = lookupCuratedPostal(postal);
      if (area) return curatedResult(area, postal.precision === "full" ? postal.normalized : postal.district);
    }
    const city = lookupCuratedIntlCity(text, hint && hint !== "US" ? hint : null);
    if (city) return curatedResult(city, null);

    // Wikidata fallback for cities and towns. Needs a country: the hint, or a trailing country name.
    let country: Exclude<PostalCountry, "US"> | null = hint && hint !== "US" ? hint : null;
    const parts = text.split(",").map((s) => s.trim()).filter(Boolean);
    const last = parts.length > 1 ? normalizeCountryCode(parts[parts.length - 1]) ?? countryFromText(parts[parts.length - 1]!) : null;
    if (last && last !== "US") country = last;
    if (!country || /\d/.test(parts[0] ?? "")) return null;
    const point = await resolvePlaceViaWikidata(`${parts[0]}, ${COUNTRY_NAME[country]}`);
    if (!point) return null;
    const name = parts[0]!;
    return { lat: point.lat, lon: point.lon, label: `${name}, ${COUNTRY_NAME[country]}`, city: name, region: null, postalCode: null, source: "Wikidata" };
  })().catch((err) => {
    logger.warn({ err }, "International geocode failed quietly");
    return null;
  });
  if (found) intlCache.set(key, found);
  return found;
}

export async function geocodeAddressWithCensus(address: string, countryHint?: string | null): Promise<GeocodeResult | null> {
  const key = address.trim().toLowerCase();
  if (!key) return null;

  // Non-US: explicit country, or a postal code with a distinct shape (never matches a US ZIP).
  // A bare 4 digit code is AU or NZ and needs the country hint.
  const hint = normalizeCountryCode(countryHint);
  if (hint && hint !== "US") return geocodeIntl(address, hint);
  if (!hint) {
    const postal = parsePostal(address);
    if (postal && postal.country !== "US") return geocodeIntl(address, postal.country);
    const m = address.match(/,\s*(canada|united kingdom|uk|australia|new zealand|ireland)\s*$/i);
    const named = m ? countryFromText(m[1]!) : null;
    if (named) return geocodeIntl(address, named);
    const curated = lookupCuratedIntlCity(address);
    if (curated) return curatedResult(curated, null);
  }

  if (addressCache.has(key)) {
    return addressCache.get(key) ?? null;
  }
  // Keep the cache bounded: drop everything rather than grow without limit.
  if (addressCache.size > 5000) addressCache.clear();

  // Check if it's a 5-digit ZIP first
  if (/^\d{5}$/.test(key)) {
    const zipMatch = lookupZipCentroid(key);
    if (zipMatch) {
      addressCache.set(key, zipMatch);
      return zipMatch;
    }
  }

  // Check city lookup
  const cityMatch = lookupCityCentroid(key);
  if (cityMatch) {
    addressCache.set(key, cityMatch);
    return cityMatch;
  }

  // Call US Census Geocoder (no API key required)
  try {
    const url = `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address=${encodeURIComponent(
      address,
    )}&benchmark=Public_AR_Current&format=json`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      addressCache.set(key, null);
      return null;
    }
    const json = (await res.json()) as {
      result?: {
        addressMatches?: Array<{
          matchedAddress?: string;
          coordinates?: { x: number; y: number };
          addressComponents?: {
            city?: string;
            state?: string;
            zip?: string;
          };
        }>;
      };
    };
    const match = json.result?.addressMatches?.[0];
    if (!match?.coordinates) {
      addressCache.set(key, null);
      return null;
    }
    const result: GeocodeResult = {
      lat: match.coordinates.y,
      lon: match.coordinates.x,
      label: match.matchedAddress || address,
      city: match.addressComponents?.city || null,
      region: match.addressComponents?.state || null,
      postalCode: match.addressComponents?.zip || null,
      source: "US Census Geocoder",
    };
    addressCache.set(key, result);
    return result;
  } catch (err) {
    logger.warn({ err, address }, "US Census Geocoder lookup failed");
    return null;
  }
}
