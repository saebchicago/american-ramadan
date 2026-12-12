// Daily spotlight: one sourced item from the map, the same for every visitor on a given day.
// Pure logic only (no React, no DOM, no network) so it runs under node:test.
// Nothing here adds facts. It picks from records already on the map.

/** How many spotlights a day. 1 = one pick per day. 3 = a new pick every 8 hours. */
export const SLOTS_PER_DAY: 1 | 3 = 1;
/** The day rolls over at midnight in this time zone, for every visitor. */
export const SPOTLIGHT_TIME_ZONE = "America/Detroit";
/** Projected first day of Ramadan 2027 (calculated; local moon sighting may differ by a day). */
export const RAMADAN_START = "2027-02-08";

export type SpotlightKind = "custom" | "moment" | "root" | "program" | "card";

export type SpotlightItem = {
  id: string;
  kind: SpotlightKind;
  title: string;
  line: string;
  place: string;
  /** Null for Roots of the fast entries, which are texts and have no place on the map. */
  lat: number | null;
  lon: number | null;
  sourceUrl: string;
  /** In-app path for cards and Roots of the fast entries. Absent for Field Guide pins. */
  internalPath?: string;
  /** Lowercased text the calendar rules match against. */
  text: string;
};

type CustomIn = { id: string; name: string; line: string; place: string; lat: number; lon: number; readUrl?: string; beforeRamadan?: boolean };
type MomentIn = { id: string; title: string; caption: string; place: string; lat: number; lon: number; sourceUrl?: string };
type RootIn = { id: string; tradition: string; line: string; primaryRef: string; sourceUrl?: string };
export type CardIn = {
  slug: string;
  title: string;
  hostOrganization: string;
  venueName: string;
  city?: string | null;
  startsAt: string;
  lat?: number | null;
  lon?: number | null;
  status: string;
  isDemo: boolean;
  trustStatus: string;
  publicSourceUrl?: string | null;
};

/**
 * Host-confirmed current gatherings are weighted higher: on about one day in four the pick is
 * one of them, when any exist. Ramadan 2026 programs get about one day in ten. Whether a day is
 * a "gathering day" or a "program day" depends only on the date, so adding or cancelling a card
 * never changes the pick on the other days, which come from the records in the repository.
 */
export const GATHERING_DAY_SHARE = 0.25;
export const PROGRAM_DAY_SHARE = 0.1;

/**
 * A daily feature is shown to everyone without being asked for, so it skips records about
 * conflict, violence, detention and disputes. Those stay on the map and in the Field Guide.
 */
export const SPOTLIGHT_SKIP =
  /\b(war|battle|conquest|siege|army|troops|military|soldier|prison|prisoner|inmate|jail|detain\w*|guantanamo|kill\w*|struck|assassin\w*|martyr\w*|attack\w*|shooting|bomb\w*|vandal\w*|protest\w*|lawsuit|sued|settlement|arrest\w*|died|death|funeral|ban|banned)\b/;

const isHttps = (u: unknown): u is string => typeof u === "string" && /^https:\/\//.test(u);

/**
 * Build the pool. Every item has a source. Left out: OpenStreetMap listings, sample and demo
 * cards, cancelled or past cards, cards without a place, and anything without a source link.
 */
export function buildSpotlightPool(input: { customs: CustomIn[]; moments: MomentIn[]; roots?: RootIn[]; cards?: CardIn[]; now?: Date }): SpotlightItem[] {
  const now = (input.now ?? new Date()).getTime();
  const out: SpotlightItem[] = [];
  for (const c of input.customs) {
    if (!isHttps(c.readUrl)) continue;
    const text = `${c.name} ${c.line}${c.beforeRamadan ? " before ramadan" : ""}`.toLowerCase();
    out.push({ id: c.id, kind: "custom", title: c.name, line: c.line, place: c.place, lat: c.lat, lon: c.lon, sourceUrl: c.readUrl, text });
  }
  for (const m of input.moments) {
    if (!isHttps(m.sourceUrl)) continue;
    out.push({ id: m.id, kind: "moment", title: m.title, line: m.caption, place: m.place, lat: m.lat, lon: m.lon, sourceUrl: m.sourceUrl, text: `${m.title} ${m.caption}`.toLowerCase() });
  }
  for (const r of input.roots ?? []) {
    if (!isHttps(r.sourceUrl)) continue;
    out.push({ id: `root-${r.id}`, kind: "root", title: r.primaryRef, line: r.line, place: r.tradition, lat: null, lon: null, sourceUrl: r.sourceUrl, internalPath: "/roots", text: `roots of the fast ${r.line}`.toLowerCase() });
  }
  for (const c of input.cards ?? []) {
    if (c.isDemo || c.status !== "published") continue;
    if (c.lat == null || c.lon == null) continue;
    const place = [c.venueName, c.city].filter(Boolean).join(", ");
    const text = `${c.title} ${c.hostOrganization}`.toLowerCase();
    const base = { id: `card-${c.slug}`, title: c.title, line: c.hostOrganization, place, lat: c.lat, lon: c.lon, internalPath: `/c/${c.slug}`, text };
    if (c.trustStatus === "host_confirmed") {
      // A host-confirmed card is its own source. Only current ones qualify.
      if (new Date(c.startsAt).getTime() < now) continue;
      out.push({ ...base, kind: "card", sourceUrl: "" });
    } else if (c.trustStatus === "previous_ramadan" && isHttps(c.publicSourceUrl)) {
      out.push({ ...base, kind: "program", sourceUrl: c.publicSourceUrl });
    }
    // Every other trust status (OpenStreetMap listing, sample, draft, needs reconfirmation,
    // cancelled or expired, unconfirmed public announcement) is left out.
  }
  // One entry per id, in case a card arrives in two lists.
  return Array.from(new Map(out.map((i) => [i.id, i])).values()).filter((i) => !SPOTLIGHT_SKIP.test(i.text)).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Calendar date (YYYY-MM-DD) in the spotlight time zone. */
export function dateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: SPOTLIGHT_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Slot index for the time of day: always 0 with one slot, 0 to 2 with three 8-hour slots. */
export function slotFor(date: Date, slots: number = SLOTS_PER_DAY): number {
  if (slots <= 1) return 0;
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: SPOTLIGHT_TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(date));
  return Math.min(slots - 1, Math.floor((hour % 24) / (24 / slots)));
}

/** Day of Ramadan for a date key: 1 on the projected first day, 0 or less before it. */
export function ramadanDay(key: string, start: string = RAMADAN_START): number {
  const ms = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return Math.round((ms(key) - ms(start)) / 86_400_000) + 1;
}

/** Eid items wait for the final days: they are held back on days 1 to 27 of Ramadan. */
const EID = /\beid\b|chaa?nd raat|zakat al-fitr|takbir/;

/**
 * Calendar rules. The first rule whose `when` matches the day of Ramadan applies. On a day
 * with a rule, the pick comes from items matching `favor` with probability `share`, and from
 * everything else otherwise, so the spotlight follows the season and still varies.
 * Day numbers follow the projected start and may be a day off from a local moon sighting.
 *
 * | Day of Ramadan | Favors                                       | Share |
 * | 0 and earlier  | Roots of the fast, moon sighting, preparation | 0.5   |
 * | 14 and 15      | Mid-Ramadan nights                            | 0.8   |
 * | 21 to 27       | Night prayers and Laylat al-Qadr              | 0.7   |
 * | 28 to 33       | Eid                                           | 0.85  |
 */
export const SPOTLIGHT_RULES: { name: string; when: (day: number) => boolean; favor: RegExp; share: number }[] = [
  { name: "Before Ramadan: Roots of the fast, moon sighting and preparation", when: (d) => d <= 0, favor: /roots of the fast|before ramadan|moon[- ]?sighting|crescent|sha'?ban|eve of ramadan|welcom\w* ramadan|ramadan (begins|starts)|start of ramadan/, share: 0.5 },
  { name: "Final days: Eid", when: (d) => d >= 28 && d <= 33, favor: EID, share: 0.85 },
  { name: "Last ten nights: night prayers and Laylat al-Qadr", when: (d) => d >= 21 && d <= 27, favor: /laylat al-qadr|night of power|27th night|last ten|i'?tikaf|taraweeh|tarawih|qiyam|khatm|tahajjud/, share: 0.7 },
  { name: "Days 14 and 15: mid-Ramadan nights", when: (d) => d === 14 || d === 15, favor: /mid-ramadan|middle of ramadan|15th night|14th night|garangao|gargee|qarqee|qaranqasho|haq al-laila|children's night/, share: 0.8 },
];

export function activeRule(key: string) {
  const day = ramadanDay(key);
  return SPOTLIGHT_RULES.find((r) => r.when(day)) ?? null;
}

// FNV-1a string hash, then mulberry32. Small, stable across engines, and not used for security.
function seedFrom(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const at = <T,>(items: T[], r: number): T => items[Math.min(items.length - 1, Math.floor(r * items.length))];

function pick(pool: SpotlightItem[], key: string, seed: string): SpotlightItem | null {
  if (pool.length === 0) return null;
  const gatherings = pool.filter((i) => i.kind === "card");
  const programs = pool.filter((i) => i.kind === "program");
  const records = pool.filter((i) => i.kind !== "card" && i.kind !== "program");
  const gatheringDay = rng(seedFrom(`${seed}|gathering`));
  if (gatherings.length > 0 && (gatheringDay() < GATHERING_DAY_SHARE || records.length + programs.length === 0)) return at(gatherings, gatheringDay());
  const programDay = rng(seedFrom(`${seed}|program`));
  if (programs.length > 0 && (programDay() < PROGRAM_DAY_SHARE || records.length === 0)) return at(programs, programDay());
  const next = rng(seedFrom(seed));
  const day = ramadanDay(key);
  const rule = activeRule(key);
  const eidHeld = day >= 1 && day <= 27;
  const favored = rule ? records.filter((i) => rule.favor.test(i.text) && !(eidHeld && EID.test(i.text))) : [];
  if (next() < (rule?.share ?? 0) && favored.length > 0) return at(favored, next());
  let rest = rule ? records.filter((i) => !rule.favor.test(i.text)) : records;
  if (eidHeld) rest = rest.filter((i) => !EID.test(i.text));
  return at(rest.length ? rest : records, next());
}

/** The pick for a date and slot. Same inputs, same pick, for everyone. */
export function selectSpotlight(date: Date, pool: SpotlightItem[], slot: number = slotFor(date)): SpotlightItem | null {
  const key = dateKey(date);
  return pick(pool, key, `${key}|${slot}`);
}

/** "Show another": a different item for this session. It never changes the daily pick. */
export function anotherSpotlight(date: Date, pool: SpotlightItem[], seenIds: string[]): SpotlightItem | null {
  const key = dateKey(date);
  const seen = new Set(seenIds);
  const rest = pool.filter((i) => !seen.has(i.id));
  return pick(rest.length ? rest : pool, key, `${key}|another|${seenIds.length}`);
}

/** A shared ?spotlight=<id> link opens that item. An unknown or missing id falls back to today's pick. */
export function resolveSpotlight(id: string | null | undefined, date: Date, pool: SpotlightItem[]): { item: SpotlightItem | null; shared: boolean } {
  const found = id ? pool.find((i) => i.id === id) : undefined;
  return found ? { item: found, shared: true } : { item: selectSpotlight(date, pool), shared: false };
}

/** Theme of the day, rotating with the same seed as the spotlight. */
export function themeOfDay<T extends string>(date: Date, themeKeys: readonly T[], slot: number = slotFor(date)): T | null {
  if (themeKeys.length === 0) return null;
  const sorted = [...themeKeys].sort();
  return sorted[Math.floor(rng(seedFrom(`${dateKey(date)}|${slot}|theme`))() * sorted.length)];
}
