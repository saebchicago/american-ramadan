// Official ways to help for specific gatherings, keyed by card slug.
// Every link is an organization-owned HTTPS page on the same site as the cited source.
// Host-entered text never becomes a link here. Ramadan Map takes no sign-ups or payments.

export type SupportOpportunity = {
  type: "volunteer" | "sponsor_iftar";
  label: string;
  description: string;
  cta: string;
  url: string;
  /** Opening date as the organizer lists it. Shown as reported, never as "open now". */
  opensOn?: string;
};

export type GatheringSupport = {
  organization: string;
  sourceUrl: string;
  sourceCheckedAt: string;
  /** "opened": read in a build session. "supplied": from a reviewer's read of the page, not reopened here. */
  evidence: "opened" | "supplied";
  applicableRamadanYear: number;
  opportunities: SupportOpportunity[];
};

export const GATHERING_SUPPORT: Record<string, GatheringSupport> = {
  "2027-salam-sacramento-weekend-community-iftar": {
    organization: "SALAM Islamic Center",
    sourceUrl: "https://salamcenter.org/ramadan-2027/",
    sourceCheckedAt: "2026-12-12",
    evidence: "supplied",
    applicableRamadanYear: 2027,
    opportunities: [
      {
        type: "volunteer",
        label: "Volunteer",
        description: "Help pack boxed meals and serve them at guests' seats. Other nightly roles include parking, welcoming visitors and Taraweeh support.",
        cta: "See volunteer information",
        url: "https://salamcenter.org/ramadan-2027/#volunteer",
        opensOn: "December 28",
      },
      {
        type: "sponsor_iftar",
        label: "Sponsor an iftar",
        description: "Several families can share one iftar sponsorship.",
        cta: "See sponsorship information",
        url: "https://salamcenter.org/ramadan-2027/#sponsor",
        opensOn: "December 14",
      },
    ],
  },
};

function officialUrl(url: string, sourceUrl: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.password && u.hostname === new URL(sourceUrl).hostname;
  } catch {
    return false;
  }
}

type SupportCard = { slug: string; trustStatus?: string | null; isDemo?: boolean | null; startsAt?: string | null };

/**
 * Support actions for a card, or null. Sample cards, past programs and cancelled
 * gatherings never get them, and neither does a gathering whose date has passed.
 * A link that is not HTTPS on the organizer's own site is dropped.
 */
export function supportFor(
  card: SupportCard,
  now: Date = new Date(),
  manifest: Record<string, GatheringSupport> = GATHERING_SUPPORT,
): GatheringSupport | null {
  if (card.isDemo) return null;
  if (card.trustStatus !== "public_source" && card.trustStatus !== "host_confirmed") return null;
  const entry = Object.prototype.hasOwnProperty.call(manifest, card.slug) ? manifest[card.slug] : undefined;
  if (!entry) return null;
  if (now.getUTCFullYear() > entry.applicableRamadanYear) return null;
  const opportunities = entry.opportunities.filter((o) => officialUrl(o.url, entry.sourceUrl));
  return opportunities.length ? { ...entry, opportunities } : null;
}
