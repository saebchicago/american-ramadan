// Pure postal code parsing for the countries the app supports: US, Canada, United Kingdom.
// No network. Canada and UK codes are only ever resolved to city or district level.

export type PostalCountry = "US" | "CA" | "GB";

export interface ParsedPostal {
  country: PostalCountry;
  // Canonical text: "48120", "M5V 2T6", "SW1A 1AA".
  normalized: string;
  // "full" = complete code, "partial" = Canadian FSA (A1A) or UK outward code (SW1A).
  precision: "full" | "partial";
  // Part used for district lookup: US ZIP, Canadian FSA, UK outward code.
  district: string;
}

export const COUNTRY_CODES: readonly PostalCountry[] = ["US", "CA", "GB"];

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
  if (hint === "US") return us();
  if (hint === "CA") return ca();
  if (hint === "GB") return gb();
  // No hint: formats are distinct except a bare A9A, which Canada uses everywhere; Canada wins.
  return us() ?? ca() ?? gb();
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
};
