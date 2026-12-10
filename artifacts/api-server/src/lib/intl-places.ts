import type { PostalCountry, ParsedPostal } from "./postal";

// Curated city centroids for Canada and the United Kingdom. Coordinates are the Wikidata P625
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

// UK postcode areas (leading letters) mapped to a curated city.
const GB_AREAS: Record<string, string> = {
  E: "london", EC: "london", N: "london", NW: "london", SE: "london", SW: "london", W: "london", WC: "london",
  B: "birmingham", M: "manchester", BD: "bradford", LS: "leeds", LE: "leicester",
  G: "glasgow", CF: "cardiff", LU: "luton", BB: "blackburn",
};

const COUNTRY_SUFFIX: Record<string, PostalCountry> = { canada: "CA", ca: "CA", "united kingdom": "GB", uk: "GB", gb: "GB" };
const REGION_SUFFIX: Record<string, string> = {
  on: "ON", ontario: "ON", qc: "QC", quebec: "QC", ab: "AB", alberta: "AB", bc: "BC", "british columbia": "BC",
  mb: "MB", manitoba: "MB", england: "England", scotland: "Scotland", wales: "Wales",
};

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
  const comma = query.indexOf(",");
  if (comma >= 0) {
    const rest = query.slice(comma + 1).toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
    for (const part of rest) {
      if (COUNTRY_SUFFIX[part] && COUNTRY_SUFFIX[part] !== entry.country) return null;
      if (REGION_SUFFIX[part] && REGION_SUFFIX[part] !== entry.region) return null;
      if (!COUNTRY_SUFFIX[part] && !REGION_SUFFIX[part]) return null;
    }
  }
  return entry;
}

// City or district level only: maps a parsed Canadian or UK code to its curated city.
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
  return null;
}
