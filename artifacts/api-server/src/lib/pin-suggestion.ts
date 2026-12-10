import { SubmitPinSuggestionBody } from "@workspace/api-zod";

export type PinSuggestionValues = {
  place: string;
  city: string | null;
  region: string | null;
  country: string | null;
  year: number | null;
  summary: string;
  sourceUrl: string;
  quote: string;
  contactEmail: string | null;
};

export type PinSuggestionResult =
  | { ok: true; values: PinSuggestionValues }
  | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEventbriteHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === "eventbrite.com" || h.endsWith(".eventbrite.com");
}

function clean(input: unknown): unknown {
  if (!input || typeof input !== "object") return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (typeof v === "string") {
      const trimmed = v.trim();
      if (trimmed) out[k] = trimmed;
    } else if (v !== null && v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export function parsePinSuggestion(body: unknown): PinSuggestionResult {
  const parsed = SubmitPinSuggestionBody.safeParse(clean(body));
  if (!parsed.success) {
    const fields = Array.from(new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "form"))));
    return { ok: false, error: `Please check these fields: ${fields.join(", ")}.` };
  }
  const d = parsed.data;

  let url: URL;
  try {
    url = new URL(d.sourceUrl);
  } catch {
    return { ok: false, error: "Source link must be a full web address starting with http:// or https://." };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Source link must start with http:// or https://." };
  }
  if (isEventbriteHost(url.hostname)) {
    return { ok: false, error: "Eventbrite links can't be used as a source. Please link a news article, archive, or official page." };
  }
  if (d.contactEmail && !EMAIL_RE.test(d.contactEmail)) {
    return { ok: false, error: "Contact email doesn't look right." };
  }

  return {
    ok: true,
    values: {
      place: d.place,
      city: d.city ?? null,
      region: d.region ?? null,
      country: d.country ?? null,
      year: d.year ?? null,
      summary: d.summary,
      sourceUrl: url.toString(),
      quote: d.quote,
      contactEmail: d.contactEmail ?? null,
    },
  };
}
