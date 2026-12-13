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
  /** Date of the read named in `evidence`. */
  evidenceDate: string;
  /** "opened": the organizer page was read and confirmed by the repository owner. "supplied": from a third-party read, not yet confirmed. */
  evidence: "opened" | "supplied";
  applicableRamadanYear: number;
  opportunities: SupportOpportunity[];
};

export const GATHERING_SUPPORT: Record<string, GatheringSupport> = {
  "2027-salam-sacramento-weekend-community-iftar": {
    organization: "SALAM Islamic Center",
    sourceUrl: "https://salamcenter.org/ramadan-2027/",
    evidenceDate: "2026-12-13",
    evidence: "opened",
    applicableRamadanYear: 2027,
    opportunities: [
      {
        type: "volunteer",
        label: "Volunteer",
        description: "Help pack boxed meals and serve them at guests' seats. Other nightly roles include parking, welcoming visitors and support at Taraweeh, the Ramadan night prayer.",
        cta: "See volunteer details",
        url: "https://salamcenter.org/ramadan-2027/#volunteer",
        opensOn: "December 28",
      },
      {
        type: "sponsor_iftar",
        label: "Sponsor an iftar",
        description: "The organizer says families can share one sponsorship.",
        cta: "See sponsorship details",
        url: "https://salamcenter.org/ramadan-2027/#sponsor",
        opensOn: "December 14",
      },
    ],
  },
};

function officialUrl(url: string, sourceUrl: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.password && u.origin === new URL(sourceUrl).origin;
  } catch {
    return false;
  }
}

type SupportCard = { slug: string; trustStatus?: string | null; isDemo?: boolean | null };

/**
 * Support actions for a card, or null. Only current cards get them: the API labels a
 * gathering that has ended, a past program, a cancelled card or a sample with another
 * trust status, and none of those qualify.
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
