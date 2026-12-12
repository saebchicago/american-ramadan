import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Shell, Page, PageHead } from "../components";
import { R } from "../lib";
import { MILESTONES } from "../milestones";
import { TRADITIONS } from "../traditions";
import { ATLAS_REGIONS, COUNTRIES, JERUSALEM, type AtlasRegion } from "../atlasMeta";
import { THEMES, pinsWithTheme, type ThemeKey } from "../related";
import { STORIES, STORY_KEYS, type StoryKey } from "../stories";
import { t } from "@/i18n";
import { DotWorld, Legend } from "../viz";

type Filter = "all" | "customs" | "history" | "interfaith";

type Entry = {
  id: string;
  kind: "custom" | "history";
  title: string;
  place: string;
  year: number | null;
  line: string;
  depth: string | null;
  interfaith: boolean;
  beforeRamadan: boolean;
  approximate: boolean;
  links: { label: string; url: string }[];
  country: string;
  region: AtlasRegion;
};

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function where(code: string | undefined) {
  if (code && COUNTRIES[code]) return COUNTRIES[code];
  return code ? { name: code, region: "Americas" as AtlasRegion } : JERUSALEM;
}

const ENTRIES: Entry[] = [
  ...TRADITIONS.map((tr): Entry => {
    const w = where(tr.country);
    return {
      id: tr.id,
      kind: "custom",
      title: tr.name,
      place: tr.place,
      year: null,
      line: tr.line,
      depth: tr.depth,
      interfaith: false,
      beforeRamadan: !!tr.beforeRamadan,
      approximate: tr.approximate,
      links: [
        ...(tr.scholarUrl ? [{ label: `${t.map.reference}: ${tr.scholarCitation ?? hostOf(tr.scholarUrl)}`, url: tr.scholarUrl }] : []),
        // When the reference is the same page as the read-more link, list it once.
        ...(tr.scholarUrl === tr.readUrl ? [] : [{ label: `${t.map.readMore}: ${hostOf(tr.readUrl)}`, url: tr.readUrl }]),
        ...(tr.alsoUrls ?? []).map((url) => ({ label: `${t.map.alsoFrom}: ${hostOf(url)}`, url })),
      ],
      country: w.name,
      region: w.region,
    };
  }),
  ...MILESTONES.map((m): Entry => {
    const w = where(m.country);
    return {
      id: m.id,
      kind: "history",
      title: m.title,
      place: m.place,
      year: m.year,
      line: m.caption,
      depth: m.whyItMatters,
      interfaith: !!m.interfaith,
      beforeRamadan: false,
      approximate: m.approximate,
      links: [
        { label: `${t.map.source}: ${m.sourceTitle}`, url: m.sourceUrl },
        ...(m.alsoUrls ?? []).map((url) => ({ label: `${t.map.alsoFrom}: ${hostOf(url)}`, url })),
      ],
      country: w.name,
      region: w.region,
    };
  }),
];

const COUNTRY_COUNT = new Set(ENTRIES.map((e) => e.country)).size;

function matches(e: Entry, filter: Filter, q: string): boolean {
  if (filter === "customs" && e.kind !== "custom") return false;
  if (filter === "history" && e.kind !== "history") return false;
  if (filter === "interfaith" && !e.interfaith) return false;
  if (!q) return true;
  const hay = `${e.title} ${e.place} ${e.country} ${e.line} ${e.depth ?? ""} ${e.year ?? ""}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

type Scope = { label: string; ids: Set<string>; story?: StoryKey } | null;

const storyScope = (key: StoryKey): Scope => ({ label: t.atlas.paths.items[key].title, ids: new Set<string>(STORIES[key]), story: key });

// ?theme=<key>, ?story=<key> or ?country=<ISO code> (JER for Jerusalem) narrows the Atlas; map popups link here.
function scopeFromUrl(): Scope {
  const params = new URLSearchParams(window.location.search);
  const story = params.get("story");
  if (story && Object.prototype.hasOwnProperty.call(STORIES, story)) return storyScope(story as StoryKey);
  const theme = params.get("theme");
  if (theme && Object.prototype.hasOwnProperty.call(THEMES, theme)) {
    const key = theme as ThemeKey;
    return { label: t.map.themes[key], ids: new Set(pinsWithTheme(key).map((p) => p.id)) };
  }
  const code = params.get("country");
  if (code) {
    const name = code === "JER" ? JERUSALEM.name : COUNTRIES[code]?.name;
    if (name) return { label: name, ids: new Set(ENTRIES.filter((e) => e.country === name).map((e) => e.id)) };
  }
  return null;
}

function EntryItem({ e, open }: { e: Entry; open: boolean | undefined }) {
  const tag = e.kind === "history" ? String(e.year) : e.beforeRamadan ? t.map.beforeRamadan : t.atlas.custom;
  return (
    <li className="border-s-2 border-[hsl(var(--rule))] ps-4" data-testid={`atlas-${e.id}`}>
      <details open={open}>
        <summary className="cursor-pointer leading-6">
          <span className="text-xs uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
            {tag}
            {e.interfaith ? ` · ${t.map.interfaith}` : ""} · {e.place}
          </span>
          <br />
          <span className="font-semibold">{e.title}.</span> {e.line}
        </summary>
        <div className="mt-2 space-y-1 text-sm leading-6">
          {e.depth ? <p>{e.depth}</p> : null}
          {e.links.map((l) => (
            <p key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="link-u">
                {l.label}
              </a>
            </p>
          ))}
          <p>
            <Link href={`${R("/map")}?pin=${e.id}`} className="link-u">
              {t.atlas.showOnMap}
            </Link>
            {e.approximate ? <span className="text-[hsl(var(--muted-foreground))]"> ({t.map.approximate})</span> : null}
          </p>
        </div>
      </details>
    </li>
  );
}

export default function AtlasPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [openAll, setOpenAll] = useState<boolean | undefined>(undefined);
  const [openKey, setOpenKey] = useState(0);
  const [spot, setSpot] = useState(() => Math.floor(Math.random() * ENTRIES.length));
  const [scope, setScope] = useState<Scope>(() => scopeFromUrl());
  useEffect(() => {
    if (!scope?.story) return;
    const heading = document.getElementById("path-question");
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  }, [scope]);
  const clearScope = () => {
    setScope(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("theme");
    url.searchParams.delete("story");
    url.searchParams.delete("country");
    window.history.replaceState(null, "", url.toString());
  };

  const openStory = (key: StoryKey) => {
    setScope(storyScope(key));
    setFilter("all");
    setQ("");
    const url = new URL(window.location.href);
    url.searchParams.delete("theme");
    url.searchParams.delete("country");
    url.searchParams.set("story", key);
    window.history.replaceState(null, "", url.toString());
  };

  const visible = useMemo(
    () => ENTRIES.filter((e) => (!scope || scope.ids.has(e.id)) && matches(e, filter, q.trim())),
    [filter, q, scope],
  );
  const byRegion = useMemo(() => {
    const out = new Map<AtlasRegion, Map<string, Entry[]>>();
    for (const r of ATLAS_REGIONS) out.set(r, new Map());
    for (const e of visible) {
      const countries = out.get(e.region)!;
      if (!countries.has(e.country)) countries.set(e.country, []);
      countries.get(e.country)!.push(e);
    }
    for (const countries of out.values())
      for (const list of countries.values()) list.sort((a, b) => (a.year ?? 0) - (b.year ?? 0) || a.title.localeCompare(b.title));
    return out;
  }, [visible]);

  const s = ENTRIES[spot];
  // Regions start collapsed and their entries are not rendered until opened, which keeps the
  // page light on phones. A search, filter or scope opens every region that has a match.
  const narrowed = q.trim() !== "" || filter !== "all" || scope !== null;
  const [regionOpen, setRegionOpen] = useState<Partial<Record<AtlasRegion, boolean>>>({});
  // A new search, filter or scope starts fresh, so a region closed earlier cannot hide a match.
  useEffect(() => setRegionOpen({}), [q, filter, scope]);
  const setAll = (v: boolean) => {
    setOpenAll(v);
    setRegionOpen(Object.fromEntries(ATLAS_REGIONS.map((r) => [r, v])));
    setOpenKey((k) => k + 1);
  };
  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: t.atlas.filters.all },
    { key: "customs", label: t.atlas.filters.customs },
    { key: "history", label: t.atlas.filters.history },
    { key: "interfaith", label: t.atlas.filters.interfaith },
  ];

  return (
    <Shell>
      <Page>
        <PageHead
          kicker={t.atlas.kicker}
          title={t.atlas.title}
          lede={t.atlas.lede(TRADITIONS.length, MILESTONES.length, COUNTRY_COUNT)}
        />

        <section className="paper-card mb-4 p-4 sm:p-5" aria-labelledby="atlas-glance" data-testid="atlas-at-a-glance">
          <h2 id="atlas-glance" className="font-display text-lg font-semibold">{t.numbers.reachTitle}</h2>
          <DotWorld className="mt-3" />
          <div className="mt-3"><Legend /></div>
          <p className="mt-3 text-sm"><Link href={R("/numbers")} className="link-u font-medium">{t.numbers.more}</Link></p>
        </section>

        <section className="paper-card p-5 mt-2" aria-label={t.atlas.spotlight}>
          <p className="text-xs uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
            {t.atlas.spotlight} · {s.kind === "history" ? s.year : t.atlas.custom} · {s.place}
          </p>
          <p className="mt-1 font-display text-lg font-semibold">{s.title}</p>
          <p className="mt-1 leading-7">{s.line}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline btn-sm !min-h-11" onClick={() => setSpot((i) => (i + 1 + Math.floor(Math.random() * (ENTRIES.length - 1))) % ENTRIES.length)} data-testid="atlas-another">
              {t.atlas.another}
            </button>
            <Link href={`${R("/map")}?pin=${s.id}`} className="btn btn-outline btn-sm !min-h-11">
              {t.atlas.showOnMap}
            </Link>
          </div>
        </section>

        <section className="mt-8" aria-labelledby="atlas-paths-title" data-testid="reading-paths">
          <h2 id="atlas-paths-title" className="font-display text-xl font-semibold">{t.atlas.paths.title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">{t.atlas.paths.lede}</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {STORY_KEYS.map((key) => (
              <li key={key}>
                <button
                  type="button"
                  className="paper-card flex h-full w-full flex-col gap-1 p-4 text-start transition-shadow hover:shadow-md"
                  aria-pressed={scope?.story === key}
                  onClick={() => openStory(key)}
                  data-testid={`reading-path-${key}`}
                >
                  <span className="font-display text-lg font-semibold">{t.atlas.paths.items[key].title}</span>
                  <span className="text-sm leading-6">{t.atlas.paths.items[key].question}</span>
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">{t.atlas.paths.count(STORIES[key].length)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <div id="atlas-results" className="mt-6 flex flex-col gap-3 scroll-mt-24">
          {scope?.story && (
            <h2 id="path-question" tabIndex={-1} className="scroll-mt-24 max-w-2xl font-display text-xl font-semibold">
              {t.atlas.paths.items[scope.story].question}
            </h2>
          )}
          <div className="flex flex-wrap gap-2" role="group" aria-label={t.atlas.filterLabel}>
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                className={`btn btn-sm !min-h-11 ${filter === f.key ? "btn-ink" : "btn-outline"}`}
                onClick={() => setFilter(f.key)}
                data-testid={`atlas-filter-${f.key}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="atlas-search">{t.atlas.searchLabel}</label>
            <input
              id="atlas-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.atlas.searchPlaceholder}
              className="field flex-1 min-w-[12rem]"
              data-testid="atlas-search"
            />
            <button type="button" className="btn btn-outline btn-sm !min-h-11" onClick={() => setAll(true)}>{t.atlas.expandAll}</button>
            <button type="button" className="btn btn-outline btn-sm !min-h-11" onClick={() => setAll(false)}>{t.atlas.collapseAll}</button>
          </div>
          {scope ? (
            <p className="flex flex-wrap items-center gap-2 text-sm" data-testid="atlas-scope">
              <span className="chip py-1 px-3">
                {t.atlas.filteredBy}: {scope.label}
              </span>
              <button type="button" className="link-u" onClick={clearScope} data-testid="atlas-scope-clear">
                {t.atlas.clearFilter}
              </button>
            </p>
          ) : null}
          {scope?.story && t.atlas.paths.card[scope.story] ? (
            <p className="max-w-2xl text-sm leading-6" data-testid="path-card-note">
              <span className="font-semibold">{t.atlas.paths.cardLead}</span> {t.atlas.paths.card[scope.story]}{" "}
              <Link href={R("/create")} className="link-u">{t.atlas.paths.cardCta}</Link>
            </p>
          ) : null}
          <p className="text-sm text-[hsl(var(--muted-foreground))]" aria-live="polite">{t.atlas.showing(visible.length)}</p>
        </div>

        {ATLAS_REGIONS.map((region) => {
          const countries = byRegion.get(region)!;
          if (!countries.size) return null;
          const n = [...countries.values()].reduce((a, l) => a + l.length, 0);
          const isOpen = regionOpen[region] ?? narrowed;
          return (
            <details
              key={`${region}-${openKey}`}
              open={isOpen}
              onToggle={(ev) => {
                const next = ev.currentTarget.open;
                if (next !== isOpen) setRegionOpen((m) => ({ ...m, [region]: next }));
              }}
              className="mt-8"
              data-testid={`atlas-region-${region}`}
            >
              <summary className="cursor-pointer font-display text-xl">
                {region} <span className="text-sm text-[hsl(var(--muted-foreground))]">({n})</span>
              </summary>
              {isOpen && [...countries.keys()].sort((a, b) => a.localeCompare(b)).map((country) => (
                <section key={country} className="mt-4" aria-label={country}>
                  <h2 className="text-sm font-semibold uppercase tracking-wide font-sans">{country}</h2>
                  <ul className="mt-2 space-y-3">
                    {countries.get(country)!.map((e) => (
                      <EntryItem key={`${e.id}-${openKey}`} e={e} open={openAll} />
                    ))}
                  </ul>
                </section>
              ))}
            </details>
          );
        })}

        {visible.length === 0 ? <p className="mt-8">{t.atlas.none}</p> : null}

        <p className="mt-10 text-sm text-[hsl(var(--muted-foreground))]">
          {t.atlas.note}{" "}
          <Link href={R("/roots")} className="link-u">{t.roots.navLabel}</Link>
          {" · "}
          <Link href={`${R("/map")}?region=world`} className="link-u">{t.roots.mapLink}</Link>
        </p>
      </Page>
    </Shell>
  );
}
