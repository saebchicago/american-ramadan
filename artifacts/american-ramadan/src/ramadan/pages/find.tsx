import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { LocateFixed, Search, MapPin, Share2, SlidersHorizontal, ChevronDown } from "lucide-react";
import {
  useListCards, getListCardsQueryKey, useListOsmPlaces, getListOsmPlacesQueryKey, useGeocodeLocation, getGeocodeLocationQueryKey,
  type ListCardsParams, type WelcomeCard,
} from "@workspace/api-client-react";
import { t } from "@/i18n";
import { GATHERING_TYPE_OPTIONS, R, daysUntilRamadan, fmtShortDate, fmtTime, formatClockTime, typeLabel } from "../lib";
import { Shell, Page, PageHead, TrustBadge, SampleBadge, ErrorState, EmptyState, CardSkeleton, Bone, CapacityBand } from "../components";
import { NearYouInHistory } from "./history";
import { FIND_COUNTRIES, classifyFindQuery, readFindHelp, readFindSearch, saveFindCountry, type FindCountry } from "../find-country";

type Loc = { zip?: string; city?: string; near?: string; label?: string } | null;
const LANGS = ["English", "Arabic", "Spanish", "Urdu", "Somali", "Bengali", "French"];
const SAMPLE_CITIES = [
  { city: "Seattle, WA", country: "US" },
  { city: "Chicago, IL", country: "US" },
  { city: "London", country: "GB" },
] as const;

function ResultCard({ c }: { c: WelcomeCard }) {
  return (
    <li>
      <Link href={R(`/c/${c.slug}`)} className="paper-card block p-5 transition-transform hover:-translate-y-0.5 group" data-testid={`card-result-${c.slug}`}>
        <div className="flex flex-wrap items-center gap-2">
          {c.isDemo ? <SampleBadge /> : <TrustBadge status={c.trustStatus} confirmedAt={c.confirmedAt} />}
          {c.distanceMiles != null && <span className="ms-auto font-mono text-xs" data-testid={`text-distance-${c.slug}`}>{c.distanceMiles.toFixed(1)} {t.common.miles} {t.find.away}</span>}
        </div>
        <p className="kicker mt-3">{typeLabel(c.gatheringType)}</p>
        <h3 data-card-title className="font-display text-2xl font-semibold mt-1 group-hover:text-[hsl(var(--madder))] transition-colors">{c.title}</h3>
        <p className="text-sm text-[hsl(var(--muted-foreground))]">{c.hostOrganization}</p>
        {c.trustStatus === "public_source" && <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">{t.trust.notYetConfirmedByHost}</p>}
        {c.trustStatus === "previous_ramadan" && <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">{t.trust.notCurrentInvitation}</p>}
        <CapacityBand status={c.capacityStatus} className="mt-3" />
        {c.helpNeeded?.trim() && c.trustStatus !== "previous_ramadan" && (
          <p className="mt-3 text-sm" data-testid={`text-help-${c.slug}`}><span className="font-semibold">{t.card.howToHelp}:</span> {c.helpNeeded.trim()}</p>
        )}
        <div className="mt-3 grid sm:grid-cols-2 gap-1 text-sm">
          <p><span className="font-semibold">{fmtShortDate(c.startsAt, c.timezone)}</span> {fmtTime(c.startsAt, c.timezone)}</p>
          <p className="flex gap-1"><MapPin size={14} className="mt-0.5 shrink-0" aria-hidden />{c.venueName}{c.city ? `, ${c.city}` : ""}</p>
        </div>
        {c.iftarTime && <p className="mt-3 text-sm bg-[hsl(var(--neutral-accent-wash))] rounded px-3 py-2"><span className="font-semibold">{t.ramadan.iftarTitle} {formatClockTime(c.iftarTime.maghribTime)}</span></p>}
      </Link>
      {c.trustStatus === "public_source" && c.publicSourceUrl && /^https?:\/\//i.test(c.publicSourceUrl) && (
        <a className="mt-2 inline-block text-sm underline underline-offset-4" href={c.publicSourceUrl} target="_blank" rel="noopener noreferrer">
          {t.trust.organizerAnnouncement}
        </a>
      )}
    </li>
  );
}

function OsmSection({ loc, expanded }: { loc: Loc; expanded: boolean }) {
  const params = loc ?? {};
  const q = useListOsmPlaces(params, { query: { enabled: !!loc && expanded, queryKey: getListOsmPlacesQueryKey(params) } });
  const shareMaker = `${window.location.origin}${R("/create")}`;
  return (
    <div>
      <p className="text-sm mt-1 text-[hsl(var(--muted-foreground))]">{t.trust.osmLabel}</p>
      {!loc ? <p className="py-6 text-[hsl(var(--muted-foreground))]">{t.find.osmPrompt}</p> : q.isLoading ? <div className="py-4 space-y-3"><Bone className="h-12" /><Bone className="h-12" /></div> : q.isError ? <div className="mt-4"><ErrorState onRetry={() => q.refetch()} /></div> : !q.data?.places.length ? <p className="py-6 text-[hsl(var(--muted-foreground))]">{t.find.osmEmpty}</p> : (
        <>
          <ul>
            {q.data.places.map((p) => (
              <li key={p.osmId} className="py-4 border-b border-[hsl(var(--rule))] grid sm:grid-cols-[1fr_auto] gap-2 items-center" data-testid={`item-osm-${p.osmId}`}>
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-sm text-[hsl(var(--muted-foreground))]">{p.address}{p.distanceMiles != null ? ` · ${p.distanceMiles.toFixed(1)} ${t.common.miles}` : ""}</p>
                  <p className="mt-1"><TrustBadge status={p.trustStatus} /></p>
                  <p className="text-xs mt-1 text-[hsl(var(--muted-foreground))]">{t.trust.osmLabel}</p>
                </div>
                <a className="btn btn-outline btn-sm" data-testid={`link-osm-share-${p.osmId}`}
                  href={`mailto:?subject=${encodeURIComponent(t.trust.osmShareSubject(p.name))}&body=${encodeURIComponent(shareMaker)}`}
                  onClick={(e) => { if (navigator.share) { e.preventDefault(); navigator.share({ title: t.maker.kicker, url: shareMaker }).catch(() => undefined); } }}>
                  <Share2 size={14} aria-hidden />{t.trust.osmShare}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs mt-3 text-[hsl(var(--muted-foreground))]">{q.data.attribution}</p>
        </>
      )}
    </div>
  );
}

export default function FindPage() {
  // A shared link such as /find?city=London opens with that city searched.
  const [initialSearch] = useState(() => typeof window === "undefined" ? { city: "", country: "US" as FindCountry } : readFindSearch(window.location.search));
  const [text, setText] = useState(initialSearch.city);
  const [loc, setLoc] = useState<Loc>(initialSearch.city && initialSearch.country === "US" ? { city: initialSearch.city } : null);
  const [country, setCountry] = useState<FindCountry>(initialSearch.country);
  const [resolving, setResolving] = useState(false);
  const searchSeq = useRef(0);
  const [geoState, setGeoState] = useState<"idle" | "locating" | "denied">("idle");
  const [initialHelp] = useState(() => typeof window !== "undefined" && readFindHelp(window.location.search));
  const [historyOpen, setHistoryOpen] = useState(false);
  const [placesOpen, setPlacesOpen] = useState(false);
  const [f, setF] = useState<{ from: string; to: string; type: string; newcomers: boolean; all_faiths: boolean; free: boolean; no_registration: boolean; step_free: boolean; language: string; trust_status: "" | "public_source" | "previous_ramadan"; help_needed: boolean }>({ from: "", to: "", type: "", newcomers: false, all_faiths: false, free: false, no_registration: false, step_free: false, language: "", trust_status: "", help_needed: initialHelp });
  const [showFilters, setShowFilters] = useState(initialHelp);

  const params = useMemo<ListCardsParams>(() => {
    const { label: _label, ...place } = loc ?? {};
    const p: ListCardsParams = { ...place };
    if (f.from) p.from = f.from;
    if (f.to) p.to = f.to;
    if (f.type) p.type = f.type;
    if (f.language) p.language = f.language;
    if (f.trust_status) p.trust_status = f.trust_status;
    if (f.help_needed) p.help_needed = true;
    (["newcomers", "all_faiths", "free", "no_registration", "step_free"] as const).forEach((k) => { if (f[k]) p[k] = true; });
    return p;
  }, [loc, f]);
  const q = useListCards(params, { query: { queryKey: getListCardsQueryKey(params) } });
  const pastParams = useMemo<ListCardsParams>(() => ({ ...(({ label: _l, ...rest }) => rest)(loc ?? {}), trust_status: "previous_ramadan" }), [loc]);
  const past = useListCards(pastParams, { query: { queryKey: getListCardsQueryKey(pastParams), enabled: f.trust_status !== "previous_ramadan" && !f.help_needed } });
  const geoParams = { zip: loc?.zip };
  const geo = useGeocodeLocation(geoParams, { query: { enabled: !!loc?.zip, queryKey: getGeocodeLocationQueryKey(geoParams) } });
  const center = loc?.label ?? q.data?.searchCenter?.label ?? geo.data?.label;

  const searchForText = useCallback((raw: string, selectedCountry: FindCountry, writeUrl = true) => {
    const seq = ++searchSeq.current;
    const query = classifyFindQuery(raw, selectedCountry);
    if (writeUrl) {
      const url = new URL(window.location.href);
      if (raw.trim()) {
        url.searchParams.set("city", raw.trim().slice(0, 80));
        url.searchParams.set("country", selectedCountry);
      } else {
        url.searchParams.delete("city");
        url.searchParams.delete("country");
      }
      window.history.replaceState(window.history.state, "", url.toString());
    }
    if (query.kind === "none") { setResolving(false); return setLoc(null); }
    if (query.kind === "zip") { setResolving(false); return setLoc({ zip: query.zip }); }
    if (query.kind === "city") { setResolving(false); return setLoc({ city: query.city }); }
    setResolving(true);
    fetch(query.url)
      .then((res) => (res.ok ? (res.json() as Promise<{ lat: number; lon: number; label?: string }>) : null))
      .then((g) => {
        if (seq !== searchSeq.current) return;
        setLoc(g && Number.isFinite(g.lat) && Number.isFinite(g.lon) ? { near: `${g.lat.toFixed(4)},${g.lon.toFixed(4)}`, label: g.label } : query.fallback);
      })
      .catch(() => { if (seq === searchSeq.current) setLoc(query.fallback); })
      .finally(() => { if (seq === searchSeq.current) setResolving(false); });
  }, []);
  useEffect(() => {
    if (initialSearch.city && initialSearch.country !== "US") {
      searchForText(initialSearch.city, initialSearch.country, false);
    }
  }, [initialSearch.city, initialSearch.country, searchForText]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    searchForText(text, country);
  };
  const changeCountry = (next: FindCountry) => {
    setCountry(next);
    saveFindCountry(next);
    const url = new URL(window.location.href);
    if (text.trim()) {
      url.searchParams.set("city", text.trim().slice(0, 80));
    }
    url.searchParams.set("country", next);
    window.history.replaceState(window.history.state, "", url.toString());
  };
  const locate = () => {
    if (!navigator.geolocation) return setGeoState("denied");
    setGeoState("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        searchSeq.current++;
        setResolving(false);
        setGeoState("idle");
        setText("");
        setLoc({ near: `${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}` });
        const url = new URL(window.location.href);
        url.searchParams.delete("city");
        url.searchParams.delete("country");
        window.history.replaceState(window.history.state, "", url.toString());
      },
      () => setGeoState("denied"),
      { timeout: 10000 },
    );
  };
  const toggles: [keyof typeof f, string][] = [["newcomers", t.find.newcomers], ["all_faiths", t.find.allFaiths], ["free", t.find.free], ["no_registration", t.find.noRegistration], ["step_free", t.find.stepFree]];
  const activeCount = Object.values(f).filter(Boolean).length;

  return (
    <Shell>
      <Page>
        <PageHead kicker={t.find.kicker} title={t.find.title} lede={t.find.lede} />
        <form onSubmit={submit} className="mt-5 flex flex-col sm:flex-row gap-2" role="search">
          <div className="sm:w-44 sm:shrink-0">
            <label htmlFor="find-country" className="field-label">{t.find.country}</label>
            <select id="find-country" className="field h-11" value={country} onChange={(e) => changeCountry(e.target.value as FindCountry)} data-testid="select-country">
              {FIND_COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label htmlFor="q" className="field-label">{t.find.searchLabel}</label>
            <div className="relative">
              <Search size={18} className="absolute start-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))] pointer-events-none" aria-hidden />
              <input id="q" type="search" inputMode="search" autoComplete="off" className="field !ps-10 h-12" placeholder={t.find.searchPlaceholder} value={text} onChange={(e) => setText(e.target.value)} data-testid="input-search" />
            </div>
          </div>
          <button className="btn btn-primary h-12" disabled={resolving} data-testid="button-search">{t.find.search}</button>
          <button type="button" className="btn btn-outline h-12" onClick={locate} disabled={geoState === "locating"} data-testid="button-use-location">
            <LocateFixed size={17} aria-hidden />{geoState === "locating" ? t.find.locating : t.find.useLocation}
          </button>
        </form>
        {geoState === "denied" && <p role="alert" className="text-sm mt-2 text-[hsl(var(--destructive))]">{t.find.locationDenied}</p>}
        {(!loc || geoState === "denied") && (
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={t.find.tryCityLabel}>
            {SAMPLE_CITIES.map(({ city, country: cityCountry }) => (
              <button
                key={city}
                type="button"
                className="chip cursor-pointer min-h-11 border-[hsl(var(--rule))] px-3 hover:bg-[hsl(var(--paper))]"
                onClick={() => {
                  setText(city);
                  setCountry(cityCountry);
                  saveFindCountry(cityCountry);
                  searchForText(city, cityCountry);
                }}
                data-testid={`button-sample-city-${city.split(",")[0].toLowerCase().replaceAll(" ", "-")}`}
              >
                {t.find.tryCity(city)}
              </button>
            ))}
          </div>
        )}

        <div className="mt-4">
          <button className="btn btn-ghost btn-sm !min-h-11" aria-expanded={showFilters} aria-controls="filters" onClick={() => setShowFilters((s) => !s)} data-testid="button-toggle-filters">
            <SlidersHorizontal size={15} aria-hidden />{t.find.filters}{activeCount ? ` (${activeCount})` : ""}
          </button>
          {activeCount > 0 && <button className="btn btn-ghost btn-sm !min-h-11" onClick={() => setF({ from: "", to: "", type: "", newcomers: false, all_faiths: false, free: false, no_registration: false, step_free: false, language: "", trust_status: "", help_needed: false })} data-testid="button-clear-filters">{t.find.clear}</button>}
        </div>
        {showFilters && (
          <div id="filters" className="paper-card p-5 mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 reveal">
            <div><label className="field-label" htmlFor="from">{t.find.from} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label><input id="from" type="date" className="field" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} data-testid="input-from" /></div>
            <div><label className="field-label" htmlFor="to">{t.find.to} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label><input id="to" type="date" className="field" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} data-testid="input-to" /></div>
            <div><label className="field-label" htmlFor="type">{t.find.type} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label>
              <select id="type" className="field" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} data-testid="select-type"><option value="">{t.find.anyType}</option>{Object.entries(GATHERING_TYPE_OPTIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
            <div><label className="field-label" htmlFor="lang">{t.find.language} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label>
              <select id="lang" className="field" value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })} data-testid="select-language"><option value="">{t.find.anyLanguage}</option>{LANGS.map((l) => <option key={l} value={l}>{t.find.languageNames[l] ?? l}</option>)}</select></div>
            <div><label className="field-label" htmlFor="trust-status">{t.find.trustStatus} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label>
              <select id="trust-status" className="field" value={f.trust_status} onChange={(e) => setF({ ...f, trust_status: e.target.value as typeof f.trust_status })} data-testid="select-trust-status">
                <option value="">{t.find.anyStatus}</option>
                <option value="public_source">{t.find.publicSource}</option>
                <option value="previous_ramadan">{t.find.previousRamadan}</option>
              </select>
            </div>
            <fieldset className="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-2">
              <legend className="sr-only">{t.find.filters}</legend>
              {toggles.map(([k, l]) => (
                <label key={k} className={`chip cursor-pointer min-h-11 px-3 transition-colors ${f[k] ? "bg-[hsl(var(--ink))] text-[hsl(var(--ivory))] border-transparent" : "border-[hsl(var(--rule))]"}`}>
                  <input type="checkbox" className="sr-only" checked={!!f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} data-testid={`checkbox-filter-${k}`} />{l}
                </label>
              ))}
            </fieldset>
            <fieldset className="sm:col-span-2 lg:col-span-4">
              <legend className="field-label">{t.find.whereCanIHelp}</legend>
              <label className={`chip cursor-pointer min-h-11 px-3 transition-colors ${f.help_needed ? "bg-[hsl(var(--ink))] text-[hsl(var(--ivory))] border-transparent" : "border-[hsl(var(--rule))]"}`}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={f.help_needed}
                  onChange={(event) => setF({ ...f, help_needed: event.target.checked })}
                  data-testid="checkbox-filter-help-needed"
                />
                {t.find.waysToHelp}
              </label>
            </fieldset>
          </div>
        )}

        <div className="mt-6" aria-live="polite">
          {resolving || q.isLoading ? <div className="grid md:grid-cols-2 gap-4"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div> : q.isError ? <ErrorState onRetry={() => q.refetch()} /> : (
            <>
              <p className="kicker mb-2" data-testid="text-result-count">{t.find.results(q.data?.total ?? 0)}{center ? ` ${t.find.near} ${center}` : ""}</p>
              {daysUntilRamadan() > 1 && <p className="mb-4 text-sm text-[hsl(var(--muted-foreground))]" data-testid="text-find-season">{t.find.early(daysUntilRamadan())}</p>}
              {!q.data?.cards.length ? (
                <EmptyState title={(q.data as { unresolvedLocation?: boolean } | undefined)?.unresolvedLocation ? t.find.zipUnresolved : center && activeCount === 0 ? t.find.emptyNearTitle(center) : t.find.emptyTitle} body={center && activeCount === 0 && past.data?.cards.length && !(q.data as { unresolvedLocation?: boolean } | undefined)?.unresolvedLocation ? t.find.emptyNearBody : t.find.emptyBody}>{activeCount > 0 && <button type="button" className="btn btn-ink" onClick={() => setF({ from: "", to: "", type: "", newcomers: false, all_faiths: false, free: false, no_registration: false, step_free: false, language: "", trust_status: "", help_needed: false })} data-testid="button-empty-clear-filters">{t.find.clear}</button>}<Link href={R("/create")} className="btn btn-primary" data-testid="link-empty-create">{t.home.ctaCreate}</Link><Link href={R("/map")} className="btn btn-outline" data-testid="link-empty-map">{t.find.emptyMap}</Link></EmptyState>
              ) : <ul className="grid md:grid-cols-2 gap-4">{q.data.cards.map((c) => <ResultCard key={c.id} c={c} />)}</ul>}
            </>
          )}
        </div>
        {f.trust_status !== "previous_ramadan" && !f.help_needed && !!past.data?.cards.length && (
          <section className="mt-10" aria-labelledby="last-ramadan" data-testid="section-last-ramadan">
            <h2 id="last-ramadan" className="font-display text-2xl font-semibold">{t.find.lastRamadanTitle}</h2>
            <p className="mt-1 mb-4 text-sm text-[hsl(var(--muted-foreground))]">{t.find.lastRamadanBody} <Link href={R("/map")} className="link-u" data-testid="link-find-to-map">{t.find.mapLink}</Link></p>
            <ul className="grid md:grid-cols-2 gap-4">{past.data.cards.map((c) => <ResultCard key={c.id} c={c} />)}</ul>
          </section>
        )}
        <p className="mt-6 text-sm"><Link href={R("/methods")} className="link-u !inline-flex !min-h-11 items-center text-[hsl(var(--muted-foreground))]" data-testid="link-trust-labels">{t.trust.whatLabelsMean}</Link></p>
        <div className="mt-8 space-y-2">
          <details
            className="paper-card group"
            data-testid="section-find-history"
            onToggle={(event) => setHistoryOpen(event.currentTarget.open)}
          >
            <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
              {t.learn.items.history.title}
              <ChevronDown size={17} className="ms-auto shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="border-t border-[hsl(var(--rule))] px-4 py-4 sm:px-5">
              <NearYouInHistory
                zip={loc?.zip}
                place={loc?.city}
                country={country}
                lat={q.data?.searchCenter?.lat}
                lon={q.data?.searchCenter?.lon}
                enabled={historyOpen}
                embedded
              />
            </div>
          </details>
          <details
            className="paper-card group"
            data-testid="section-find-places"
            onToggle={(event) => setPlacesOpen(event.currentTarget.open)}
          >
            <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
              {t.find.osmTitle}
              <ChevronDown size={17} className="ms-auto shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="border-t border-[hsl(var(--rule))] px-4 py-4 sm:px-5">
              <OsmSection loc={loc} expanded={placesOpen} />
            </div>
          </details>
        </div>
      </Page>
    </Shell>
  );
}
