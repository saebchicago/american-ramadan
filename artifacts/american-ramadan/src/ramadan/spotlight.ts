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
  /(?<![\w'’])bans?\b|\b(banned|wars?|battles?|conquest|sieges?|troops|military|soldiers?|prisons?|prisoners?|inmates?|jails?|jailed|detain\w*|guantanamo|kill\w*|assassin\w*|martyr\w*|attack\w*|shootings?|bomb(s|ed|ing|ings|ers?)?|vandal\w*|protest(s|ed|ers?|ing|ations?)?|lawsuits?|sued|settlement|arrest\w*|died|death|funeral|janazah|revolts?|revolution|uprising|coup|overthr\w+|insurg\w+|truce|crackdown|massacre\w*|genocide|terror\w*|extremis\w+|hostilit\w+|correctional|penitentiary|incarcerat\w+|rikers|san quentin|pardon\w*|fire strikes|fire gutted|fire destroyed|gutted|mosque fire|arson|eaton fire|wildfire|hurricane|katrina|cyclone|floods?|flooding|earthquake|evacuee\w*|contested|debate|objected|ordered down|walk ?out|legal fight|dispute|domination|boycott|mamdani|tlaib|ilhan omar|talabani|nick timothy|mahdi|twelfth imam|ahmadiyya|moorish|nation of islam|idols?|for sudan|iftar in sudan|menstruat\w*)\b/;

/**
 * Records the word list cannot express. Same reasons: detention, disaster, conflict backdrop,
 * political figures, or matters on which Muslims differ. They stay on the map.
 */
export const SPOTLIGHT_EXCLUDE_IDS: ReadonlySet<string> = new Set([
  "ciw-chino-ramadan-dates-donation-2024",
  "great-mosque-of-aleppo-reopens-for-ramadan-2025",
  "arab-american-national-museum-iftar-2024",
  "tajik-kyrgyz-border-iftar-2022",
  "taiz-ramadan-eve-alleyways",
  "pakistan-independence-27-ramadan-1947-karachi",
  "seri-perdana-open-house-dropped-2023",
  "kanter-nba-playoffs-ramadan-2019",
  "congressional-iftar-capitol-2019",
  "nyc-2026-first-ramadan-muslim-mayor-gracie-mansion",
  "conquest-of-mecca-kaaba-ramadan-8-ah",
  "jamkaran-sacred-since-17-ramadan-373",
  "ibn-tumart-declares-mahdi-ramadan-1121",
  "al-sadiq-mosque-chicago",
  "newark-moorish-science-temple-founded-1913",
  "wd-mohammed-ramadan-teaching-1975",
  "kroubi-bondoukou",
  "benkadi-kurubi-kintampo",
  "bahuguna-lucknow-iftar-1974",
  "marj-al-saffar-ramadan-fast-fatwa-1303",
]);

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
  return Array.from(new Map(out.map((i) => [i.id, i])).values()).filter((i) => !SPOTLIGHT_SKIP.test(i.text) && !SPOTLIGHT_EXCLUDE_IDS.has(i.id)).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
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

/**
 * Eid al-Fitr items wait for Eid: they are held back on days 1 to 28 of Ramadan.
 * Eid al-Adha items are not treated as Eid al-Fitr.
 */
const EID = /\beid\b(?! al-adha)|chaa?nd raat|zakat al-fitr|zakat fitrah|takbir|aidilfitri|hari raya|bajram|bayram|lebaran|sallah|durbar/;

/**
 * Calendar rules. The first rule whose `when` matches the day of Ramadan applies. On a day
 * with a rule, the pick comes from items matching `favor` with probability `share`, and from
 * everything else otherwise, so the spotlight follows the season and still varies.
 *
 * Day numbers are civil days counted from the projected first day (calculated; a local moon
 * sighting may differ by a day), on the America/Detroit date. A night of Ramadan begins on the
 * evening before its day, so the windows start a day early. Ramadan has 29 or 30 days.
 * Laylat al-Qadr is by tradition sought in the last ten nights; the rules claim no date for it.
 *
 * | Day of Ramadan | Favors                                               | Share |
 * | before -29     | Roots of the fast                                    | 0.25  |
 * | -29 to 0       | Roots of the fast, Sha'ban, moon sighting, preparation | 0.5 |
 * | 13 to 15       | Mid-Ramadan nights (the 14th and 15th nights)        | 0.8   |
 * | 20 to 28       | Last ten nights: night prayers                       | 0.7   |
 * | 29             | Eve of Eid: moon sighting, Chand Raat                | 0.7   |
 * | 30 to 34       | Eid al-Fitr                                          | 0.85  |
 */
export const SPOTLIGHT_RULES: { name: string; when: (day: number) => boolean; favor: RegExp; share: number }[] = [
  { name: "Ahead of Ramadan: Roots of the fast", when: (d) => d < -29, favor: /roots of the fast/, share: 0.25 },
  { name: "Before Ramadan: Roots of the fast, moon sighting and preparation", when: (d) => d <= 0, favor: /roots of the fast|before ramadan|moon[- ]?sighting|new crescent|crescent sight\w*|night of doubt|nuit du doute|sha'?ban|welcom\w* ramadan/, share: 0.5 },
  { name: "Days 14 and 15: mid-Ramadan nights", when: (d) => d >= 13 && d <= 15, favor: /mid-ramadan|middle of ramadan|15th night|14th night|fifteenth of ramadan|garangao|gargee|qarqee|qaranqasho|haq al-laila|children's night/, share: 0.8 },
  { name: "Last ten nights: night prayers", when: (d) => d >= 20 && d <= 28, favor: /laylat|lailat|night of (power|destiny|glory)|\bqadr\b|al-qad\b|27th night|twenty-seventh|tujuh likur|last (seven|ten) (nights|days)|last ten|i'?tikaf|iktikaf|i.?tikaaf|taraweeh|tarawih|tahajjud|khatayim|qur.?an completion|jumu.?at-ul-wida|last friday|standing in prayer/, share: 0.7 },
  { name: "Eve of Eid: moon sighting and Chand Raat", when: (d) => d === 29, favor: /chaa?nd raat|night of doubt|nuit du doute|moon[- ]?sighting|new crescent|crescent sight\w*|zakat al-fitr|zakat fitrah/, share: 0.7 },
  { name: "Eid al-Fitr", when: (d) => d >= 30 && d <= 34, favor: EID, share: 0.85 },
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
  const eidHeld = day >= 1 && day <= 28;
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
