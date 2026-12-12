import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Check } from "lucide-react";
import type { CardInput, WelcomeCard, AccessibilityValue } from "@workspace/api-client-react";
import { t, intlLocale } from "@/i18n";
import { useTranslations } from "@/i18n/bilingual";
import { GATHERING_TYPE_OPTIONS, LEGACY_GATHERING_TYPE_ALIASES, RECURRENCE_OPTIONS } from "./lib";

export type CardCountry = "US" | "CA" | "GB" | "AU" | "NZ" | "IE";

export interface CardFormState {
  country: CardCountry;
  gatheringType: string;
  title: string;
  hostOrganization: string;
  startsAt: string; // datetime-local
  endsAt: string;
  timezone: string;
  recurrenceOption: string;
  venueType: "public_venue" | "private_home";
  venueName: string;
  publicAddress: string;
  city: string;
  region: string;
  postalCode: string;
  whoIsWelcome: string[];
  registrationType: string;
  registrationUrl: string;
  requestsEnabled: boolean;
  costType: string;
  costNote: string;
  arrivalNote: string;
  entranceNote: string;
  comingAloneNote: string;
  welcomeContactRole: string;
  helpNeeded: string;
  dressNote: string;
  childrenPolicy: string;
  accessibilityStepFree: AccessibilityValue;
  accessibilityRestroom: AccessibilityValue;
  accessibilitySeating: AccessibilityValue;
  foodDietaryNote: string;
  foodSource: string;
  foodVendorName: string;
  foodCertifier: string;
  languages: string;
  secondaryLanguage: string;
  parkingTransitNote: string;
  publicContactChannel: string;
  capacityStatus: "" | "space_available" | "filling_up" | "full";
}

/** "Eastern Time (New York)" where the browser can name the zone; the plain id otherwise. */
export function zoneLabel(zone: string): string {
  const city = (zone.split("/").pop() ?? zone).replace(/_/g, " ");
  try {
    const name = new Intl.DateTimeFormat(intlLocale, { timeZone: zone, timeZoneName: "longGeneric" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value;
    return name && !/^GMT/.test(name) ? `${name} (${city})` : zone.replace(/_/g, " ");
  } catch {
    return zone.replace(/_/g, " ");
  }
}

const localTz = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York"; } catch { return "America/New_York"; }
};

export const emptyForm = (): CardFormState => ({
  country: "US", gatheringType: "community_iftar", title: "", hostOrganization: "", startsAt: "", endsAt: "", timezone: localTz(), recurrenceOption: "one_time",
  venueType: "public_venue", venueName: "", publicAddress: "", city: "", region: "", postalCode: "", whoIsWelcome: [], registrationType: "unknown", registrationUrl: "",
  requestsEnabled: false, costType: "unknown", costNote: "", arrivalNote: "", entranceNote: "", comingAloneNote: "", welcomeContactRole: "", helpNeeded: "", dressNote: "",
  childrenPolicy: "unknown", accessibilityStepFree: "not_yet_confirmed", accessibilityRestroom: "not_yet_confirmed", accessibilitySeating: "not_yet_confirmed",
  foodDietaryNote: "", foodSource: "", foodVendorName: "", foodCertifier: "", languages: "", secondaryLanguage: "", parkingTransitNote: "", publicContactChannel: "", capacityStatus: "",
});

import { toLocalInput, localToUtc } from "./venue-time";
export { toLocalInput, localToUtc };
// The entered value is already the venue's wall clock, so its date part is the venue's date.
const isFridayAt = (f: Pick<CardFormState, "startsAt">) => /^\d{4}-\d{2}-\d{2}/.test(f.startsAt) && new Date(`${f.startsAt.slice(0, 10)}T12:00:00Z`).getUTCDay() === 5;
// Older records use other names for the same registration choices.
const REG_ALIASES: Record<string, string> = { required_link: "link", external: "link", request_a_place: "requests" };
export const normalizeRegistration = (v: string | null | undefined) => (v ? REG_ALIASES[v] ?? v : "unknown");
const COST_ALIASES: Record<string, string> = { donation: "suggested_donation", paid: "ticketed" };
export const normalizeCost = (v: string | null | undefined) => (v ? COST_ALIASES[v] ?? v : "unknown");
const n = (s: string) => (s.trim() ? s.trim() : null);

export function fromCard(c: WelcomeCard): CardFormState {
  return {
    ...emptyForm(),
    country: ((c.countryCode ?? "US") as CardCountry) in COUNTRY_OPTIONS ? ((c.countryCode ?? "US") as CardCountry) : "US",
    gatheringType: c.gatheringType, title: c.title, hostOrganization: c.hostOrganization, startsAt: toLocalInput(c.startsAt, c.timezone), endsAt: toLocalInput(c.endsAt, c.timezone),
    timezone: c.timezone, recurrenceOption: c.recurrenceOption, venueType: c.venueType, venueName: c.venueName, publicAddress: c.publicAddress, city: c.city ?? "", region: c.region ?? "",
    postalCode: c.postalCode ?? "", whoIsWelcome: c.whoIsWelcome, registrationType: normalizeRegistration(c.registrationType), registrationUrl: c.registrationUrl ?? "", requestsEnabled: c.requestsEnabled,
    costType: normalizeCost(c.costType), costNote: c.costNote ?? "", arrivalNote: c.arrivalNote ?? "", entranceNote: c.entranceNote ?? "", comingAloneNote: c.comingAloneNote ?? "",
    welcomeContactRole: c.welcomeContactRole ?? "", helpNeeded: c.helpNeeded ?? "", dressNote: c.dressNote ?? "", childrenPolicy: c.childrenPolicy ?? "unknown",
    accessibilityStepFree: c.accessibilityStepFree, accessibilityRestroom: c.accessibilityRestroom, accessibilitySeating: c.accessibilitySeating,
    foodDietaryNote: c.foodDietaryNote ?? "", foodSource: c.foodSource ?? "", foodVendorName: c.foodVendorName ?? "", foodCertifier: c.foodCertifier ?? "", languages: c.languages.join(", "), secondaryLanguage: (c as WelcomeCard & { secondaryLanguage?: string | null }).secondaryLanguage ?? "", parkingTransitNote: c.parkingTransitNote ?? "", publicContactChannel: c.publicContactChannel ?? "", capacityStatus: c.capacityStatus ?? "",
  };
}

export function toInput(f: CardFormState): CardInput & { venueType: NonNullable<CardInput["venueType"]>; secondaryLanguage?: string | null } {
  const iso = (v: string) => localToUtc(v, f.timezone)?.toISOString() ?? v;
  return {
    gatheringType: f.gatheringType, title: f.title.trim(), hostOrganization: f.hostOrganization.trim(), startsAt: iso(f.startsAt), endsAt: f.endsAt ? iso(f.endsAt) : null,
    timezone: f.timezone, recurrenceOption: f.recurrenceOption, venueType: f.venueType, venueName: f.venueName.trim(), publicAddress: f.publicAddress.trim(), city: n(f.city), region: n(f.region),
    postalCode: n(f.postalCode), whoIsWelcome: f.whoIsWelcome, registrationType: f.registrationType, registrationUrl: n(f.registrationUrl), requestsEnabled: f.requestsEnabled,
    costType: f.costType, costNote: n(f.costNote), arrivalNote: n(f.arrivalNote), entranceNote: n(f.entranceNote), comingAloneNote: n(f.comingAloneNote),
    welcomeContactRole: n(f.welcomeContactRole), helpNeeded: n(f.helpNeeded), dressNote: n(f.dressNote), childrenPolicy: f.childrenPolicy === "unknown" ? null : f.childrenPolicy,
    accessibilityStepFree: f.accessibilityStepFree, accessibilityRestroom: f.accessibilityRestroom, accessibilitySeating: f.accessibilitySeating,
    foodDietaryNote: n(f.foodDietaryNote), foodSource: (f.foodSource || null) as CardInput["foodSource"], foodVendorName: n(f.foodVendorName), foodCertifier: n(f.foodCertifier), languages: f.languages.split(",").map((s) => s.trim()).filter(Boolean), secondaryLanguage: n(f.secondaryLanguage), parkingTransitNote: n(f.parkingTransitNote),
    publicContactChannel: n(f.publicContactChannel), capacityStatus: f.capacityStatus || null, country: f.country, countryCode: f.country, locale: COUNTRY_OPTIONS[f.country].locale,
  };
}

export function previewCard(f: CardFormState): WelcomeCard {
  const i = toInput(f);
  const now = new Date().toISOString();
  return {
    ...i, id: "preview", slug: "preview", country: f.country, countryCode: f.country, locale: COUNTRY_OPTIONS[f.country].locale, region: i.region ?? null,
    prayerMethod: COUNTRY_OPTIONS[f.country].prayerMethod, ramadanStartBasis: "national_authority", ramadanStartDate: null, recurrenceOption: f.recurrenceOption,
    startsAt: f.startsAt ? i.startsAt : "", whoIsWelcome: i.whoIsWelcome ?? [], registrationType: f.registrationType, requestsEnabled: f.requestsEnabled,
    costType: f.costType, languages: i.languages ?? [], accessibilityStepFree: f.accessibilityStepFree, accessibilityRestroom: f.accessibilityRestroom,
    accessibilitySeating: f.accessibilitySeating, status: "draft", isDemo: false, trustStatus: "draft", publicSourceUrl: null, capacityStatus: i.capacityStatus ?? null, createdAt: now, updatedAt: now,
  };
}

/** A link-required gathering needs a working https link. */
export const registrationOk = (f: Pick<CardFormState, "registrationType" | "registrationUrl">) => f.registrationType !== "link" || /^https:\/\/\S+\.\S+/.test(f.registrationUrl.trim());

/** End must come after start. Both are venue-local "YYYY-MM-DDTHH:mm", so string order is time order. */
export const endOk = (f: Pick<CardFormState, "startsAt" | "endsAt">) => !f.endsAt || !f.startsAt || f.endsAt > f.startsAt;

export function isPublishable(f: CardFormState) {
  const fridayMatches = f.recurrenceOption !== "every_friday_ramadan" || isFridayAt(f);
  return registrationOk(f) && endOk(f) && f.gatheringType && f.title.trim().length >= 2 && f.hostOrganization.trim().length >= 2 && f.startsAt && fridayMatches && f.venueName.trim().length >= 2 && (f.venueType === "private_home" || f.publicAddress.trim().length >= 4);
}

export type SectionId = "basics" | "welcome" | "arrive" | "help" | "access" | "logistics";
const SECTIONS: { id: SectionId; n: string }[] = [
  { id: "basics", n: "01" }, { id: "welcome", n: "02" }, { id: "arrive", n: "03" }, { id: "help", n: "04" }, { id: "access", n: "05" }, { id: "logistics", n: "06" },
];

// Required fields, grouped by section. Same rules as isPublishable, so done === total means publishable.
export function requiredStatus(f: CardFormState) {
  const fridayOk = f.recurrenceOption !== "every_friday_ramadan" || isFridayAt(f);
  const checks: { section: SectionId; ok: boolean }[] = [
    { section: "basics", ok: f.title.trim().length >= 2 },
    { section: "basics", ok: f.hostOrganization.trim().length >= 2 },
    { section: "basics", ok: !!f.startsAt && fridayOk },
    { section: "basics", ok: endOk(f) },
    { section: "logistics", ok: f.venueName.trim().length >= 2 },
  ];
  if (f.venueType === "public_venue") checks.push({ section: "logistics", ok: f.publicAddress.trim().length >= 4 });
  if (f.registrationType === "link") checks.push({ section: "welcome", ok: registrationOk(f) });
  const bySection = {} as Record<SectionId, { done: number; total: number }>;
  for (const s of SECTIONS) bySection[s.id] = { done: 0, total: 0 };
  for (const c of checks) { bySection[c.section].total++; if (c.ok) bySection[c.section].done++; }
  return { done: checks.filter((c) => c.ok).length, total: checks.length, bySection };
}

const TZS = ["America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu", "America/Puerto_Rico"];

// Per-country form settings. Prayer methods match the server config (US 2, CA 2, GB 15, AU 3, NZ 3, IE 3).
export const COUNTRY_OPTIONS: Record<CardCountry, {
  name: string;
  locale: string;
  prayerMethod: number;
  region: string;
  postal: string;
  postalPattern: string;
  postalHint: string;
  postalPlaceholder: string;
  timezones: string[];
}> = {
  US: { name: t.maker.countries.US.name, locale: "en-US", prayerMethod: 2, region: t.maker.countries.US.region, postal: t.maker.countries.US.postal, postalPattern: "\\d{5}(-\\d{4})?", postalHint: t.maker.countries.US.postalHint, postalPlaceholder: "48120", timezones: TZS },
  CA: { name: t.maker.countries.CA.name, locale: "en-CA", prayerMethod: 2, region: t.maker.countries.CA.region, postal: t.maker.countries.CA.postal, postalPattern: "[A-Za-z]\\d[A-Za-z] ?\\d[A-Za-z]\\d", postalHint: t.maker.countries.CA.postalHint, postalPlaceholder: "M5V 2T6", timezones: ["America/Toronto", "America/Vancouver", "America/Edmonton", "America/Winnipeg", "America/Halifax", "America/St_Johns", "America/Regina"] },
  GB: { name: t.maker.countries.GB.name, locale: "en-GB", prayerMethod: 15, region: t.maker.countries.GB.region, postal: t.maker.countries.GB.postal, postalPattern: "[A-Za-z]{1,2}\\d[A-Za-z\\d]? ?\\d[A-Za-z]{2}", postalHint: t.maker.countries.GB.postalHint, postalPlaceholder: "SW1A 1AA", timezones: ["Europe/London"] },
  AU: { name: t.maker.countries.AU.name, locale: "en-AU", prayerMethod: 3, region: t.maker.countries.AU.region, postal: t.maker.countries.AU.postal, postalPattern: "\\d{4}", postalHint: t.maker.countries.AU.postalHint, postalPlaceholder: "2000", timezones: ["Australia/Sydney", "Australia/Melbourne", "Australia/Brisbane", "Australia/Adelaide", "Australia/Perth", "Australia/Darwin", "Australia/Hobart"] },
  NZ: { name: t.maker.countries.NZ.name, locale: "en-NZ", prayerMethod: 3, region: t.maker.countries.NZ.region, postal: t.maker.countries.NZ.postal, postalPattern: "\\d{4}", postalHint: t.maker.countries.NZ.postalHint, postalPlaceholder: "1010", timezones: ["Pacific/Auckland"] },
  IE: { name: t.maker.countries.IE.name, locale: "en-IE", prayerMethod: 3, region: t.maker.countries.IE.region, postal: t.maker.countries.IE.postal, postalPattern: "(?:[A-Za-z]\\d{2}|[Dd]6[Ww])(?: ?[A-Za-z\\d]{4})?", postalHint: t.maker.countries.IE.postalHint, postalPlaceholder: "D02 X285", timezones: ["Europe/Dublin"] },
};

function Group({ id, title, n: num, children }: { id: SectionId; title: string; n: string; children: ReactNode }) {
  const optional = id === "arrive" || id === "help" || id === "access";
  const heading = <><span aria-hidden className="font-mono text-xs text-[hsl(var(--madder))] tracking-widest me-3">{num}</span>{title}</>;
  const fields = <div className="grid min-w-0 gap-4 sm:grid-cols-2">{children}</div>;
  return (
    <fieldset id={`sec-${id}`} tabIndex={-1} className="paper-card min-w-0 p-5 sm:p-6 scroll-mt-[calc(var(--form-top,3.25rem)+3.5rem)] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
      <legend className="sr-only">{title}</legend>
      {optional ? (
        <details onInvalidCapture={(event) => { event.currentTarget.open = true; }}>
          <summary className="cursor-pointer font-display text-xl font-semibold py-2">{heading}</summary>
          {fields}
        </details>
      ) : (
        <>
          <p aria-hidden className="font-display text-xl font-semibold mb-4">{heading}</p>
          {fields}
        </>
      )}
    </fieldset>
  );
}

function OptionalFields({ children, defaultOpen = false }: { children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details
      className="sm:col-span-2 min-w-0"
      open={open}
      onToggle={(event) => {
        if (event.currentTarget.open !== open) setOpen(event.currentTarget.open);
      }}
    >
      <summary className="flex min-h-11 cursor-pointer items-center border-t border-[hsl(var(--rule))] pt-2 text-sm font-medium text-[hsl(var(--muted-foreground))]">
        {t.maker.optionalDetails}
      </summary>
      <div className="grid min-w-0 gap-4 pt-2 sm:grid-cols-2">{children}</div>
    </details>
  );
}

// Section index: jump links with done/remaining per section. Plain links, no wizard.
// Scrolling uses the page scroll-behavior, so Display "reduce motion" makes jumps instant.
function SectionIndex({ value }: { value: CardFormState }) {
  const [current, setCurrent] = useState<SectionId>("basics");
  const navRef = useRef<HTMLElement>(null);
  const status = requiredStatus(value);
  const titles = t.maker.sections;

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.35;
      let id: SectionId = SECTIONS[0]!.id;
      for (const s of SECTIONS) {
        const el = document.getElementById(`sec-${s.id}`);
        if (el && el.getBoundingClientRect().top <= line) id = s.id;
      }
      setCurrent(id);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  // Keep the active tab fully inside the sideways-scrolling index. Instant, so it never animates (reduce motion safe).
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!nav || !link) return;
    const n = nav.getBoundingClientRect();
    const l = link.getBoundingClientRect();
    const pad = 16;
    if (l.left < n.left + pad) nav.scrollLeft += l.left - n.left - pad;
    else if (l.right > n.right - pad) nav.scrollLeft += l.right - n.right + pad;
  }, [current]);

  const jump = (e: Pick<MouseEvent, "preventDefault">, id: SectionId) => {
    const el = document.getElementById(`sec-${id}`);
    if (!el) return;
    e.preventDefault();
    const optional = el.querySelector("details");
    if (optional) optional.open = true;
    el.scrollIntoView();
    el.focus({ preventScroll: true });
    setCurrent(id);
  };

  return (
    <nav ref={navRef} aria-label={t.maker.sectionIndex} className="sticky top-[var(--form-top,3.25rem)] z-30 -mx-4 mb-4 overflow-x-auto border-b border-[hsl(var(--rule))] bg-[hsl(var(--paper))]/95 px-4 backdrop-blur sm:mx-0 sm:px-0" data-testid="nav-form-sections">
      <select aria-label={t.maker.sectionIndex} className="field my-1 h-11 sm:hidden" value={current}
        onChange={(e) => jump(e, e.target.value as SectionId)}>
        {SECTIONS.map((s) => {
          const { done, total } = status.bySection[s.id];
          const progress = !total ? t.maker.sectionOptional : done === total ? t.maker.sectionDone : t.maker.sectionProgress(done, total);
          return <option key={s.id} value={s.id}>{s.n} {titles[s.id]} ({progress})</option>;
        })}
      </select>
      <ol className="hidden sm:flex flex-nowrap gap-1 [&>li]:shrink-0">
        {SECTIONS.map((s) => {
          const st = status.bySection[s.id];
          const done = st.total > 0 && st.done === st.total;
          const label = st.total === 0 ? t.maker.sectionOptional : done ? t.maker.sectionDone : t.maker.sectionProgress(st.done, st.total);
          return (
            <li key={s.id}>
              <a
                href={`#sec-${s.id}`}
                onClick={(e) => jump(e, s.id)}
                aria-current={current === s.id ? "location" : undefined}
                className="flex min-h-11 items-center gap-2 border-b-2 border-transparent px-2 text-sm aria-[current=location]:border-[hsl(var(--madder))] aria-[current=location]:font-semibold"
                data-testid={`link-section-${s.id}`}
              >
                <span aria-hidden className="font-mono text-xs tracking-widest text-[hsl(var(--madder))]">{s.n}</span>
                <span>{titles[s.id]}</span>
                <span className="flex items-center gap-1 text-xs text-[hsl(var(--muted-foreground))]">
                  {done && <Check size={12} aria-hidden />}
                  <span className="sr-only">, </span>{label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function CardForm({ value, onChange, attempted = false, onTouch }: {
  value: CardFormState;
  onChange: (v: CardFormState) => void;
  /** True after a publish attempt: field errors then show even for untouched fields. */
  attempted?: boolean;
  /** Called the first time a field is edited or left. */
  onTouch?: (key: keyof CardFormState) => void;
}) {
  const f = t.maker.fields;
  // Field-specific errors show only for fields the person has edited or left, or after a publish attempt.
  const [touched, setTouched] = useState<ReadonlySet<keyof CardFormState>>(() => new Set());
  const touch = (k: keyof CardFormState) => {
    setTouched((prev) => (prev.has(k) ? prev : new Set(prev).add(k)));
    onTouch?.(k);
  };
  const showError = (k: keyof CardFormState) => attempted || touched.has(k);
  const set = <K extends keyof CardFormState>(k: K, v: CardFormState[K]) => { touch(k); onChange({ ...value, [k]: v }); };
  const fridayStartWarning =
    value.recurrenceOption === "every_friday_ramadan" &&
    !!value.startsAt &&
    !isFridayAt(value);
  const moveStartToFriday = () => {
    if (!value.startsAt) return;
    const date = new Date(`${value.startsAt.slice(0, 10)}T12:00:00Z`);
    if (isNaN(date.getTime())) return;
    date.setUTCDate(date.getUTCDate() + ((5 - date.getUTCDay() + 7) % 7 || 7));
    set("startsAt", `${date.toISOString().slice(0, 10)}${value.startsAt.slice(10)}`);
  };
  const co = COUNTRY_OPTIONS[value.country];
  const hasOptionalValue = (...keys: (keyof CardFormState)[]) => keys.some((key) => {
    const item = value[key];
    if (typeof item === "string") return !!item.trim() && !["unknown", "not_set", "not_yet_confirmed"].includes(item);
    if (Array.isArray(item)) return item.length > 0;
    return item === true;
  });
  const changeCountry = (c: CardCountry) => {
    const zones = COUNTRY_OPTIONS[c].timezones;
    onChange({ ...value, country: c, timezone: zones.includes(value.timezone) ? value.timezone : zones[0]!, region: "", postalCode: "" });
  };
  const { data: translations } = useTranslations();
  const approvedLangs = (translations?.languages ?? []).filter((l) => l.status === "approved");
  const txt = (k: keyof CardFormState, label: string, opts: {
    area?: boolean;
    full?: boolean;
    hint?: string;
    type?: string;
    required?: boolean;
    inputMode?: "text" | "tel" | "url" | "email" | "numeric" | "decimal" | "search";
    autoComplete?: string;
    error?: string;
    pattern?: string;
    placeholder?: string;
    title?: string;
  } = {}) => (
    <div className={opts.full || opts.area ? "sm:col-span-2" : ""}>
      <label className="field-label" htmlFor={`f-${k}`}>
        {label}
        {opts.required && <span className="text-[hsl(var(--madder))]" aria-hidden> *</span>}
        {!opts.required && <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]"> {t.common.optional}</span>}
      </label>
      {opts.area ? (
        <textarea id={`f-${k}`} rows={2} className="field" required={opts.required} onBlur={() => touch(k)} aria-invalid={opts.error ? true : undefined} aria-describedby={opts.error ? `error-${k}` : undefined} value={value[k] as string} onChange={(e) => set(k, e.target.value as never)} data-testid={`input-${k}`} />
      ) : (
        <input id={`f-${k}`} type={opts.type ?? "text"} inputMode={opts.inputMode} autoComplete={opts.autoComplete} className="field" required={opts.required} onBlur={() => touch(k)} aria-invalid={opts.error ? true : undefined} aria-describedby={opts.error ? `error-${k}` : undefined} pattern={opts.pattern} placeholder={opts.placeholder} title={opts.title} value={value[k] as string} onChange={(e) => set(k, e.target.value as never)} data-testid={`input-${k}`} />
      )}
      {opts.error && <p id={`error-${k}`} role="alert" className="text-sm text-[hsl(var(--destructive))] mt-1">{opts.error}</p>}
      {opts.hint && <p className="field-hint">{opts.hint}</p>}
    </div>
  );
  const sel = (k: keyof CardFormState, label: string, options: Record<string, string>, opts: { optional?: boolean; selectedValue?: string } = {}) => (
    <div>
      <label className="field-label" htmlFor={`f-${k}`}>{label}{opts.optional && <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]"> {t.common.optional}</span>}</label>
      <select id={`f-${k}`} className="field" value={opts.selectedValue ?? (value[k] as string)} onChange={(e) => set(k, e.target.value as never)} data-testid={`select-${k}`}>
        {Object.entries(options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
  const access = (k: "accessibilityStepFree" | "accessibilityRestroom" | "accessibilitySeating", label: string) => (
    <label className="flex items-center justify-between gap-3 p-3 rounded border border-[hsl(var(--rule))] cursor-pointer hover:bg-[hsl(var(--paper))] transition-colors max-[320px]:flex-wrap">
      <span className="font-medium">{label}<span className="text-sm font-normal text-[hsl(var(--muted-foreground))]"> {t.common.optional}</span></span>
      <span className="flex items-center gap-2 text-sm">
        <span className="text-[hsl(var(--muted-foreground))]">{value[k] === "confirmed" ? t.common.confirmed : t.common.notYetConfirmed}</span>
        <input type="checkbox" className="h-5 w-5 accent-[hsl(var(--verdigris))]" checked={value[k] === "confirmed"} onChange={(e) => set(k, e.target.checked ? "confirmed" : "not_yet_confirmed")} data-testid={`checkbox-${k}`} />
      </span>
    </label>
  );

  // The sticky site header changes height by screen size, so measure it for the index and jump offsets.
  const [headerH, setHeaderH] = useState<number | null>(null);
  useEffect(() => {
    const measure = () => setHeaderH(document.querySelector("header")?.getBoundingClientRect().height ?? null);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div className="space-y-5" style={headerH ? ({ "--form-top": `${Math.round(headerH)}px` } as CSSProperties) : undefined}>
      <SectionIndex value={value} />
      <Group id="basics" n="01" title={t.maker.sections.basics}>
        {sel("gatheringType", f.gatheringType, GATHERING_TYPE_OPTIONS, { selectedValue: LEGACY_GATHERING_TYPE_ALIASES[value.gatheringType] ?? value.gatheringType })}
        {sel("recurrenceOption", f.recurrence, RECURRENCE_OPTIONS, { selectedValue: value.recurrenceOption === "none" ? "one_time" : value.recurrenceOption })}
        {txt("title", f.title, { full: true, hint: f.titleHint, required: true, error: value.title.trim().length >= 2 || !showError("title") ? undefined : t.maker.titleError })}
        {txt("hostOrganization", f.hostOrganization, { full: true, required: true, autoComplete: "organization", error: value.hostOrganization.trim().length >= 2 || !showError("hostOrganization") ? undefined : t.maker.hostError })}
        {txt("startsAt", f.startsAt, { type: "datetime-local", required: true, error: value.startsAt || !showError("startsAt") ? undefined : t.maker.eventDateError })}
        {fridayStartWarning && <div className="sm:col-span-2 flex flex-wrap items-center gap-3 text-sm" role="alert">
          <span>{t.maker.fridayWarning}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={moveStartToFriday} data-testid="button-move-card-to-friday">{t.maker.moveToFriday}</button>
        </div>}
        {sel("timezone", f.timezone, Object.fromEntries(Array.from(new Set([value.timezone, ...co.timezones])).map((z) => [z, zoneLabel(z)])))}
        <OptionalFields defaultOpen={hasOptionalValue("endsAt", "secondaryLanguage")}>
          {txt("endsAt", f.endsAt, { type: "datetime-local", error: endOk(value) || !showError("endsAt") ? undefined : t.maker.endsAtError })}
          {approvedLangs.length > 0 && (
            <div>
              <label className="field-label" htmlFor="f-secondaryLanguage">{t.maker.secondLanguage} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label>
              <select
                id="f-secondaryLanguage"
                className="field"
                value={value.secondaryLanguage}
                onChange={(e) => set("secondaryLanguage", e.target.value)}
                data-testid="select-secondaryLanguage"
              >
                <option value="">{t.maker.englishOnly}</option>
                {approvedLangs.map((lang) => (
                  <option key={lang.locale} value={lang.locale}>{lang.label}</option>
                ))}
              </select>
              <p className="field-hint">{t.maker.secondLanguageHint}</p>
            </div>
          )}
        </OptionalFields>
      </Group>
      <Group id="welcome" n="02" title={t.maker.sections.welcome}>
        <fieldset className="sm:col-span-2">
          <legend className="field-label">{f.whoIsWelcome}</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(t.card.who).map(([k, l]) => {
              const on = value.whoIsWelcome.includes(k);
              return (
                <label key={k} className={`chip cursor-pointer py-1.5 px-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[hsl(var(--ink))] ${on ? "bg-[hsl(var(--ink))] text-[hsl(var(--ivory))] border-transparent" : "border-[hsl(var(--rule))]"}`}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => set("whoIsWelcome", on ? value.whoIsWelcome.filter((x) => x !== k) : [...value.whoIsWelcome, k])} data-testid={`checkbox-who-${k}`} />
                  {l}
                </label>
              );
            })}
          </div>
        </fieldset>
        {sel("costType", f.costType, { unknown: t.common.notYetConfirmed, free: t.card.costTypes.free, suggested_donation: t.card.costTypes.suggested_donation, ticketed: t.card.costTypes.ticketed })}
        {sel("registrationType", f.registrationType, { unknown: t.common.notYetConfirmed, none: t.card.regTypes.none, link: t.card.regTypes.link, requests: t.card.regTypes.requests })}
        {txt("registrationUrl", f.registrationUrl, { type: "url", inputMode: "url", autoComplete: "url", required: value.registrationType === "link", error: registrationOk(value) || !showError("registrationUrl") ? undefined : t.maker.registrationUrlError })}
        <OptionalFields defaultOpen={hasOptionalValue("capacityStatus", "costNote", "requestsEnabled", "childrenPolicy", "languages")}>
          {sel("capacityStatus", t.card.capacity, { "": t.card.notSet, space_available: t.card.spaceAvailable, filling_up: t.card.fillingUp, full: t.card.full }, { optional: true })}
          {txt("costNote", f.costNote, { type: "text", inputMode: "text", autoComplete: "off" })}
          <label className="sm:col-span-2 flex min-h-11 items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-[hsl(var(--madder))]" checked={value.requestsEnabled} onChange={(e) => set("requestsEnabled", e.target.checked)} data-testid="checkbox-requests" />
            <span>{f.requestsEnabled} <span className="text-sm text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></span>
          </label>
          {sel("childrenPolicy", f.childrenPolicy, t.maker.childrenOptions, { optional: true })}
          {txt("languages", f.languages)}
        </OptionalFields>
      </Group>
      <Group id="arrive" n="03" title={t.maker.sections.arrive}>
        {txt("arrivalNote", f.arrivalNote, { area: true, hint: f.arrivalNoteHint })}
        {txt("entranceNote", f.entranceNote, { area: true })}
        {txt("comingAloneNote", f.comingAloneNote, { area: true })}
        {txt("foodDietaryNote", f.foodDietaryNote, { hint: f.foodDietaryNoteHint })}
        <OptionalFields defaultOpen={hasOptionalValue("dressNote", "foodSource", "foodVendorName", "foodCertifier")}>
          {txt("dressNote", f.dressNote)}
          {sel("foodSource", t.maker.foodSource, t.maker.foodSourceOptions, { optional: true })}
          {txt("foodVendorName", t.maker.vendorName)}
          {txt("foodCertifier", t.maker.certifier)}
        </OptionalFields>
      </Group>
      <Group id="help" n="04" title={t.maker.sections.help}>
        {txt("welcomeContactRole", f.welcomeContactRole, { full: true, hint: f.welcomeContactHint })}
        <OptionalFields defaultOpen={hasOptionalValue("helpNeeded", "publicContactChannel")}>
          {txt("helpNeeded", t.find.helpNeeded, { full: true })}
          {txt("publicContactChannel", f.publicContactChannel, { full: true, type: "text", inputMode: "text", autoComplete: "off" })}
        </OptionalFields>
      </Group>
      <Group id="access" n="05" title={t.maker.sections.access}>
        <OptionalFields defaultOpen={hasOptionalValue("accessibilityStepFree", "accessibilityRestroom", "accessibilitySeating")}>
          <div className="sm:col-span-2 grid gap-2">
            {access("accessibilityStepFree", f.stepFree)}
            {access("accessibilityRestroom", f.restroom)}
            {access("accessibilitySeating", f.seating)}
          </div>
        </OptionalFields>
      </Group>
      <Group id="logistics" n="06" title={t.maker.sections.logistics}>
        <div>
          <label className="field-label" htmlFor="f-country">{t.find.country}</label>
          <select id="f-country" className="field" value={value.country} onChange={(e) => changeCountry(e.target.value as CardCountry)} data-testid="select-country">
            {(Object.keys(COUNTRY_OPTIONS) as CardCountry[]).map((c) => <option key={c} value={c}>{COUNTRY_OPTIONS[c].name}</option>)}
          </select>
        </div>
        {sel("venueType", t.maker.venueType, { public_venue: t.maker.publicVenue, private_home: t.maker.privateHome })}
        {txt("venueName", f.venueName, { full: true, required: true, error: value.venueName.trim().length >= 2 || !showError("venueName") ? undefined : t.maker.venueError })}
        {value.venueType === "public_venue" && txt("publicAddress", f.publicAddress, { full: true, required: true, autoComplete: "street-address", error: value.publicAddress.trim().length >= 4 || !showError("publicAddress") ? undefined : t.maker.addressError })}
        {value.venueType === "private_home" && <p className="sm:col-span-2 text-sm text-[hsl(var(--muted-foreground))]">{t.maker.privateAddressNote}</p>}
        {txt("city", f.city)}
        {txt("region", co.region)}
        {txt("postalCode", co.postal, { pattern: co.postalPattern, placeholder: co.postalPlaceholder, title: co.postalHint, hint: co.postalHint, autoComplete: "postal-code" })}
        <OptionalFields defaultOpen={hasOptionalValue("parkingTransitNote")}>
          {txt("parkingTransitNote", f.parkingTransitNote, { area: true })}
        </OptionalFields>
      </Group>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">{t.maker.privacyNote}</p>
    </div>
  );
}
