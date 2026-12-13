// Country hint for the Find search. Pure helpers, so they can be tested without a browser.
export const FIND_COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "GB", name: "United Kingdom" },
  { code: "AU", name: "Australia" },
  { code: "NZ", name: "New Zealand" },
  { code: "IE", name: "Ireland" },
] as const;

export type FindCountry = (typeof FIND_COUNTRIES)[number]["code"];
export const FIND_COUNTRY_KEY = "ramadan.find.country";
export const DEFAULT_FIND_COUNTRY: FindCountry = "US";

export function parseFindCountry(value: string | null | undefined): FindCountry {
  const code = (value ?? "").trim().toUpperCase();
  return FIND_COUNTRIES.some((c) => c.code === code) ? (code as FindCountry) : DEFAULT_FIND_COUNTRY;
}

export function countryForCity(city: string, fallback: FindCountry): FindCountry {
  switch (city.trim().toLowerCase()) {
    case "london":
    case "london, england":
      return "GB";
    case "seattle, wa":
    case "chicago, il":
      return "US";
    default:
      return fallback;
  }
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function readFindCountry(storage?: StorageLike | null): FindCountry {
  try {
    return parseFindCountry((storage ?? globalThis.localStorage)?.getItem(FIND_COUNTRY_KEY));
  } catch {
    return DEFAULT_FIND_COUNTRY;
  }
}

export function readFindSearch(search: string, storage?: StorageLike | null): { city: string; country: FindCountry } {
  const params = new URLSearchParams(search);
  const city = (params.get("city") ?? "").trim().slice(0, 80);
  const countryParam = params.get("country");
  if (countryParam !== null) return { city, country: parseFindCountry(countryParam) };
  if (city.toLocaleLowerCase() === "london") return { city, country: "GB" };
  return { city, country: readFindCountry(storage) };
}

/** ?help=1 opens Find with the Ways to help filter on, so the filtered list can be shared. */
export function readFindHelp(search: string): boolean {
  return new URLSearchParams(search).get("help") === "1";
}

export function saveFindCountry(country: FindCountry, storage?: StorageLike | null): void {
  try {
    (storage ?? globalThis.localStorage)?.setItem(FIND_COUNTRY_KEY, country);
  } catch {
    // Private mode or blocked storage: the choice just is not remembered.
  }
}

export type FindQuery =
  | { kind: "none" }
  | { kind: "zip"; zip: string }
  | { kind: "city"; city: string }
  | { kind: "geocode"; url: string; fallback: { zip: string } | { city: string } };

// US keeps the original behavior: a five digit ZIP, otherwise a city. Any other country is
// resolved through /api/geocode with the country hint, so a bare 4 digit AU or NZ postcode works.
export function classifyFindQuery(raw: string, country: FindCountry): FindQuery {
  const v = raw.trim();
  if (!v) return { kind: "none" };
  const isZip = /^\d{5}$/.test(v);
  if (country === "US") return isZip ? { kind: "zip", zip: v } : { kind: "city", city: v };
  const qs = new URLSearchParams({ address: v, country });
  return { kind: "geocode", url: `/api/geocode?${qs.toString()}`, fallback: isZip ? { zip: v } : { city: v } };
}
