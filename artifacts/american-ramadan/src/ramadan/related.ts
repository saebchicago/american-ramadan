// Connections between Atlas pins, derived at runtime from the sourced data. Nothing here adds
// facts: it groups existing pins by distance, by country and by shared themes found in their
// own titles and summaries.
import { MILESTONES } from "./milestones";
import { TRADITIONS } from "./traditions";

export type PinKind = "history" | "traditions";

export type AtlasPin = {
  id: string;
  title: string;
  place: string;
  lat: number;
  lon: number;
  kind: PinKind;
  country: string | undefined;
  text: string;
};

export const ATLAS_PINS: AtlasPin[] = [
  ...MILESTONES.map((m): AtlasPin => ({
    id: m.id,
    title: m.title,
    place: m.place,
    lat: m.lat,
    lon: m.lon,
    kind: "history",
    country: m.country,
    text: `${m.title} ${m.caption}`.toLowerCase(),
  })),
  ...TRADITIONS.map((tr): AtlasPin => ({
    id: tr.id,
    title: tr.name,
    place: tr.place,
    lat: tr.lat,
    lon: tr.lon,
    kind: "traditions",
    country: tr.country,
    text: `${tr.name} ${tr.line}`.toLowerCase(),
  })),
];

const BY_ID = new Map(ATLAS_PINS.map((p) => [p.id, p]));

export function milesBetween(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

/** Themes that recur across places. Matched against each pin's own title and summary. */
export const THEMES = {
  cannons: /cannon/,
  callers: /pre-dawn (caller|drummer|trumpeter|song)|suhoor caller|sehri caller|sehriwala|mesaharati|musaharati|davul|nafar|drummer/,
  lanterns: /lantern|fanous|fanoos|pelita|panjut|lampu colok/,
  childrensNights: /garangao|gargee|haq al-laila|qarqee|children's night/,
  markets: /night market|ramadan bazaar|pasar ramadan|bazaar ramadan|ramadan market/,
  porridge: /porridge|bubur|kanji|congee/,
  openIftars: /open iftar|street iftar|community iftar|public iftar/,
  eidPrayers: /eid prayer|eid al-fitr prayer|eidgah|eid congregation/,
  sports: /football|basketball|\bnba\b|\bnfl\b|stadium|soccer|cricket/,
  nightPrayers: /taraweeh|tarawih|qiyam|khatm|quran recitation|qur'an recitation|quran competition/,
  moonSighting: /moon sighting|moon-sighting|moonsighting|new crescent|rukyah|maankyk|nuit du doute/,
  sweets: /(?<!instead of the )sweets|dessert|kunafa|knafeh|qatayef|baklava|halwa|luqaimat|chebakia|kallaj/,
  giving: /zakat|blood (donation|donor|drive)|donat(e|ed|es|ing) blood|sadaqah|food drive|food bank|food pantr|pantry|food shelf|food rescue|groceries|grocery (assistance|giveaway)|meal kit|hampers|food boxes|date boxes|iftar boxes|blessing boxes|baskets|of halal food|donated|donate to|eid fund|free (halal )?(iftar )?meals?|(take|taken|send|sends|sent) (them )?(iftar )?meals? (home|to go)|take-home|meals to go|prepared meals|packed (free )?(iftar )?meals|(pack|packs|packed|packing|packaging|cook|cooks|cooked) [\w ,.'-]{0,40}meals|iftar (packs|handouts)|hand(s|ed)? out|distribut(e|es|ed|ing|ion)|soup kitchen|hunger relief|feed(s|ing)? (hundreds|thousands|people|muslims|those|the city|families|workers)|\bto feed\b|homeless|unhoused|shelter|vaccin|testing (site|clinic)|deliver(s|ed|ing)? (free )?(halal |iftar )?(meals|food|iftar)|volunteers? (cook|cooked|serve|served|hand|handed|deliver|delivered|pack|packed|collect|collected|run|drove|set out)|fasting volunteers|leftover|surplus|neighbors? (help|in need)|in need\b|families who have less/,
  schools: /universit|college|campus|student/,
  civicHosts: /white house|governor (hosts|hosted|pat quinn)|governor's|mayor|city hall|state capitol|capitol iftar|parliament (house|hill)|executive mansion|government house|members of congress/,
  suhoor: /suhoor|sahur|sehri|sehur|suhur|sahoor|sahari|\bsahri\b|pre-dawn meal|predawn meal|pre-dawn (breakfast|food)/,
  lateNight: /late-night|late night|after-hours|after hours|past midnight|after midnight|until (sehri|dawn|suhoor|sahur|fajr)|stay(s)? open|open (late|until|all night)|late hours|all night|all-night|ramadan nights|24-hour|day and night|midnight (shopping|taraweeh)|after taraweeh|after-taraweeh|post-iftar/,
  lastTenNights: /laylat al-qadr|laylatul qadr|night of (power|destiny|decree)|lailat al-qadr|lailatul qadr|27th night|twenty-seventh|\bi'?tikaf|itikaf|iktikaf|last (ten|10) (nights|days)|malam (tujuh|likur)|tujuh likur|night of al-qad|27th (of )?ramadan/,
  datesDrinks: /\bdates\b(?! (to|from|back|its|the|in|of|as|at|for|a|an|one|that|which|\d)\b)|\bdate (boxes|box|palm|palms|packs?|fruit|stall|sellers?|vendors?)|medjool|\btamr\b|date-market|jallab|qamar al-din|qamardeen|rooh afza|tamarind|sharbat|sherbet|sherbat|sobia|vimto|karkade|hibiscus|licorice|lemonade|(juice|drink)s? (for|at) iftar|\blaban\b|ayran|zrig|faluda|falooda|\blassi\b|cendol|sugarcane|rose syrup|iftar drinks|free drinks|sweet drinks/,
  eidPrep: /new clothes|eid clothes|eid (shopping|gifts?|gift bags|cards?|money|presents|eve|preparations|habta)|\beidi\b|eidiyah|eidiya|bangles|chand raat|chaand raat|(eid|chand raat|chaand raat)[^.]{0,60}\b(henna|mehndi|mehendi)\b|\b(henna|mehndi|mehendi)\b[^.]{0,60}(eid|chand raat|chaand raat)|\battar\b|chappal/,
  publicLights: /ramadan lights|crescent light|light-up|lights up|light display|string lights|illuminat|switches on|ramadan decor|mahya|home displays/,
  mosqueMilestones: /(mosque|masjid)[^.,]{0,25}\b(opens|opened)\b(?! (its|their|to|iftar|ramadan|the grounds|an |for|his|doors|with|a ))|\b(mosque|masjid) (is |was |had )?(completed|inaugurated|founded|dedicated|built|consecrated|incorporated)\b|\b(completed|inaugurated|dedicated|founded|built|consecrated) (a |the |its |their |new |first )?[\w' -]{0,25}(mosque|masjid)\b|first (american |us |purpose-built )(mosque|masjid)|first (mosque|masjid)[^.]{0,40}\b(opens?|opened|built|founded|completed)\b|cornerstone|(mosque|masjid)[^.,]{0,25}years in planning|prepares to open/,
  holidays: /school (board|calendar|holiday)|(day|days) off|closes? (city hall|for eid)|\b(public|official|state|national|bank) holiday|recogni[sz](e|es|ed|ing|ition) (of )?(eid|both eids|the eid)|eid (calendar|recognition)|eid (is|as) a school|adds? eid|holiday for eid|state holiday/,
} as const;

export type ThemeKey = keyof typeof THEMES;

export function themesOf(p: AtlasPin): ThemeKey[] {
  return (Object.keys(THEMES) as ThemeKey[]).filter((k) => THEMES[k].test(p.text));
}

export function pinsWithTheme(key: ThemeKey): AtlasPin[] {
  return ATLAS_PINS.filter((p) => THEMES[key].test(p.text));
}

/** Other Atlas pins within `radius` miles, nearest first. */
export function nearbyPins(id: string, max = 4, radius = 25): { pin: AtlasPin; miles: number }[] {
  const self = BY_ID.get(id);
  if (!self) return [];
  return ATLAS_PINS.filter((p) => p.id !== id)
    .map((p) => ({ pin: p, miles: milesBetween(self.lat, self.lon, p.lat, p.lon) }))
    .filter((n) => n.miles <= radius)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, max);
}

/** Pins sharing a theme, in other places (more than 25 miles away), one per country, nearest first. */
export function sameThemeElsewhere(id: string, key: ThemeKey, max = 3): AtlasPin[] {
  const self = BY_ID.get(id);
  if (!self) return [];
  const seen = new Set<string | undefined>();
  return pinsWithTheme(key)
    .filter((p) => p.id !== id && milesBetween(self.lat, self.lon, p.lat, p.lon) > 25)
    .sort((a, b) => milesBetween(self.lat, self.lon, a.lat, a.lon) - milesBetween(self.lat, self.lon, b.lat, b.lon))
    .filter((p) => {
      const k = p.country ?? "JER";
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, max);
}

export function countryPinCount(country: string | undefined): number {
  return ATLAS_PINS.filter((p) => p.country === country).length;
}
