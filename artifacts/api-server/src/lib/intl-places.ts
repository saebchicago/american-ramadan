import { countryFromText, type PostalCountry, type ParsedPostal } from "./postal";

// Curated city centroids for Canada, the United Kingdom, Australia, New Zealand, and Ireland. Coordinates are the Wikidata P625
// value for the city item (QID recorded per entry, retrieved 2026-12-10), rounded to 4 decimals.
// Used for city and district level results only. Never Nominatim or openstreetmap.org.
export interface CuratedPlace {
  lat: number;
  lon: number;
  city: string;
  region: string;
  country: PostalCountry;
  qid: string;
}

export const CURATED_INTL_CITIES: Record<string, CuratedPlace> = {
  toronto: { lat: 43.6703, lon: -79.3867, city: "Toronto", region: "ON", country: "CA", qid: "Q172" },
  mississauga: { lat: 43.6, lon: -79.65, city: "Mississauga", region: "ON", country: "CA", qid: "Q50816" },
  montreal: { lat: 45.5033, lon: -73.5868, city: "Montreal", region: "QC", country: "CA", qid: "Q340" },
  ottawa: { lat: 45.4247, lon: -75.695, city: "Ottawa", region: "ON", country: "CA", qid: "Q1930" },
  calgary: { lat: 51.0475, lon: -114.0625, city: "Calgary", region: "AB", country: "CA", qid: "Q36312" },
  edmonton: { lat: 53.5333, lon: -113.5, city: "Edmonton", region: "AB", country: "CA", qid: "Q2096" },
  vancouver: { lat: 49.2608, lon: -123.1139, city: "Vancouver", region: "BC", country: "CA", qid: "Q24639" },
  winnipeg: { lat: 49.8956, lon: -97.1386, city: "Winnipeg", region: "MB", country: "CA", qid: "Q2135" },
  london: { lat: 51.5072, lon: -0.1275, city: "London", region: "England", country: "GB", qid: "Q84" },
  birmingham: { lat: 52.48, lon: -1.9025, city: "Birmingham", region: "England", country: "GB", qid: "Q2256" },
  manchester: { lat: 53.4794, lon: -2.2453, city: "Manchester", region: "England", country: "GB", qid: "Q18125" },
  bradford: { lat: 53.7944, lon: -1.7519, city: "Bradford", region: "England", country: "GB", qid: "Q22905" },
  leeds: { lat: 53.7975, lon: -1.5436, city: "Leeds", region: "England", country: "GB", qid: "Q39121" },
  leicester: { lat: 52.6361, lon: -1.1331, city: "Leicester", region: "England", country: "GB", qid: "Q83065" },
  glasgow: { lat: 55.8611, lon: -4.25, city: "Glasgow", region: "Scotland", country: "GB", qid: "Q4093" },
  cardiff: { lat: 51.4817, lon: -3.1792, city: "Cardiff", region: "Wales", country: "GB", qid: "Q10690" },
  luton: { lat: 51.8783, lon: -0.4147, city: "Luton", region: "England", country: "GB", qid: "Q203889" },
  blackburn: { lat: 53.7449, lon: -2.4769, city: "Blackburn", region: "England", country: "GB", qid: "Q188313" },
  sydney: { lat: -33.8678, lon: 151.21, city: "Sydney", region: "NSW", country: "AU", qid: "Q3130" },
  melbourne: { lat: -37.8142, lon: 144.9631, city: "Melbourne", region: "VIC", country: "AU", qid: "Q3141" },
  brisbane: { lat: -27.4678, lon: 153.0278, city: "Brisbane", region: "QLD", country: "AU", qid: "Q34932" },
  perth: { lat: -31.9558, lon: 115.8597, city: "Perth", region: "WA", country: "AU", qid: "Q3183" },
  adelaide: { lat: -34.9275, lon: 138.6, city: "Adelaide", region: "SA", country: "AU", qid: "Q5112" },
  canberra: { lat: -35.2931, lon: 149.1269, city: "Canberra", region: "ACT", country: "AU", qid: "Q3114" },
  auckland: { lat: -36.8492, lon: 174.7653, city: "Auckland", region: "Auckland", country: "NZ", qid: "Q37100" },
  wellington: { lat: -41.2889, lon: 174.7772, city: "Wellington", region: "Wellington", country: "NZ", qid: "Q23661" },
  christchurch: { lat: -43.5311, lon: 172.6361, city: "Christchurch", region: "Canterbury", country: "NZ", qid: "Q79990" },
  hamilton: { lat: -37.7833, lon: 175.2833, city: "Hamilton", region: "Waikato", country: "NZ", qid: "Q200028" },
  dublin: { lat: 53.3497, lon: -6.2603, city: "Dublin", region: "Leinster", country: "IE", qid: "Q1761" },
  cork: { lat: 51.9, lon: -8.4731, city: "Cork", region: "Munster", country: "IE", qid: "Q36647" },
  galway: { lat: 53.2719, lon: -9.0488, city: "Galway", region: "Connacht", country: "IE", qid: "Q129610" },
  limerick: { lat: 52.6653, lon: -8.6238, city: "Limerick", region: "Munster", country: "IE", qid: "Q133315" },
};

const ALIASES: Record<string, string> = { montréal: "montreal", "city of london": "london" };

// Canadian forward sortation area prefixes, longest match first, mapped to a curated city.
const CA_FSA_PREFIXES: Array<[string, string]> = [
  ["L4T", "mississauga"], ["L4V", "mississauga"], ["L4W", "mississauga"], ["L4X", "mississauga"],
  ["L4Y", "mississauga"], ["L4Z", "mississauga"], ["L5", "mississauga"],
  ["M", "toronto"], ["H", "montreal"], ["K1", "ottawa"], ["K2", "ottawa"],
  ["T2", "calgary"], ["T3", "calgary"], ["T5", "edmonton"], ["T6", "edmonton"],
  ["V5", "vancouver"], ["V6", "vancouver"], ["R2", "winnipeg"], ["R3", "winnipeg"],
];

// Australian postcode ranges mapped to a curated city. Only ranges documented for the capital
// cities are listed: Sydney 2000 to 2234, Melbourne 3000 to 3207, and the ACT blocks for Canberra.
// Everything else returns no result rather than a guess.
const AU_POSTCODE_RANGES: Array<[number, number, string]> = [
  [2000, 2234, "sydney"], [3000, 3207, "melbourne"], [2600, 2618, "canberra"], [2900, 2920, "canberra"],
];

// Irish Eircode routing keys mapped to a curated city: Dublin D01 to D18, D20, D22, D24 and D6W
// (D19, D21 and D23 are not in use), Cork T12 and T23,
// Galway H91, Limerick V94.
const IE_ROUTING_KEYS: Record<string, string> = {
  D6W: "dublin", T12: "cork", T23: "cork", H91: "galway", V94: "limerick",
  ...Object.fromEntries(
    Array.from({ length: 24 }, (_, i) => i + 1)
      .filter((n) => n !== 19 && n !== 21 && n !== 23)
      .map((n) => [`D${String(n).padStart(2, "0")}`, "dublin"]),
  ),
};

// UK postcode areas (leading letters) mapped to a curated city.
const GB_AREAS: Record<string, string> = {
  E: "london", EC: "london", N: "london", NW: "london", SE: "london", SW: "london", W: "london", WC: "london",
  B: "birmingham", M: "manchester", BD: "bradford", LS: "leeds", LE: "leicester",
  G: "glasgow", CF: "cardiff", LU: "luton", BB: "blackburn",
};

const REGION_SUFFIX: Record<string, string> = {
  on: "ON", ontario: "ON", qc: "QC", quebec: "QC", ab: "AB", alberta: "AB", bc: "BC", "british columbia": "BC",
  mb: "MB", manitoba: "MB", england: "England", scotland: "Scotland", wales: "Wales",
  nsw: "NSW", "new south wales": "NSW", vic: "VIC", victoria: "VIC", qld: "QLD", queensland: "QLD",
  "western australia": "WA", "south australia": "SA", act: "ACT", "australian capital territory": "ACT",
  leinster: "Leinster", munster: "Munster", connacht: "Connacht",
};

// AU, NZ, and IE names collide with US places (Dublin, Perth, Hamilton, Wellington), so these
// entries only match with a country hint or an explicit country in the text. US lookups are unchanged.
const NEEDS_COUNTRY: ReadonlySet<PostalCountry> = new Set<PostalCountry>(["AU", "NZ", "IE"]);

export function normalizeCityKey(query: string): string {
  const base = query.toLowerCase().replace(/\s+/g, " ").trim();
  const comma = base.indexOf(",");
  const name = (comma < 0 ? base : base.slice(0, comma)).trim();
  return ALIASES[name] ?? name;
}

// "Toronto", "Toronto, ON", "Leeds, UK". A region or country suffix must agree with the entry.
export function lookupCuratedIntlCity(query: string, hint?: PostalCountry | null): CuratedPlace | null {
  const entry = CURATED_INTL_CITIES[normalizeCityKey(query)];
  if (!entry) return null;
  if (hint && hint !== entry.country) return null;
  let named = Boolean(hint);
  const comma = query.indexOf(",");
  if (comma >= 0) {
    const rest = query.slice(comma + 1).toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
    for (const part of rest) {
      const c = countryFromText(part);
      if (c && c !== entry.country) return null;
      if (REGION_SUFFIX[part] && REGION_SUFFIX[part] !== entry.region) return null;
      if (!c && !REGION_SUFFIX[part]) return null;
      if (c) named = true;
    }
  }
  if (NEEDS_COUNTRY.has(entry.country) && !named) return null;
  return entry;
}

// City or district level only: maps a parsed non-US code to its curated city. Codes outside the
// documented ranges return null rather than a guess.
export function lookupCuratedPostal(parsed: ParsedPostal): CuratedPlace | null {
  if (parsed.country === "CA") {
    const hit = CA_FSA_PREFIXES.find(([prefix]) => parsed.district.startsWith(prefix));
    return hit ? CURATED_INTL_CITIES[hit[1]]! : null;
  }
  if (parsed.country === "GB") {
    const area = parsed.district.match(/^[A-Z]{1,2}/)![0];
    const key = GB_AREAS[area];
    return key ? CURATED_INTL_CITIES[key]! : null;
  }
  if (parsed.country === "AU") {
    const n = Number(parsed.district);
    const hit = AU_POSTCODE_RANGES.find(([lo, hi]) => n >= lo && n <= hi);
    return hit ? CURATED_INTL_CITIES[hit[2]]! : null;
  }
  if (parsed.country === "IE") {
    const key = IE_ROUTING_KEYS[parsed.district];
    return key ? CURATED_INTL_CITIES[key]! : null;
  }
  // NZ: no documented postcode-to-city table is used, so NZ postcodes are not guessed.
  return null;
}
