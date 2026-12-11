// Pure postal code parsing for the countries the app supports: US, Canada, United Kingdom, Australia, New Zealand, Ireland.
// No network. Non-US codes are only ever resolved to city or district level.

export type PostalCountry = "US" | "CA" | "GB" | "AU" | "NZ" | "IE";

export interface ParsedPostal {
  country: PostalCountry;
  // Canonical text: "48120", "M5V 2T6", "SW1A 1AA", "2000", "D02 X285".
  normalized: string;
  // "full" = complete code, "partial" = Canadian FSA (A1A), UK outward code (SW1A), or Irish routing key (D02).
  precision: "full" | "partial";
  // Part used for district lookup: US ZIP, Canadian FSA, UK outward code, AU or NZ postcode, Irish routing key.
  district: string;
}

export const COUNTRY_CODES: readonly PostalCountry[] = ["US", "CA", "GB", "AU", "NZ", "IE"];

// Display names, and the free-text names and codes accepted after a comma ("Perth, Australia").
export const COUNTRY_NAMES: Record<Exclude<PostalCountry, "US">, string> = {
  CA: "Canada", GB: "United Kingdom", AU: "Australia", NZ: "New Zealand", IE: "Ireland",
};
const COUNTRY_TEXT: Record<string, PostalCountry> = {
  canada: "CA", ca: "CA", "united kingdom": "GB", uk: "GB", gb: "GB", australia: "AU", au: "AU",
  "new zealand": "NZ", nz: "NZ", ireland: "IE", ie: "IE", "republic of ireland": "IE",
};
export function countryFromText(value: string): PostalCountry | null {
  return COUNTRY_TEXT[value.trim().toLowerCase()] ?? null;
}

export function normalizeCountryCode(value: string | null | undefined): PostalCountry | null {
  const v = (value ?? "").trim().toUpperCase();
  if (v === "UK") return "GB";
  return (COUNTRY_CODES as readonly string[]).includes(v) ? (v as PostalCountry) : null;
}

// Canadian letters: D, F, I, O, Q, U are never used; W and Z are not used as the first letter.
const CA_FSA = "[ABCEGHJ-NPRSTVXY]\\d[ABCEGHJ-NPRSTV-Z]";
const CA_FULL = new RegExp(`^(${CA_FSA})[ -]?(\\d[ABCEGHJ-NPRSTV-Z]\\d)$`, "i");
const CA_PARTIAL = new RegExp(`^(${CA_FSA})$`, "i");
// UK outward code: 1-2 letters, a digit, then a digit or letter (A9, A99, A9A, AA9, AA99, AA9A).
const GB_FULL = /^([A-Z]{1,2}\d[A-Z\d]?)[ -]?(\d[A-Z]{2})$/i;
const GB_PARTIAL = /^([A-Z]{1,2}\d[A-Z\d]?)$/i;
// Irish Eircode: routing key (A65 or D6W) plus a 4 character unique identifier. The routing key
// alone is accepted. Unique identifier letters exclude A, G, H, J, L, M, O, Q, S, U, W, Z; the
// routing key is a letter, two digits (or the special D6W), so this stays strict.
const IE_ROUTING = "(?:D6W|[ACDEFHKNPRTVWXY]\\d{2})";
const IE_UNIQUE = "[0-9ACDEFHKNPRTVWXY]{4}";
const IE_FULL = new RegExp(`^(${IE_ROUTING})[ -]?(${IE_UNIQUE})$`, "i");
const IE_PARTIAL = new RegExp(`^(${IE_ROUTING})$`, "i");
// Australia and New Zealand both use bare 4 digit postcodes.
const FOUR_DIGITS = /^\d{4}$/;
// UK postcode areas that are a single letter.
const UK_ONE_LETTER_AREAS = "BEGLMNSW";
const US_ZIP = /^(\d{5})(?:-\d{4})?$/;

export function parsePostal(input: string, hint?: PostalCountry | null): ParsedPostal | null {
  const raw = input.trim().replace(/\s+/g, " ");
  if (!raw) return null;
  const us = (): ParsedPostal | null => {
    const m = raw.match(US_ZIP);
    return m ? { country: "US", normalized: m[1]!, precision: "full", district: m[1]! } : null;
  };
  const ca = (): ParsedPostal | null => {
    const f = raw.match(CA_FULL);
    if (f) {
      const fsa = f[1]!.toUpperCase();
      return { country: "CA", normalized: `${fsa} ${f[2]!.toUpperCase()}`, precision: "full", district: fsa };
    }
    const p = raw.match(CA_PARTIAL);
    return p ? { country: "CA", normalized: p[1]!.toUpperCase(), precision: "partial", district: p[1]!.toUpperCase() } : null;
  };
  const gb = (): ParsedPostal | null => {
    const f = raw.match(GB_FULL);
    if (f) {
      const out = f[1]!.toUpperCase();
      return { country: "GB", normalized: `${out} ${f[2]!.toUpperCase()}`, precision: "full", district: out };
    }
    const p = raw.match(GB_PARTIAL);
    return p ? { country: "GB", normalized: p[1]!.toUpperCase(), precision: "partial", district: p[1]!.toUpperCase() } : null;
  };
  const fourDigit = (country: "AU" | "NZ"): ParsedPostal | null =>
    FOUR_DIGITS.test(raw) ? { country, normalized: raw, precision: "full", district: raw } : null;
  const ie = (): ParsedPostal | null => {
    const f = raw.match(IE_FULL);
    if (f) {
      const key = f[1]!.toUpperCase();
      return { country: "IE", normalized: `${key} ${f[2]!.toUpperCase()}`, precision: "full", district: key };
    }
    const p = raw.match(IE_PARTIAL);
    return p ? { country: "IE", normalized: p[1]!.toUpperCase(), precision: "partial", district: p[1]!.toUpperCase() } : null;
  };
  if (hint === "US") return us();
  if (hint === "AU" || hint === "NZ") return fourDigit(hint);
  if (hint === "IE") return ie();
  if (hint === "CA") return ca();
  if (hint === "GB") return gb();
  // No hint: a bare 4 digit code is ambiguous between AU and NZ (and is not a US ZIP), so it needs
  // a country hint and returns null. A full Eircode (D02 X285) matches no other country. A bare A9A
  // is Canadian (Canada wins). A bare letter plus two characters (D02, D6W) is a UK outward code only when the
  // letter is a one letter UK area; otherwise it is read as an Irish routing key.
  const full = raw.match(IE_FULL);
  if (full) return ie();
  const uk = gb();
  if (uk && uk.precision === "partial" && /^[A-Z]\d[A-Z\d]$/.test(uk.district) && !UK_ONE_LETTER_AREAS.includes(uk.district[0]!)) {
    return us() ?? ca() ?? ie() ?? uk;
  }
  return us() ?? ca() ?? uk ?? ie();
}

// Pull a trailing postal code out of a free-text address, for example "1 High St, Leeds LS1 4AB".
export function extractPostal(address: string, hint?: PostalCountry | null): ParsedPostal | null {
  const words = address.trim().replace(/\s+/g, " ").split(" ");
  return parsePostal(words.slice(-2).join(" "), hint) ?? parsePostal(words.slice(-1).join(" "), hint);
}

// Frontend-facing validation patterns, kept here so tests cover them.
export const POSTAL_INPUT_PATTERNS: Record<PostalCountry, string> = {
  US: "\\d{5}(-\\d{4})?",
  CA: `${CA_FSA} ?\\d[ABCEGHJ-NPRSTV-Z]\\d`,
  GB: "[A-Za-z]{1,2}\\d[A-Za-z\\d]? ?\\d[A-Za-z]{2}",
  AU: "\\d{4}",
  NZ: "\\d{4}",
  IE: "(?:[Dd]6[Ww]|[A-Za-z]\\d{2}) ?[A-Za-z\\d]{0,4}",
};
