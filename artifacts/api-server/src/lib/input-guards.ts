// Server-side checks on card input that the generated schema does not make.

export function isValidTimeZone(timeZone: unknown): boolean {
  if (typeof timeZone !== "string" || !timeZone || timeZone.length > 64 || /[\r\n]/.test(timeZone)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function isHttpUrl(value: unknown): boolean {
  if (typeof value !== "string" || value.length > 500) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

const MAX_TEXT = 1000;
const MAX_SHORT = 200;
const SHORT_FIELDS = new Set(["title", "hostOrganization", "venueName", "publicAddress", "city", "region", "postalCode", "welcomeContactRole", "foodVendorName", "foodCertifier", "publicContactChannel", "secondaryLanguage"]);
const MAX_LIST = 30;

/** Name of the first field that is too long, or null. Keeps one request from storing megabytes of text. */
export function oversizeField(data: Record<string, unknown>): string | null {
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === "string" && value.length > (SHORT_FIELDS.has(key) ? MAX_SHORT : MAX_TEXT)) return key;
    if (Array.isArray(value)) {
      if (value.length > MAX_LIST) return key;
      if (value.some((item) => typeof item === "string" && item.length > 80)) return key;
    }
  }
  return null;
}

/** Card input problems shared by create and edit. Returns a guest-readable error, or null. */
export function cardInputError(data: Record<string, unknown>): string | null {
  if (data.timezone !== undefined && !isValidTimeZone(data.timezone)) return "Choose a valid time zone.";
  if (typeof data.registrationUrl === "string" && data.registrationUrl.trim() && !isHttpUrl(data.registrationUrl)) {
    return "Enter the registration link as a web address starting with https://";
  }
  if (oversizeField(data)) return "One of the answers is too long. Shorten it and try again.";
  return null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/**
 * Base URL for links the server prints (QR codes, calendar files, sign-in links).
 * Uses the configured public address when set, so a forged Host header cannot redirect them.
 */
export function publicBaseUrl(req: { protocol: string; get(name: string): string | undefined }): string {
  const configured = (process.env.PUBLIC_APP_URL ?? "").trim().replace(/\/$/, "");
  if (/^https?:\/\//.test(configured)) return configured;
  return `${req.protocol}://${req.get("host")}`;
}
