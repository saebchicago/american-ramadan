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
  /** "opened": the organizer page was opened and read during source review. "supplied": from a third-party read, not yet confirmed. */
  evidence: "opened" | "supplied";
  applicableRamadanYear: number;
  opportunities: SupportOpportunity[];
};

export const GATHERING_SUPPORT: Record<string, GatheringSupport> = {
  "2027-icf-interfaith-iftar-frisco": {
    organization: "Islamic Center of Frisco",
    sourceUrl: "https://forms.friscomasjid.org/volunteer",
    evidenceDate: "2026-12-12",
    evidence: "opened",
    applicableRamadanYear: 2027,
    opportunities: [
      {
        type: "volunteer",
        label: "Join the Ramadan volunteer team",
        description: "The masjid lists iftar service, prayer logistics and crowd management. The form gives no year or specific dinner. Ask which dates need help.",
        cta: "See the volunteer form",
        url: "https://forms.friscomasjid.org/volunteer",
      },
    ],
  },
  "2027-temple-emanu-el-annual-interfaith-iftar-nyc": {
    organization: "Temple Emanu-El",
    sourceUrl: "https://emanuelnyc.org/adult-engagement/volunteering-tikkun-olam/",
    evidenceDate: "2026-12-12",
    evidence: "opened",
    applicableRamadanYear: 2027,
    opportunities: [
      {
        type: "volunteer",
        label: "Prepare Sunday lunches",
        description: "The temple prepares meals for neighbors in need on Sundays from 10 AM to noon. This is separate from the iftar. Look for Sunday Lunch Program on the volunteer page.",
        cta: "See Sunday lunch details",
        url: "https://emanuelnyc.org/adult-engagement/volunteering-tikkun-olam/",
      },
    ],
  },
  "2027-ca-irc-grand-iftar-winnipeg-centro-caboto": {
    organization: "Islamic Relief Canada",
    sourceUrl: "https://www.islamicreliefcanada.org/get-involved/volunteer",
    evidenceDate: "2026-12-12",
    evidence: "opened",
    applicableRamadanYear: 2027,
    opportunities: [
      {
        type: "volunteer",
        label: "Get volunteer updates",
        description: "Sign up for news about volunteer opportunities across Canada. This list does not reserve a shift at the Winnipeg dinner.",
        cta: "See volunteer updates",
        url: "https://www.islamicreliefcanada.org/get-involved/volunteer",
      },
    ],
  },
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
