/**
 * Country list for the Wikidata and OpenStreetMap importers.
 *
 * To add a country, add one entry to COUNTRY_LIST: ISO 3166-1 alpha-2 code, Wikidata
 * QID (used as wdt:P17), IANA timezones, the Geofabrik extract path, and a grid of
 * anchor cities. Anchor coordinates (P625) and QIDs come from Wikidata only.
 * Each Wikidata query covers a 25 km radius around one anchor.
 */

export interface GridAnchor {
  label: string;
  /** Wikidata QID of the anchor city (absent on the legacy US grids). */
  qid?: string;
  lat: number;
  lon: number;
  /** IANA timezone at this anchor. */
  tz?: string;
  /** Region stored on history rows. Defaults to the country code. */
  region?: string;
}

export interface CountryConfig {
  /** ISO 3166-1 alpha-2. */
  code: string;
  name: string;
  /** Wikidata QID of the country, used as wdt:P17. */
  qid: string;
  /** IANA timezones in use. The first is the default. */
  timezones: string[];
  /** Geofabrik extract path without the -latest.osm.pbf suffix. */
  geofabrikPath: string;
  /** Anchor cities for Wikidata queries. */
  grid: GridAnchor[];
}

export const DEFAULT_COUNTRY = "US";

// The US grids predate this file and are kept exactly as they were.
const US_COMMUNITY_GRID: GridAnchor[] = [
  { label: "Detroit MI (48201)", lat: 42.34, lon: -83.06, tz: "America/Detroit" },
  { label: "Chicago IL (60601)", lat: 41.89, lon: -87.62, tz: "America/Chicago" },
  { label: "Houston TX (77002)", lat: 29.76, lon: -95.36, tz: "America/Chicago" },
  { label: "San Jose CA (95113)", lat: 37.33, lon: -121.89, tz: "America/Los_Angeles" },
  { label: "Cody WY (82414 rural)", lat: 44.53, lon: -109.06, tz: "America/Denver" },
  { label: "Cheyenne WY (82001)", lat: 41.14, lon: -104.82, tz: "America/Denver" },
  { label: "Washington DC", lat: 38.9, lon: -77.04, tz: "America/New_York" },
  { label: "New York NY", lat: 40.71, lon: -74.01, tz: "America/New_York" },
  { label: "Los Angeles CA", lat: 34.05, lon: -118.24, tz: "America/Los_Angeles" },
  { label: "Boston MA", lat: 42.36, lon: -71.06, tz: "America/New_York" },
  { label: "Philadelphia PA", lat: 39.95, lon: -75.17, tz: "America/New_York" },
  { label: "Atlanta GA", lat: 33.75, lon: -84.39, tz: "America/New_York" },
  { label: "Seattle WA", lat: 47.61, lon: -122.33, tz: "America/Los_Angeles" },
  { label: "Denver CO", lat: 39.74, lon: -104.99, tz: "America/Denver" },
  { label: "Minneapolis MN", lat: 44.98, lon: -93.27, tz: "America/Chicago" },
  { label: "Phoenix AZ", lat: 33.45, lon: -112.07, tz: "America/Phoenix" },
  { label: "New Orleans LA", lat: 29.95, lon: -90.07, tz: "America/Chicago" },
  { label: "Miami FL", lat: 25.76, lon: -80.19, tz: "America/New_York" },
];

const US_HISTORY_GRID: GridAnchor[] = [
  { label: "Detroit MI", region: "MI", lat: 42.33, lon: -83.05, tz: "America/Detroit" },
  { label: "Chicago IL", region: "IL", lat: 41.88, lon: -87.63, tz: "America/Chicago" },
  { label: "Houston TX", region: "TX", lat: 29.76, lon: -95.36, tz: "America/Chicago" },
  { label: "San Jose CA", region: "CA", lat: 37.34, lon: -121.89, tz: "America/Los_Angeles" },
];

const COUNTRY_LIST: CountryConfig[] = [
  {
    code: "US",
    name: "United States",
    qid: "Q30",
    timezones: [
      "America/New_York",
      "America/Chicago",
      "America/Denver",
      "America/Phoenix",
      "America/Los_Angeles",
      "America/Anchorage",
      "Pacific/Honolulu",
    ],
    geofabrikPath: "north-america/us",
    grid: US_COMMUNITY_GRID,
  },
  {
    code: "CA",
    name: "Canada",
    qid: "Q16",
    timezones: [
      "America/Toronto",
      "America/Vancouver",
      "America/Edmonton",
      "America/Winnipeg",
      "America/Regina",
      "America/Halifax",
      "America/St_Johns",
    ],
    geofabrikPath: "north-america/canada",
    grid: [
      { label: "Toronto", qid: "Q172", lat: 43.6703, lon: -79.3867, tz: "America/Toronto" },
      { label: "Montreal", qid: "Q340", lat: 45.5033, lon: -73.5868, tz: "America/Toronto" },
      { label: "Vancouver", qid: "Q24639", lat: 49.2608, lon: -123.1139, tz: "America/Vancouver" },
      { label: "Calgary", qid: "Q36312", lat: 51.0475, lon: -114.0625, tz: "America/Edmonton" },
      { label: "Edmonton", qid: "Q2096", lat: 53.5333, lon: -113.5, tz: "America/Edmonton" },
      { label: "Ottawa", qid: "Q1930", lat: 45.4247, lon: -75.695, tz: "America/Toronto" },
      { label: "Winnipeg", qid: "Q2135", lat: 49.8956, lon: -97.1386, tz: "America/Winnipeg" },
      { label: "Halifax", qid: "Q2141", lat: 44.6478, lon: -63.5714, tz: "America/Halifax" },
      { label: "Quebec City", qid: "Q2145", lat: 46.8161, lon: -71.2242, tz: "America/Toronto" },
      { label: "Mississauga", qid: "Q50816", lat: 43.6, lon: -79.65, tz: "America/Toronto" },
    ],
  },
  {
    code: "GB",
    name: "United Kingdom",
    qid: "Q145",
    timezones: ["Europe/London"],
    geofabrikPath: "europe/great-britain",
    grid: [
      { label: "London", qid: "Q84", lat: 51.5072, lon: -0.1275, tz: "Europe/London" },
      { label: "Birmingham", qid: "Q2256", lat: 52.48, lon: -1.9025, tz: "Europe/London" },
      { label: "Manchester", qid: "Q18125", lat: 53.4794, lon: -2.2453, tz: "Europe/London" },
      { label: "Glasgow", qid: "Q4093", lat: 55.8611, lon: -4.25, tz: "Europe/London" },
      { label: "Leeds", qid: "Q39121", lat: 53.7975, lon: -1.5436, tz: "Europe/London" },
      { label: "Liverpool", qid: "Q24826", lat: 53.4072, lon: -2.9917, tz: "Europe/London" },
      { label: "Bradford", qid: "Q22905", lat: 53.7944, lon: -1.7519, tz: "Europe/London" },
      { label: "Cardiff", qid: "Q10690", lat: 51.4817, lon: -3.1792, tz: "Europe/London" },
      { label: "Edinburgh", qid: "Q23436", lat: 55.9533, lon: -3.1892, tz: "Europe/London" },
      { label: "Belfast", qid: "Q10686", lat: 54.5967, lon: -5.93, tz: "Europe/London" },
    ],
  },
  {
    code: "AU",
    name: "Australia",
    qid: "Q408",
    timezones: [
      "Australia/Sydney",
      "Australia/Melbourne",
      "Australia/Brisbane",
      "Australia/Adelaide",
      "Australia/Perth",
      "Australia/Darwin",
      "Australia/Hobart",
    ],
    geofabrikPath: "australia-oceania/australia",
    grid: [
      { label: "Sydney", qid: "Q3130", lat: -33.8678, lon: 151.21, tz: "Australia/Sydney" },
      { label: "Melbourne", qid: "Q3141", lat: -37.8142, lon: 144.9631, tz: "Australia/Melbourne" },
      { label: "Brisbane", qid: "Q34932", lat: -27.4678, lon: 153.0278, tz: "Australia/Brisbane" },
      { label: "Perth", qid: "Q3183", lat: -31.9558, lon: 115.8597, tz: "Australia/Perth" },
      { label: "Adelaide", qid: "Q5112", lat: -34.9275, lon: 138.6, tz: "Australia/Adelaide" },
      { label: "Canberra", qid: "Q3114", lat: -35.2931, lon: 149.1269, tz: "Australia/Sydney" },
      { label: "Hobart", qid: "Q40191", lat: -42.8833, lon: 147.3167, tz: "Australia/Hobart" },
      { label: "Darwin", qid: "Q11568", lat: -12.4381, lon: 130.8411, tz: "Australia/Darwin" },
    ],
  },
  {
    code: "DE",
    name: "Germany",
    qid: "Q183",
    timezones: ["Europe/Berlin"],
    geofabrikPath: "europe/germany",
    grid: [
      { label: "Berlin", qid: "Q64", lat: 52.5167, lon: 13.3833, tz: "Europe/Berlin" },
      { label: "Hamburg", qid: "Q1055", lat: 53.55, lon: 10.0, tz: "Europe/Berlin" },
      { label: "Munich", qid: "Q1726", lat: 48.1375, lon: 11.575, tz: "Europe/Berlin" },
      { label: "Cologne", qid: "Q365", lat: 50.9422, lon: 6.9578, tz: "Europe/Berlin" },
      { label: "Frankfurt", qid: "Q1794", lat: 50.1106, lon: 8.6822, tz: "Europe/Berlin" },
      { label: "Stuttgart", qid: "Q1022", lat: 48.7775, lon: 9.18, tz: "Europe/Berlin" },
      { label: "Düsseldorf", qid: "Q1718", lat: 51.2256, lon: 6.7767, tz: "Europe/Berlin" },
      { label: "Leipzig", qid: "Q2079", lat: 51.3406, lon: 12.3747, tz: "Europe/Berlin" },
      { label: "Dortmund", qid: "Q1295", lat: 51.5139, lon: 7.4653, tz: "Europe/Berlin" },
    ],
  },
  {
    code: "FR",
    name: "France",
    qid: "Q142",
    timezones: ["Europe/Paris"],
    geofabrikPath: "europe/france",
    grid: [
      { label: "Paris", qid: "Q90", lat: 48.8567, lon: 2.3522, tz: "Europe/Paris" },
      { label: "Marseille", qid: "Q23482", lat: 43.2967, lon: 5.3764, tz: "Europe/Paris" },
      { label: "Lyon", qid: "Q456", lat: 45.7675, lon: 4.835, tz: "Europe/Paris" },
      { label: "Toulouse", qid: "Q7880", lat: 43.6044, lon: 1.4433, tz: "Europe/Paris" },
      { label: "Nice", qid: "Q33959", lat: 43.7019, lon: 7.2683, tz: "Europe/Paris" },
      { label: "Nantes", qid: "Q12191", lat: 47.2172, lon: -1.5539, tz: "Europe/Paris" },
      { label: "Strasbourg", qid: "Q6602", lat: 48.5733, lon: 7.7522, tz: "Europe/Paris" },
      { label: "Bordeaux", qid: "Q1479", lat: 44.8378, lon: -0.5794, tz: "Europe/Paris" },
      { label: "Lille", qid: "Q648", lat: 50.6319, lon: 3.0575, tz: "Europe/Paris" },
    ],
  },
  {
    code: "NL",
    name: "Netherlands",
    qid: "Q55",
    timezones: ["Europe/Amsterdam"],
    geofabrikPath: "europe/netherlands",
    grid: [
      { label: "Amsterdam", qid: "Q727", lat: 52.3667, lon: 4.8833, tz: "Europe/Amsterdam" },
      { label: "Rotterdam", qid: "Q34370", lat: 51.92, lon: 4.48, tz: "Europe/Amsterdam" },
      { label: "The Hague", qid: "Q36600", lat: 52.08, lon: 4.31, tz: "Europe/Amsterdam" },
      { label: "Utrecht", qid: "Q803", lat: 52.0908, lon: 5.1217, tz: "Europe/Amsterdam" },
      { label: "Eindhoven", qid: "Q9832", lat: 51.4344, lon: 5.4842, tz: "Europe/Amsterdam" },
      { label: "Groningen", qid: "Q749", lat: 53.2189, lon: 6.5675, tz: "Europe/Amsterdam" },
    ],
  },
  {
    code: "IT",
    name: "Italy",
    qid: "Q38",
    timezones: ["Europe/Rome"],
    geofabrikPath: "europe/italy",
    grid: [
      { label: "Rome", qid: "Q220", lat: 41.8931, lon: 12.4828, tz: "Europe/Rome" },
      { label: "Milan", qid: "Q490", lat: 45.4669, lon: 9.19, tz: "Europe/Rome" },
      { label: "Naples", qid: "Q2634", lat: 40.8358, lon: 14.2486, tz: "Europe/Rome" },
      { label: "Turin", qid: "Q495", lat: 45.0792, lon: 7.6761, tz: "Europe/Rome" },
      { label: "Palermo", qid: "Q2656", lat: 38.1157, lon: 13.3613, tz: "Europe/Rome" },
      { label: "Genoa", qid: "Q1449", lat: 44.4072, lon: 8.9339, tz: "Europe/Rome" },
      { label: "Bologna", qid: "Q1891", lat: 44.4939, lon: 11.3428, tz: "Europe/Rome" },
      { label: "Florence", qid: "Q2044", lat: 43.7714, lon: 11.2542, tz: "Europe/Rome" },
    ],
  },
  {
    code: "FI",
    name: "Finland",
    qid: "Q33",
    timezones: ["Europe/Helsinki"],
    geofabrikPath: "europe/finland",
    grid: [
      { label: "Helsinki", qid: "Q1757", lat: 60.1708, lon: 24.9375, tz: "Europe/Helsinki" },
      { label: "Espoo", qid: "Q47034", lat: 60.2056, lon: 24.6556, tz: "Europe/Helsinki" },
      { label: "Tampere", qid: "Q40840", lat: 61.4981, lon: 23.76, tz: "Europe/Helsinki" },
      { label: "Vantaa", qid: "Q127623", lat: 60.2944, lon: 25.0403, tz: "Europe/Helsinki" },
      { label: "Oulu", qid: "Q47048", lat: 65.0142, lon: 25.4719, tz: "Europe/Helsinki" },
      { label: "Turku", qid: "Q38511", lat: 60.4517, lon: 22.2669, tz: "Europe/Helsinki" },
    ],
  },
  {
    code: "NZ",
    name: "New Zealand",
    qid: "Q664",
    timezones: ["Pacific/Auckland"],
    geofabrikPath: "australia-oceania/new-zealand",
    grid: [
      { label: "Auckland", qid: "Q37100", lat: -36.8492, lon: 174.7653, tz: "Pacific/Auckland" },
      { label: "Wellington", qid: "Q23661", lat: -41.2889, lon: 174.7772, tz: "Pacific/Auckland" },
      { label: "Christchurch", qid: "Q79990", lat: -43.5311, lon: 172.6361, tz: "Pacific/Auckland" },
      { label: "Hamilton", qid: "Q200028", lat: -37.7833, lon: 175.2833, tz: "Pacific/Auckland" },
      { label: "Dunedin", qid: "Q133073", lat: -45.8742, lon: 170.5036, tz: "Pacific/Auckland" },
    ],
  },
];

export const COUNTRIES: Record<string, CountryConfig> = Object.fromEntries(COUNTRY_LIST.map((c) => [c.code, c]));

export function listCountryCodes(): string[] {
  return COUNTRY_LIST.map((c) => c.code);
}

export function getCountry(code: string): CountryConfig {
  const found = COUNTRIES[code.trim().toUpperCase()];
  if (!found) {
    throw new Error(`Unknown country "${code}". Supported: ${listCountryCodes().join(", ")}.`);
  }
  return found;
}

/** Reads --country=XX from argv. Defaults to US so existing commands are unchanged. */
export function parseCountryArg(argv: string[]): CountryConfig {
  const raw = argv.find((a) => a.startsWith("--country="))?.slice("--country=".length);
  if (raw === undefined) return getCountry(DEFAULT_COUNTRY);
  return getCountry(raw);
}

export function hasFlag(argv: string[], flag: string): boolean {
  return argv.includes(flag);
}

/** Anchors for the history import. The US keeps its original four-city sample. */
export function getHistoryCenters(country: CountryConfig): GridAnchor[] {
  return country.code === "US" ? US_HISTORY_GRID : country.grid;
}

/** Anchors for the community import. */
export function getCommunityCenters(country: CountryConfig): GridAnchor[] {
  return country.grid;
}

function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLon = (bLon - aLon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Timezone of the nearest anchor city, falling back to the country default. */
export function nearestAnchorTimezone(country: CountryConfig, lat: number, lon: number): string {
  let best: GridAnchor | null = null;
  let bestKm = Infinity;
  for (const a of country.grid) {
    if (!a.tz) continue;
    const km = haversineKm(lat, lon, a.lat, a.lon);
    if (km < bestKm) {
      bestKm = km;
      best = a;
    }
  }
  return best?.tz ?? country.timezones[0];
}
