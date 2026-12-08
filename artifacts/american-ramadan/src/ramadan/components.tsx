import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Copy, Info, MapPin, Clock } from "lucide-react";
import {
  useLoginHost,
  useRegisterHost,
  useRequestMagicLink,
  getGetCurrentUserQueryKey,
  type WelcomeCard,
  type TrustStatus,
  type AccessibilityValue,
} from "@workspace/api-client-react";
import { t } from "@/i18n";
import { useApprovedBilingualPack } from "@/i18n/bilingual";
import { R, orNYC, isBlank, typeLabel, fmtDate, fmtShortDate, fmtTime, formatClockTime, childrenLabel, apiErrorMessage } from "./lib";

const TEXT_SIZE_KEY = "ar_text_size";

function readLargeTextPreference() {
  try {
    return localStorage.getItem(TEXT_SIZE_KEY) === "large";
  } catch {
    return false;
  }
}

export function LargerTextToggle() {
  const [large, setLarge] = useState(readLargeTextPreference);

  useEffect(() => {
    document.documentElement.classList.toggle("text-large", large);
    try {
      if (large) localStorage.setItem(TEXT_SIZE_KEY, "large");
      else localStorage.removeItem(TEXT_SIZE_KEY);
    } catch {
      /* Keep the on-page control usable when storage is unavailable. */
    }
  }, [large]);

  return (
    <button
      type="button"
      className="btn btn-outline"
      aria-pressed={large}
      onClick={() => setLarge((current) => !current)}
      data-testid="button-larger-text"
    >
      Larger text
    </button>
  );
}

/* ---------- Single geometric seal on a Welcome Card ---------- */
export function CardSeal({ className = "" }: { className?: string }) {
  const points = Array.from({ length: 16 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / 8;
    const radius = index % 2 === 0 ? 24 : 11;
    return `${32 + Math.cos(angle) * radius},${32 + Math.sin(angle) * radius}`;
  }).join(" ");
  return (
    <svg width="44" height="44" viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <polygon points={points} fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="4" fill="currentColor" />
    </svg>
  );
}

export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`kicker ${className}`}>{children}</p>;
}

/* ---------- Shell ---------- */
const NAV = [
  { href: R("/find"), label: t.nav.find },
  { href: R("/create"), label: t.nav.create },
  { href: R("/host"), label: t.nav.host },
];

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  useEffect(() => {
    document.documentElement.classList.toggle("text-large", readLargeTextPreference());
  }, [loc]);
  return (
    <div className="min-h-[100dvh] flex flex-col" dir={t.meta.dir} lang={t.meta.locale}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 z-50 btn btn-ink btn-sm">{t.nav.skip}</a>
      <header className="no-print border-b border-[hsl(var(--rule))] bg-[hsl(var(--paper))]/95 backdrop-blur sticky top-0 z-40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 py-3">
            <Link href={R()} className="flex min-h-6 items-center gap-2.5 group" data-testid="link-home">
              <span className="font-display text-xl sm:text-2xl font-semibold leading-none">{t.brand.name}</span>
            </Link>
            <nav aria-label={t.nav.menu} className="hidden sm:block">
              <ul className="flex items-center gap-1">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} aria-current={loc.startsWith(n.href) ? "page" : undefined}
                      className={`px-3 py-2 rounded text-sm font-medium transition-colors ${loc.startsWith(n.href) ? "text-[hsl(var(--madder))] underline underline-offset-8 decoration-2" : "hover:bg-[hsl(var(--muted))]"}`}
                      data-testid={`link-nav-${n.href.split("/").pop()}`}>{n.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <nav aria-label={t.nav.menu} className="sm:hidden -mx-4 px-4 pb-2 min-w-0">
            <ul className="flex flex-wrap gap-1">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} aria-current={loc.startsWith(n.href) ? "page" : undefined}
                    className={`inline-block px-3 py-1.5 rounded-full text-sm border ${loc.startsWith(n.href) ? "bg-[hsl(var(--ink))] text-[hsl(var(--ivory))] border-transparent" : "border-[hsl(var(--rule))]"}`}>{n.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1 min-w-0">{children}</main>
      <Footer />
    </div>
  );
}

export function Footer() {
  const links = [
    { href: R("/history"), l: "History" },
    { href: R("/guides"), l: "Guides" },
    { href: R("/methods"), l: "Methods" },
    { href: R("/developers"), l: t.footer.developers },
    { href: "/judges", l: t.footer.judges },
    { href: R("/privacy"), l: t.footer.privacy },
    { href: R("/limitations"), l: t.footer.limitations },
    { href: R("/data-sources"), l: t.footer.dataSources },
    { href: R("/methods#credits"), l: "Credits" },
    { href: R("/plan"), l: t.nav.plan },
  ];
  return (
    <footer className="no-print mt-12 border-t border-[hsl(var(--rule))]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5">
        <p className="mb-3 text-sm text-[hsl(var(--muted-foreground))]">
          Need help now? Emergency <span className="whitespace-nowrap"><a className="link-u" href="tel:911">911</a>.</span> Crisis call or text <span className="whitespace-nowrap"><a className="link-u" href="tel:988">988</a>.</span> Food, housing, or bills <span className="whitespace-nowrap"><a className="link-u" href="tel:211">211</a>.</span>
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">
          {links.map((x) => (
            <li key={`${x.l}-${x.href}`}><Link href={x.href} className="underline-offset-4 hover:underline" data-testid={`link-footer-${x.l.toLowerCase().replace(/\s/g, "-")}`}>{x.l}</Link></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

export function Page({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`page-container mx-auto max-w-6xl min-w-0 px-4 sm:px-6 py-8 sm:py-12 ${className}`}>{children}</div>;
}

export function PageHead({ kicker, title, lede }: { kicker: string; title: string; lede?: string }) {
  return (
    <header className="mb-8 reveal">
      <Kicker>{kicker}</Kicker>
      <h1 className="font-display mt-3 text-4xl sm:text-5xl font-semibold leading-[1.05] max-w-3xl text-balance">{title}</h1>
      {lede && <p className="mt-4 text-lg text-[hsl(var(--muted-foreground))] max-w-2xl">{lede}</p>}
      <div className="rule-double mt-6" />
    </header>
  );
}

/* ---------- Trust ---------- */
const TRUST_STYLE: Record<TrustStatus, string> = {
  host_confirmed: "text-[hsl(var(--muted-foreground))] bg-transparent border-[hsl(var(--rule))]",
  needs_reconfirmation: "text-[hsl(var(--muted-foreground))] bg-transparent border-[hsl(var(--rule))]",
  sample: "text-[hsl(var(--ink))] bg-[hsl(var(--muted))]",
  draft: "text-[hsl(var(--muted-foreground))] bg-transparent border-dashed",
  listed_osm_unconfirmed: "text-[hsl(var(--muted-foreground))] bg-transparent border-dashed",
  cancelled_expired: "text-[hsl(var(--muted-foreground))] bg-transparent border-[hsl(var(--rule))]",
  public_source: "text-[hsl(var(--muted-foreground))] bg-transparent border-[hsl(var(--rule))]",
  previous_ramadan: "text-[hsl(var(--muted-foreground))] bg-transparent border-[hsl(var(--rule))]",
};
export function TrustBadge({ status, confirmedAt }: { status: TrustStatus; confirmedAt?: string | null }) {
  return (
    <span className={`chip ${TRUST_STYLE[status]}`} data-testid={`status-trust-${status}`} title={t.trust.descriptions[status]}>
      {t.trust.labels[status]}
      {status === "host_confirmed" && confirmedAt && <span className="font-normal">{new Date(confirmedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
    </span>
  );
}
export function cardStatusLabel(card: Pick<WelcomeCard, "trustStatus" | "confirmedAt" | "timezone" | "isDemo">): string {
  if (card.isDemo || card.trustStatus === "sample") return "Sample";
  if (card.trustStatus === "public_source") return "Not yet confirmed by host";
  if (card.trustStatus === "previous_ramadan") return "Not a current invitation.";
  if (card.trustStatus !== "host_confirmed" || !card.confirmedAt) return "Not confirmed by host";
  const confirmedAt = new Date(card.confirmedAt);
  if (Number.isNaN(confirmedAt.getTime())) return "Not confirmed by host";
  try {
    const date = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: card.timezone || "UTC",
    }).format(confirmedAt);
    return `Host-confirmed on ${date}`;
  } catch {
    return "Not confirmed by host";
  }
}
export function CardStatusText({
  card,
  className = "",
}: {
  card: Pick<WelcomeCard, "trustStatus" | "confirmedAt" | "timezone" | "isDemo">;
  className?: string;
}) {
  return (
    <p className={`text-sm text-[hsl(var(--muted-foreground))] ${className}`} data-testid="text-card-status">
      {cardStatusLabel(card)}
    </p>
  );
}
export function SampleBadge() {
  return (
    <span className="chip bg-[hsl(var(--ink))] text-[hsl(var(--ivory))] border-transparent uppercase tracking-wider font-mono text-[0.7rem]" data-testid="badge-sample">
      {t.common.sample}
    </span>
  );
}
export function SampleBand({ className = "" }: { className?: string }) {
  return <div className={`sample-band ${className}`} data-testid="band-sample-card">Sample card</div>;
}
export function CapacityBand({ status, className = "" }: { status: WelcomeCard["capacityStatus"]; className?: string }) {
  if (!status) return null;
  const label = status === "space_available" ? t.card.spaceAvailable : status === "filling_up" ? t.card.fillingUp : t.card.full;
  return (
    <p className={`rounded border border-[hsl(var(--rule))] bg-[hsl(var(--neutral-accent-wash))] px-3 py-2 text-sm ${className}`} role="status" data-testid={`band-capacity-${status}`}>
      {label}
    </p>
  );
}
export function TrustLegend({ className = "" }: { className?: string }) {
  return (
    <p className={`flex gap-2 text-sm text-[hsl(var(--muted-foreground))] border-l-2 border-[hsl(var(--neutral-accent))] pl-3 ${className}`} data-testid="text-trust-legend">
      <Info size={16} className="shrink-0 mt-0.5" aria-hidden />
      <span>{t.trust.legend}</span>
    </p>
  );
}

export function RamadanPreviewControl({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="mt-4 space-y-2" data-testid="ramadan-preview-control">
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded border border-[hsl(var(--rule))] px-3 py-2 text-sm">
        <input
          type="checkbox"
          role="switch"
          aria-checked={checked}
          className="h-5 w-5 accent-[hsl(var(--verdigris))]"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          data-testid="switch-ramadan-preview"
        />
        <span>{t.find.previewToggle}</span>
      </label>
      {checked && (
        <p role="status" className="rounded border border-[hsl(var(--rule))] bg-[hsl(var(--neutral-accent-wash))] px-3 py-2 text-sm" data-testid="band-ramadan-preview">
          {t.find.previewBand}
        </p>
      )}
    </div>
  );
}

/* ---------- States ---------- */
export function ErrorState({ onRetry, title = t.common.errorTitle, body = t.common.errorBody }: { onRetry?: () => void; title?: string; body?: string }) {
  return (
    <div role="alert" className="paper-card p-6 flex gap-4 items-start">
      <AlertCircle className="text-[hsl(var(--madder))] shrink-0" aria-hidden />
      <div>
        <p className="font-display text-xl">{title}</p>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">{body}</p>
        {onRetry && <button className="btn btn-outline btn-sm mt-4" onClick={onRetry} data-testid="button-retry">{t.common.retry}</button>}
      </div>
    </div>
  );
}
export function EmptyState({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="paper-card p-8 text-center">
        <p className="font-display text-2xl mt-3">{title}</p>
        {body && <p className="text-[hsl(var(--muted-foreground))] mt-2 max-w-md mx-auto">{body}</p>}
        {children && <div className="mt-5 flex flex-wrap gap-3 justify-center">{children}</div>}
    </div>
  );
}
export function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-[hsl(var(--muted))] ${className}`} aria-hidden />;
}
export function CardSkeleton() {
  return (
    <div className="paper-card p-6 space-y-3" aria-busy="true" aria-label={t.common.loading}>
      <Bone className="h-3 w-24" /><Bone className="h-7 w-3/4" /><Bone className="h-4 w-1/2" /><Bone className="h-4 w-2/3" />
    </div>
  );
}

export function CopyField({ value, label, testId }: { value: string; label: string; testId: string }) {
  const [done, setDone] = useState(false);
  return (
    <div>
      <label className="field-label" htmlFor={testId}>{label}</label>
      <div className="flex gap-2">
        <input id={testId} readOnly value={value} className="field min-w-0 font-mono text-sm" data-testid={`input-${testId}`} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="btn btn-outline btn-sm shrink-0" data-testid={`button-copy-${testId}`}
          onClick={() => { navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); }); }}>
          {done ? <Check size={15} /> : <Copy size={15} />}{done ? t.common.copied : t.common.copy}
        </button>
      </div>
    </div>
  );
}

/* ---------- Welcome Card view ---------- */
function Row({ label, label2, dir, lang, value, testId }: { label: string; label2?: string; dir?: "ltr" | "rtl"; lang?: string; value?: string | null; testId: string }) {
  const blank = isBlank(value);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-x-4 gap-y-0.5 py-2.5 border-b border-dotted border-[hsl(var(--rule))] last:border-0">
      <dt className="text-sm font-semibold">
        {label}
        {label2 && <span lang={lang} dir={dir} className="block text-xs font-normal text-[hsl(var(--muted-foreground))]">{label2}</span>}
      </dt>
      <dd className={blank ? "text-[hsl(var(--muted-foreground))] italic" : ""} data-testid={`text-${testId}`}>{orNYC(value)}</dd>
    </div>
  );
}
function AccessRow({ label, label2, dir, lang, value, testId }: { label: string; label2?: string; dir?: "ltr" | "rtl"; lang?: string; value: AccessibilityValue; testId: string }) {
  const ok = value === "confirmed";
  return (
    <li className="flex items-center justify-between gap-3 py-2 border-b border-dotted border-[hsl(var(--rule))] last:border-0 max-[320px]:flex-wrap">
      <span className="font-medium">
        {label}
        {label2 && <span lang={lang} dir={dir} className="block text-xs font-normal text-[hsl(var(--muted-foreground))]">{label2}</span>}
      </span>
      <span className="text-sm text-[hsl(var(--muted-foreground))]" data-testid={`status-${testId}`}>
        {ok ? t.common.confirmed : t.common.notYetConfirmed}
      </span>
    </li>
  );
}
function Section({ n, title, title2, dir, lang, children }: { n: string; title: string; title2?: string; dir?: "ltr" | "rtl"; lang?: string; children: ReactNode }) {
  return (
    <section className="pt-6">
      <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 font-display text-2xl font-semibold">
        {n && <span className="font-mono text-xs text-[hsl(var(--madder))] tracking-widest">{n}</span>}
        <span>{title}</span>
        {title2 && <span lang={lang} dir={dir} className="w-full text-sm font-sans font-normal text-[hsl(var(--muted-foreground))]">{title2}</span>}
      </h3>
      <dl className="mt-2">{children}</dl>
    </section>
  );
}

export function welcomeList(card: Pick<WelcomeCard, "whoIsWelcome">) {
  if (!card.whoIsWelcome.length) return null;
  return card.whoIsWelcome
    .map((who, index) => {
      const label = t.card.who[who] ?? who;
      return index === 0 ? label : `${label.charAt(0).toLowerCase()}${label.slice(1)}`;
    })
    .join(", ");
}
export function costText(card: Pick<WelcomeCard, "costType" | "costNote">) {
  const base = t.card.costTypes[card.costType] ?? (card.costType ? card.costType : "");
  return [base, card.costNote].filter(Boolean).join(". ") || null;
}
export function regText(card: Pick<WelcomeCard, "registrationType">) {
  return card.registrationType ? t.card.regTypes[card.registrationType] ?? card.registrationType : null;
}

export function WelcomeCardView({ card, compact = false, preview = false }: { card: WelcomeCard; compact?: boolean; preview?: boolean }) {
  const tz = card.timezone;
  const bi = useApprovedBilingualPack((card as WelcomeCard & { secondaryLanguage?: string | null }).secondaryLanguage);
  const cityRegion = [card.city, card.region].filter(Boolean).join(", ");
  const addressIncludesCity = Boolean(
    card.city && card.publicAddress?.toLocaleLowerCase().includes(card.city.toLocaleLowerCase()),
  );
  return (
    <article className="paper-card min-w-0 relative overflow-hidden" data-testid={`card-welcome-${card.slug}`}>
      {card.isDemo && <SampleBand />}
      {!card.isDemo && (
        <div className="flex flex-wrap items-center gap-2 px-5 pt-4 sm:px-8">
          <TrustBadge status={card.trustStatus} confirmedAt={card.confirmedAt} />
          <CardStatusText card={card} />
          {card.trustStatus === "public_source" && card.publicSourceUrl && (
            <a className="text-sm underline underline-offset-4" href={card.publicSourceUrl} target="_blank" rel="noopener noreferrer">
              Organizer's public announcement
            </a>
          )}
        </div>
      )}
      <div className="welcome-card-content min-w-0 p-5 sm:p-8 relative">
        <div className="card-notice-band" data-testid="card-notice-band">
          <span>{[card.city, card.region].filter(Boolean).join(", ") || "United States"}</span>
          <span>{fmtShortDate(card.startsAt, tz)}</span>
          <span>{typeLabel(card.gatheringType)}</span>
        </div>
        <CapacityBand status={card.capacityStatus} className="mt-4" />
        <CardSeal className="mt-6 text-[hsl(var(--verdigris))]" />
        <h2 className={`font-display mt-4 text-3xl sm:text-[2.6rem] max-[320px]:text-2xl font-semibold leading-[1.05] text-balance ${preview && isBlank(card.title) ? "text-[hsl(var(--muted-foreground))] font-normal" : ""}`} data-testid="text-card-title">
          {isBlank(card.title) ? (preview ? "Your gathering's name" : t.common.notYetConfirmed) : card.title}
        </h2>
        <p className="mt-2 text-[hsl(var(--muted-foreground))]">{t.card.hostedBy} <span className={`font-semibold ${preview && isBlank(card.hostOrganization) ? "text-[hsl(var(--muted-foreground))] font-normal" : "text-[hsl(var(--ink))]"}`} data-testid="text-card-host">{preview && isBlank(card.hostOrganization) ? "Your organization" : orNYC(card.hostOrganization)}</span></p>

        <div className="mt-6 grid sm:grid-cols-2 gap-4 rule-double pt-5">
          <div className="flex gap-3">
            <Clock className="text-[hsl(var(--madder))] shrink-0 mt-1" size={20} aria-hidden />
            <div>
              <p className="kicker">{t.card.when}</p>
              {bi && <p lang={bi.locale} dir={bi.dir} className="text-xs text-[hsl(var(--muted-foreground))]">{bi.when}</p>}
              <p className="font-semibold" data-testid="text-card-date">{fmtDate(card.startsAt, tz)}</p>
              <p>{fmtTime(card.startsAt, tz)}{card.endsAt ? ` to ${fmtTime(card.endsAt, tz)}` : ""}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <MapPin className="text-[hsl(var(--madder))] shrink-0 mt-1" size={20} aria-hidden />
            <div>
              <p className="kicker">{t.card.where}</p>
              {bi && <p lang={bi.locale} dir={bi.dir} className="text-xs text-[hsl(var(--muted-foreground))]">{bi.where}</p>}
              <p className="font-semibold" data-testid="text-card-venue">{orNYC(card.venueName)}</p>
              {card.venueType === "private_home" ? <p>Private home{card.city ? ` · ${card.city}${card.region ? `, ${card.region}` : ""}` : ""}</p> : <p className={isBlank(card.publicAddress) ? "italic text-[hsl(var(--muted-foreground))]" : ""}>{orNYC(card.publicAddress)}</p>}
              {card.venueType !== "private_home" && cityRegion && !addressIncludesCity && (
                <p>{cityRegion}{card.postalCode ? ` ${card.postalCode}` : ""}</p>
              )}
            </div>
          </div>
        </div>
        {card.iftarTime && (
          <div className="mt-5 rounded bg-[hsl(var(--neutral-accent-wash))] px-4 py-3" data-testid="text-iftar">
            <p className="kicker">{t.ramadan.iftarTitle}</p>
            <p className="font-display text-2xl">{formatClockTime(card.iftarTime.maghribTime)}</p>
            <p className="text-sm">{t.ramadan.iftarLabel}</p>
          </div>
        )}

        <Section n="01" title={t.card.canIcome} title2={bi?.canICome} dir={bi?.dir} lang={bi?.locale}>
          <Row label={t.card.whoIsWelcome} label2={bi?.whoIsWelcome} dir={bi?.dir} lang={bi?.locale} value={welcomeList(card)} testId="who" />
          <Row label={t.card.cost} label2={bi?.cost} dir={bi?.dir} lang={bi?.locale} value={costText(card)} testId="cost" />
          <Row label={t.card.registration} label2={bi?.registration} dir={bi?.dir} lang={bi?.locale} value={regText(card)} testId="registration" />
          <Row label={t.card.languages} label2={bi?.languages} dir={bi?.dir} lang={bi?.locale} value={card.languages.join(", ")} testId="languages" />
          <Row label={t.card.children} label2={bi?.children} dir={bi?.dir} lang={bi?.locale} value={childrenLabel(card.childrenPolicy) === t.common.notYetConfirmed ? null : childrenLabel(card.childrenPolicy)} testId="children" />
        </Section>
        <Section n="02" title={t.card.whenThere} title2={bi?.whenThere} dir={bi?.dir} lang={bi?.locale}>
          <Row label={t.card.arrival} label2={bi?.arrival} dir={bi?.dir} lang={bi?.locale} value={card.arrivalNote} testId="arrival" />
          <Row label={t.card.entrance} label2={bi?.entrance} dir={bi?.dir} lang={bi?.locale} value={card.entranceNote} testId="entrance" />
          <Row label={t.card.comingAlone} label2={bi?.comingAlone} dir={bi?.dir} lang={bi?.locale} value={card.comingAloneNote} testId="alone" />
          <Row label={t.card.dress} label2={bi?.dress} dir={bi?.dir} lang={bi?.locale} value={card.dressNote} testId="dress" />
        </Section>
        <Section n="03" title={t.card.whoHelps} title2={bi?.whoHelps} dir={bi?.dir} lang={bi?.locale}>
          <Row label={t.card.welcomeContact} label2={bi?.welcomeContact} dir={bi?.dir} lang={bi?.locale} value={card.welcomeContactRole} testId="greeter" />
          <Row label={t.card.publicContact} label2={bi?.publicContact} dir={bi?.dir} lang={bi?.locale} value={card.publicContactChannel} testId="contact" />
        </Section>
        <section className="pt-6">
          <h3 className="font-display text-2xl font-semibold">{t.card.access}</h3>
          <ul className="mt-2">
            <AccessRow label={t.card.stepFree} label2={bi?.stepFree} dir={bi?.dir} lang={bi?.locale} value={card.accessibilityStepFree} testId="stepfree" />
            <AccessRow label={t.card.restroom} label2={bi?.restroom} dir={bi?.dir} lang={bi?.locale} value={card.accessibilityRestroom} testId="restroom" />
            <AccessRow label={t.card.seating} label2={bi?.seating} dir={bi?.dir} lang={bi?.locale} value={card.accessibilitySeating} testId="seating" />
          </ul>
        </section>
        <Section n="04" title="Food">
          <Row label={t.card.food} label2={bi?.food} dir={bi?.dir} lang={bi?.locale} value={card.foodDietaryNote} testId="food" />
        </Section>
        {!compact && (
          <Section n="" title={t.card.gettingThere}>
            <Row label={t.card.parking} label2={bi?.parking} dir={bi?.dir} lang={bi?.locale} value={card.parkingTransitNote} testId="parking" />
          </Section>
        )}
      </div>
    </article>
  );
}

/* ---------- Auth panel ---------- */
export function AuthPanel({ onDone }: { onDone?: () => void }) {
  const qc = useQueryClient();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [org, setOrg] = useState("");
  const [magicEmail, setMagicEmail] = useState("");
  const login = useLoginHost();
  const register = useRegisterHost();
  const magic = useRequestMagicLink();
  const busy = login.isPending || register.isPending;
  const err = login.error || register.error;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const done = { onSuccess: () => { qc.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() }); onDone?.(); } };
    if (mode === "login") login.mutate({ data: { email, password } }, done);
    else register.mutate({ data: { email, password, organizationName: org } }, done);
  };

  return (
    <div className="space-y-6">
      <div role="tablist" className="inline-flex rounded border border-[hsl(var(--rule))] p-1 bg-[hsl(var(--paper))]">
        {(["login", "register"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} data-testid={`tab-${m}`}
            className={`px-4 py-2 rounded text-sm font-semibold transition-colors ${mode === m ? "bg-[hsl(var(--ink))] text-[hsl(var(--ivory))]" : ""}`}>
            {m === "login" ? t.host.login : t.host.register}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {mode === "register" && (
          <div><label className="field-label" htmlFor="org">{t.host.org}</label>
            <input id="org" type="text" autoComplete="organization" className="field" required minLength={2} value={org} onChange={(e) => setOrg(e.target.value)} data-testid="input-org" /></div>
        )}
        <div><label className="field-label" htmlFor="email">{t.host.email}</label>
          <input id="email" type="email" inputMode="email" autoComplete="email" className="field" required value={email} onChange={(e) => setEmail(e.target.value)} data-testid="input-email" /></div>
        <div><label className="field-label" htmlFor="password">{t.host.password}</label>
          <input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} className="field" required minLength={mode === "register" ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} data-testid="input-password" />
          {mode === "register" && <p className="field-hint">{t.host.passwordHint}</p>}</div>
        {err && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{apiErrorMessage(err, t.host.authError)}</p>}
        <button className="btn btn-primary w-full" disabled={busy} data-testid="button-auth-submit">{busy ? t.common.loading : mode === "login" ? t.host.login : t.host.register}</button>
      </form>
      <form className="rule pt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); magic.mutate({ data: { email: magicEmail } }); }}>
        <label className="field-label" htmlFor="magic">{t.host.magicTitle}</label>
        <div className="flex gap-2">
          <input id="magic" type="email" inputMode="email" autoComplete="email" className="field" required value={magicEmail} onChange={(e) => setMagicEmail(e.target.value)} data-testid="input-magic-email" />
          <button className="btn btn-outline shrink-0" disabled={magic.isPending} data-testid="button-magic">{t.host.magicSend}</button>
        </div>
        {magic.data && <p role="status" className="text-sm text-[hsl(var(--verdigris))]">{magic.data.message}</p>}
        {magic.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{t.common.errorTitle}</p>}
      </form>
    </div>
  );
}
