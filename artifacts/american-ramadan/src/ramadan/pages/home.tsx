import { lazy, Suspense } from "react";
import { Link } from "wouter";
import { ArrowRight, ExternalLink, Plus } from "lucide-react";
import { t } from "@/i18n";
import { R, RAMADAN_2027_START, daysUntilRamadan } from "../lib";
import { moonPhase } from "../moon";
import { STORIES, STORY_KEYS } from "../stories";
import { Shell, Page, Kicker } from "../components";

// The dot map reads all records, so it loads after the first paint and never delays the two main actions.
// If the chunk cannot load, the strip is skipped and the rest of the page stands.
const ReachStrip = lazy(() => import("../viz").catch(() => ({ default: (() => null) as unknown as typeof import("../viz").default })));


/** Ramadan lasts 29 or 30 days; after that the countdown line is hidden rather than left at "has begun". */
function ramadan2027Over(): boolean {
  return Date.now() > RAMADAN_2027_START.getTime() + 30 * 86_400_000;
}

// One lunar year is about 354 days, so the ring fills as the month comes back around.
const LUNAR_YEAR_DAYS = 354;

/** The days left, inside a ring that fills as Ramadan nears. Decorative: the sentence beside it carries the same number. */
function CountdownRing({ days }: { days: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const done = Math.min(1, Math.max(0, 1 - days / LUNAR_YEAR_DAYS));
  return (
    <svg viewBox="0 0 64 64" width={64} height={64} aria-hidden className="shrink-0" data-testid="countdown-ring">
      <circle cx={32} cy={32} r={r} fill="none" stroke="hsl(var(--rule))" strokeOpacity={0.3} strokeWidth={5} />
      <circle cx={32} cy={32} r={r} fill="none" stroke="hsl(var(--madder))" strokeWidth={5} strokeLinecap="round" strokeDasharray={`${c * done} ${c}`} transform="rotate(-90 32 32)" />
      <text x={32} y={31} textAnchor="middle" dominantBaseline="central" className="font-display" fontSize={days > 99 ? 18 : 22} fontWeight={600} fill="currentColor">{days}</text>
    </svg>
  );
}

/** Tonight's moon, drawn from the mean lunar cycle. Decorative: the caption beside it says the phase in words. */
function Moon({ fraction, size = 72 }: { fraction: number; size?: number }) {
  const r = 30;
  const waxing = fraction < 0.5;
  // Terminator is half an ellipse whose width shrinks to zero at the quarters.
  const k = Math.cos(2 * Math.PI * fraction);
  const rx = Math.abs(k) * r;
  const outerSweep = waxing ? 1 : 0;
  const gibbous = k < 0;
  const innerSweep = gibbous ? outerSweep : 1 - outerSweep;
  const d = `M 32 ${32 - r} A ${r} ${r} 0 0 ${outerSweep} 32 ${32 + r} A ${rx} ${r} 0 0 ${innerSweep} 32 ${32 - r} Z`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className="shrink-0" data-testid="moon-tonight">
      <circle cx={32} cy={32} r={r} fill="hsl(var(--ivory))" fillOpacity={0.12} />
      <path d={d} fill="hsl(var(--ivory))" />
    </svg>
  );
}

export default function HomePage() {
  const days = daysUntilRamadan();
  const moon = moonPhase();
  const over = ramadan2027Over();
  return (
    <Shell>
      <section className="relative overflow-hidden">
        <Page className="!py-5 sm:!py-4 lg:!py-3">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-center lg:gap-10">
          <div className="min-w-0">
            <h1
              className="home-headline font-display text-[2.25rem] leading-[1.05] sm:text-6xl font-semibold text-balance reveal reveal-1"
              data-testid="text-headline"
            >
              {t.home.headline}
            </h1>
            <p className="mt-3 text-[15px] leading-6 text-[hsl(var(--muted-foreground))] max-w-2xl reveal reveal-2">
              {t.home.lede}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 reveal reveal-4">
              <Link href={R("/find")} className="btn btn-primary min-h-16 w-full flex-col !items-start gap-0.5 px-5 py-3 text-start" data-testid="link-cta-find">
                <span className="flex items-center gap-2 text-base">{t.home.ctaFind} <ArrowRight size={18} aria-hidden className="rtl:-scale-x-100" /></span>
                <span className="text-[13px] font-normal opacity-90">{t.home.ctaFindSub}</span>
              </Link>
              <Link href={R("/create")} className="btn btn-outline min-h-16 w-full flex-col !items-start gap-0.5 px-5 py-3 text-start" data-testid="link-cta-create">
                <span className="flex items-center gap-2 text-base"><Plus size={18} aria-hidden /> {t.home.ctaCreate}</span>
                <span className="text-[13px] font-normal text-[hsl(var(--muted-foreground))]">{t.home.ctaCreateSub}</span>
              </Link>
            </div>
            <p className="mt-2 flex flex-col items-start text-sm sm:flex-row sm:items-center reveal reveal-4">
              <Link href={R("/map")} className="link-u !inline-flex !min-h-11 items-center font-medium" data-testid="link-cta-map">{t.home.ctaMap}</Link>
              <span aria-hidden className="hidden px-2 text-[hsl(var(--muted-foreground))] sm:inline">·</span>
              <Link href={R("/map") + "#spotlight"} className="link-u !inline-flex !min-h-11 items-center font-medium" data-testid="link-home-spotlight">{t.home.spotlightTeaser}</Link>
            </p>
          </div>
          <div className="min-w-0 overflow-hidden rounded-xl border border-[hsl(var(--rule)/.45)] bg-[hsl(var(--ivory))] reveal reveal-3">
            {!over && (
              <div className="flex items-center gap-4 bg-[hsl(var(--ink))] px-4 py-4 text-[hsl(var(--ivory))] lg:flex-col lg:items-start lg:gap-5 lg:px-6 lg:py-7" data-testid="text-moon-tonight">
                <span className="lg:hidden"><Moon fraction={moon.fraction} size={56} /></span>
                <span className="hidden lg:block"><Moon fraction={moon.fraction} size={112} /></span>
                <p className="min-w-0 text-sm leading-5">
                  <span className="kicker block !text-[hsl(var(--ivory))] opacity-80">{t.home.moonKicker}</span>
                  <bdi dir="auto" className="block font-display text-lg font-semibold leading-6 lg:text-2xl lg:leading-8">{t.home.moonTonight(t.home.moonPhases[moon.phase], Math.round(moon.lit * 100))}</bdi>
                  <bdi dir="auto" className="block text-xs leading-5 opacity-80">{t.home.moonNote}</bdi>
                </p>
              </div>
            )}
            <div className="flex items-center gap-4 px-4 py-3 lg:px-6 lg:py-5" data-testid="text-ramadan-2027">
              {!over && <CountdownRing days={days} />}
              <p className="min-w-0 text-sm leading-5">
                {!over && <bdi dir="auto" className="block font-display text-lg font-semibold leading-6">{t.home.countdown(days)}</bdi>}
                <bdi dir="auto" className="block text-xs leading-5 text-[hsl(var(--muted-foreground))]">{t.ramadan.notice2027}</bdi>
              </p>
            </div>
          </div>
          </div>
        </Page>
      </section>
      <section>
        <Page className="!py-0 mt-4 sm:mt-6">
          <div className="min-h-[24rem] sm:min-h-[30rem]">
            <Suspense fallback={null}><ReachStrip /></Suspense>
          </div>
        </Page>
      </section>
      <section aria-labelledby="home-paths-title">
        <Page className="mt-4 sm:mt-6 !pb-0">
          <Kicker>{t.home.nearFar.kicker}</Kicker>
          <h2 id="home-paths-title" className="font-display mt-2 text-3xl sm:text-4xl font-semibold">{t.atlas.paths.title}</h2>
          <p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{t.atlas.paths.lede}</p>
          <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {STORY_KEYS.map((key) => (
              <li key={key}>
                <Link href={`${R("/field-guide")}?story=${key}`} className="paper-card flex h-full min-h-11 flex-col gap-1 p-4 transition-shadow hover:shadow-md" data-testid={`home-path-${key}`}>
                  <span className="font-semibold leading-6">{t.atlas.paths.items[key].question}</span>
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">{t.atlas.paths.count(STORIES[key].length)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Page>
      </section>
      <section aria-labelledby="near-far-title">
        <Page className="mt-4 sm:mt-6">
          <Kicker>{t.home.nearFar.kicker}</Kicker>
          <h2 id="near-far-title" className="font-display mt-2 text-3xl sm:text-4xl font-semibold">{t.home.nearFar.title}</h2>
          <ul className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {t.home.nearFar.items.map((item) => (
              <li key={item.name} className="paper-card min-w-0 p-4 sm:p-5">
                <Kicker className="text-xs">{item.place}</Kicker>
                <h3 className="mt-2 font-semibold">{item.name}</h3>
                <p className="mt-2 text-sm leading-6">{item.caption}</p>
                <a
                  className="link-u mt-3 !inline-flex !min-h-11 items-center gap-1.5 text-sm"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${t.home.raSource}: ${item.name}`}
                >
                  {t.home.raSource}
                  <ExternalLink size={14} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">{t.home.nearFar.note}</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <Link href={R("/field-guide")} className="link-u" data-testid="link-home-traditions">{t.home.nearFar.moreTraditions}</Link>
            <Link href={R("/roots")} className="link-u" data-testid="link-home-roots">{t.home.nearFar.roots}</Link>
          </p>
        </Page>
      </section>
    </Shell>
  );
}
