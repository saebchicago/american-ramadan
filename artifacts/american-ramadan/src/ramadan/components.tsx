import { useState, type ReactNode, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Copy, Info, MapPin, Clock, CircleDashed, ShieldCheck } from "lucide-react";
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
import { R, orNYC, isBlank, typeLabel, fmtDate, fmtTime, childrenLabel, apiErrorMessage } from "./lib";

/* ---------- Geometric accent: eight-point star ---------- */
export function Star({ className = "", size = 24, spin = false }: { className?: string; size?: number; spin?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <g className={spin ? "star-spin" : ""} style={{ transformBox: "fill-box" }}>
        <rect x="22" y="22" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="5" />
        <rect x="22" y="22" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="5" transform="rotate(45 50 50)" />
        <circle cx="50" cy="50" r="9" fill="currentColor" />
      </g>
    </svg>
  );
}

export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`kicker flex items-center gap-2 ${className}`}><Star size={12} className="text-[hsl(var(--madder))]" />{children}</p>;
}

/* ---------- Shell ---------- */
const NAV = [
  { href: R("/find"), label: t.nav.find },
  { href: R("/create"), label: t.nav.create },
  { href: R("/guides"), label: t.nav.guides },
  { href: R("/plan"), label: t.nav.plan },
  { href: R("/host"), label: t.nav.host },
];

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  return (
    <div className="min-h-[100dvh] flex flex-col" dir={t.meta.dir} lang={t.meta.locale}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 z-50 btn btn-ink btn-sm">{t.nav.skip}</a>
      <header className="no-print border-b border-[hsl(var(--rule))] bg-[hsl(var(--paper))]/95 backdrop-blur sticky top-0 z-40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 py-3">
            <Link href={R()} className="flex items-center gap-2.5 group" data-testid="link-home">
              <Star size={26} className="text-[hsl(var(--madder))] transition-transform duration-500 group-hover:rotate-45" />
              <span className="font-display text-xl sm:text-2xl font-semibold leading-none">{t.brand.name}</span>
            </Link>
            <Link href={R("/create")} className="btn btn-primary btn-sm md:hidden" data-testid="link-header-create">{t.nav.create}</Link>
            <nav aria-label={t.nav.menu} className="hidden md:block">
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
          <nav aria-label={t.nav.menu} className="md:hidden -mx-4 px-4 pb-2 overflow-x-auto">
            <ul className="flex gap-1 whitespace-nowrap">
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
      <main id="main" className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export function Footer() {
  const links = [
    { href: R("/methods"), l: "Methods" },
    { href: R("/history"), l: "History" },
    { href: R("/privacy"), l: t.footer.privacy },
    { href: R("/limitations"), l: t.footer.limitations },
    { href: R("/data-sources"), l: t.footer.dataSources },
    { href: R("/developers"), l: t.footer.developers },
    { href: "/judges", l: t.footer.judges },
  ];
  return (
    <footer className="no-print mt-20 bg-[hsl(var(--ink))] text-[hsl(var(--ivory))]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-center gap-2"><Star size={20} className="text-[hsl(var(--saffron))]" /><span className="font-display text-lg">{t.brand.name}</span></div>
          <p className="mt-3 text-sm opacity-85" data-testid="text-footer-partof">
            {t.footer.partOf}{" "}
            <a href="https://usmuslim.org" className="underline underline-offset-4 hover:text-[hsl(var(--saffron))]" rel="noopener" data-testid="link-usmuslim">{t.footer.site}</a>
          </p>
          <p className="mt-2 text-xs opacity-70">{t.footer.note}</p>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm md:justify-end content-start">
          {links.map((x) => (
            <li key={x.href}><Link href={x.href} className="underline-offset-4 hover:underline" data-testid={`link-footer-${x.l.toLowerCase().replace(/\s/g, "-")}`}>{x.l}</Link></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

export function Page({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 ${className}`}>{children}</div>;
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
  host_confirmed: "text-[hsl(var(--verdigris))] bg-[hsl(var(--verdigris-wash))]",
  needs_reconfirmation: "text-[hsl(30_70%_28%)] bg-[hsl(var(--saffron-wash))]",
  sample: "text-[hsl(var(--ink))] bg-[hsl(var(--muted))]",
  draft: "text-[hsl(var(--muted-foreground))] bg-transparent border-dashed",
  listed_osm_unconfirmed: "text-[hsl(var(--muted-foreground))] bg-transparent border-dashed",
  cancelled_expired: "text-[hsl(var(--destructive))] bg-transparent",
};
export function TrustBadge({ status, confirmedAt }: { status: TrustStatus; confirmedAt?: string | null }) {
  return (
    <span className={`chip ${TRUST_STYLE[status]}`} data-testid={`status-trust-${status}`} title={t.trust.descriptions[status]}>
      {status === "host_confirmed" ? <ShieldCheck size={13} aria-hidden /> : <CircleDashed size={13} aria-hidden />}
      {t.trust.labels[status]}
      {status === "host_confirmed" && confirmedAt && <span className="font-normal opacity-80">{new Date(confirmedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>}
    </span>
  );
}
export function SampleBadge() {
  return (
    <span className="chip bg-[hsl(var(--ink))] text-[hsl(var(--ivory))] border-transparent uppercase tracking-wider font-mono text-[0.7rem]" data-testid="badge-sample">
      {t.common.sample}
    </span>
  );
}
export function TrustLegend({ className = "" }: { className?: string }) {
  return (
    <p className={`flex gap-2 text-sm text-[hsl(var(--muted-foreground))] border-l-2 border-[hsl(var(--saffron))] pl-3 ${className}`} data-testid="text-trust-legend">
      <Info size={16} className="shrink-0 mt-0.5" aria-hidden />
      <span>{t.trust.legend}</span>
    </p>
  );
}

export function HelpNow() {
  return (
    <aside className="paper-card p-4 sm:p-5 border-l-4 border-[hsl(var(--madder))]" aria-label="Help now" data-testid="help-now">
      <h2 className="font-semibold">Help now</h2>
      <p className="text-sm mt-1">
        Emergency: call 911. Crisis support: call or text 988, or chat at{" "}
        <a className="link-u" href="https://988lifeline.org" target="_blank" rel="noopener noreferrer">988lifeline.org</a>.
        {" "}Help with food, housing, or bills: dial 2-1-1 or visit{" "}
        <a className="link-u" href="https://211.org" target="_blank" rel="noopener noreferrer">211.org</a>.
      </p>
    </aside>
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
    <div className="paper-card p-8 text-center relative overflow-hidden">
      <div className="absolute inset-0 lattice opacity-50" aria-hidden />
      <div className="relative">
        <Star size={40} className="mx-auto text-[hsl(var(--saffron))]" />
        <p className="font-display text-2xl mt-3">{title}</p>
        {body && <p className="text-[hsl(var(--muted-foreground))] mt-2 max-w-md mx-auto">{body}</p>}
        {children && <div className="mt-5 flex flex-wrap gap-3 justify-center">{children}</div>}
      </div>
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
        <input id={testId} readOnly value={value} className="field font-mono text-sm" data-testid={`input-${testId}`} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="btn btn-outline btn-sm shrink-0" data-testid={`button-copy-${testId}`}
          onClick={() => { navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); }); }}>
          {done ? <Check size={15} /> : <Copy size={15} />}{done ? t.common.copied : t.common.copy}
        </button>
      </div>
    </div>
  );
}

/* ---------- Welcome Card view ---------- */
function Row({ label, label2, dir, value, testId }: { label: string; label2?: string; dir?: "ltr" | "rtl"; value?: string | null; testId: string }) {
  const blank = isBlank(value);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-x-4 gap-y-0.5 py-2.5 border-b border-dotted border-[hsl(var(--rule))] last:border-0">
      <dt className="text-sm font-semibold">
        {label}
        {label2 && <span dir={dir} className="block text-xs font-normal text-[hsl(var(--muted-foreground))]">{label2}</span>}
      </dt>
      <dd className={blank ? "text-[hsl(var(--muted-foreground))] italic" : ""} data-testid={`text-${testId}`}>{orNYC(value)}</dd>
    </div>
  );
}
function AccessRow({ label, label2, dir, value, testId }: { label: string; label2?: string; dir?: "ltr" | "rtl"; value: AccessibilityValue; testId: string }) {
  const ok = value === "confirmed";
  return (
    <li className="flex items-center justify-between gap-3 py-2 border-b border-dotted border-[hsl(var(--rule))] last:border-0">
      <span className="font-medium">
        {label}
        {label2 && <span dir={dir} className="block text-xs font-normal text-[hsl(var(--muted-foreground))]">{label2}</span>}
      </span>
      <span className={`chip ${ok ? "text-[hsl(var(--verdigris))] bg-[hsl(var(--verdigris-wash))]" : "text-[hsl(var(--muted-foreground))] border-dashed"}`} data-testid={`status-${testId}`}>
        {ok ? <Check size={13} aria-hidden /> : <CircleDashed size={13} aria-hidden />}{ok ? t.common.confirmed : t.common.notYetConfirmed}
      </span>
    </li>
  );
}
function Section({ n, title, title2, dir, children }: { n: string; title: string; title2?: string; dir?: "ltr" | "rtl"; children: ReactNode }) {
  return (
    <section className="pt-6">
      <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 font-display text-2xl font-semibold">
        {n && <span className="font-mono text-xs text-[hsl(var(--madder))] tracking-widest">{n}</span>}
        <span>{title}</span>
        {title2 && <span dir={dir} className="w-full text-sm font-sans font-normal text-[hsl(var(--muted-foreground))]">{title2}</span>}
      </h3>
      <dl className="mt-2">{children}</dl>
    </section>
  );
}

export function welcomeList(card: Pick<WelcomeCard, "whoIsWelcome">) {
  return card.whoIsWelcome.length ? card.whoIsWelcome.map((w) => t.card.who[w] ?? w).join(", ") : null;
}
export function costText(card: Pick<WelcomeCard, "costType" | "costNote">) {
  const base = t.card.costTypes[card.costType] ?? (card.costType ? card.costType : "");
  return [base, card.costNote].filter(Boolean).join(". ") || null;
}
export function regText(card: Pick<WelcomeCard, "registrationType">) {
  return card.registrationType ? t.card.regTypes[card.registrationType] ?? card.registrationType : null;
}

export function WelcomeCardView({ card, compact = false }: { card: WelcomeCard; compact?: boolean }) {
  const tz = card.timezone;
  const bi = useApprovedBilingualPack((card as WelcomeCard & { secondaryLanguage?: string | null }).secondaryLanguage);
  return (
    <article className="paper-card relative overflow-hidden" data-testid={`card-welcome-${card.slug}`}>
      <div className="h-2 bg-[hsl(var(--madder))]" aria-hidden />
      <Star size={180} className="absolute -right-14 -top-10 text-[hsl(var(--saffron))] opacity-[0.12]" />
      <div className="p-5 sm:p-8 relative">
        <div className="flex flex-wrap items-center gap-2">
          {card.isDemo && <SampleBadge />}
          <TrustBadge status={card.trustStatus} confirmedAt={card.confirmedAt} />
          {bi?.trustLabels[card.trustStatus] && (
            <span dir={bi.dir} className="text-xs text-[hsl(var(--muted-foreground))]">{bi.trustLabels[card.trustStatus]}</span>
          )}
          <span className="kicker ml-auto">{typeLabel(card.gatheringType)}</span>
        </div>
        {card.isDemo && <p className="mt-3 text-sm font-medium">{t.card.sampleNotice}</p>}
        <h2 className="font-display mt-4 text-3xl sm:text-[2.6rem] font-semibold leading-[1.05] text-balance" data-testid="text-card-title">{isBlank(card.title) ? t.common.notYetConfirmed : card.title}</h2>
        <p className="mt-2 text-[hsl(var(--muted-foreground))]">{t.card.hostedBy} <span className="font-semibold text-[hsl(var(--ink))]" data-testid="text-card-host">{orNYC(card.hostOrganization)}</span></p>

        <div className="mt-6 grid sm:grid-cols-2 gap-4 rule-double pt-5">
          <div className="flex gap-3">
            <Clock className="text-[hsl(var(--madder))] shrink-0 mt-1" size={20} aria-hidden />
            <div>
              <p className="kicker">{t.card.when}</p>
              {bi && <p dir={bi.dir} className="text-xs text-[hsl(var(--muted-foreground))]">{bi.when}</p>}
              <p className="font-semibold" data-testid="text-card-date">{fmtDate(card.startsAt, tz)}</p>
              <p>{fmtTime(card.startsAt, tz)}{card.endsAt ? ` to ${fmtTime(card.endsAt, tz)}` : ""}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <MapPin className="text-[hsl(var(--madder))] shrink-0 mt-1" size={20} aria-hidden />
            <div>
              <p className="kicker">{t.card.where}</p>
              {bi && <p dir={bi.dir} className="text-xs text-[hsl(var(--muted-foreground))]">{bi.where}</p>}
              <p className="font-semibold" data-testid="text-card-venue">{orNYC(card.venueName)}</p>
              {card.venueType === "private_home" ? <p>Private home{card.city ? ` · ${card.city}${card.region ? `, ${card.region}` : ""}` : ""}</p> : <p className={isBlank(card.publicAddress) ? "italic text-[hsl(var(--muted-foreground))]" : ""}>{orNYC(card.publicAddress)}</p>}
              {card.venueType !== "private_home" && (card.city || card.region) && <p>{[card.city, card.region, card.postalCode].filter(Boolean).join(", ")}</p>}
              {!card.isDemo && card.venueType === "public_venue" && !isBlank(card.publicAddress) && (
                <div className="flex flex-wrap gap-2 mt-2">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(card.publicAddress)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm"
                    data-testid="link-directions"
                  >
                    Directions in Google Maps
                  </a>
                  <a href={`https://maps.apple.com/?daddr=${encodeURIComponent(card.publicAddress)}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm" data-testid="link-apple-maps">
                    Apple Maps
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
        {card.iftarTime && (
          <div className="mt-5 rounded bg-[hsl(var(--saffron-wash))] px-4 py-3" data-testid="text-iftar">
            <p className="kicker text-[hsl(30_60%_25%)]">{t.ramadan.iftarTitle}</p>
            <p className="font-display text-2xl">{card.iftarTime.maghribTime}</p>
            <p className="text-sm">{t.ramadan.iftarLabel}</p>
          </div>
        )}

        <Section n="01" title={t.card.canIcome} title2={bi?.canICome} dir={bi?.dir}>
          <Row label={t.card.whoIsWelcome} label2={bi?.whoIsWelcome} dir={bi?.dir} value={welcomeList(card)} testId="who" />
          <Row label={t.card.cost} label2={bi?.cost} dir={bi?.dir} value={costText(card)} testId="cost" />
          <Row label={t.card.registration} label2={bi?.registration} dir={bi?.dir} value={regText(card)} testId="registration" />
          <Row label={t.card.languages} label2={bi?.languages} dir={bi?.dir} value={card.languages.join(", ")} testId="languages" />
          <Row label={t.card.children} label2={bi?.children} dir={bi?.dir} value={childrenLabel(card.childrenPolicy) === t.common.notYetConfirmed ? null : childrenLabel(card.childrenPolicy)} testId="children" />
        </Section>
        <Section n="02" title={t.card.whenThere} title2={bi?.whenThere} dir={bi?.dir}>
          <Row label={t.card.arrival} label2={bi?.arrival} dir={bi?.dir} value={card.arrivalNote} testId="arrival" />
          <Row label={t.card.entrance} label2={bi?.entrance} dir={bi?.dir} value={card.entranceNote} testId="entrance" />
          <Row label={t.card.dress} label2={bi?.dress} dir={bi?.dir} value={card.dressNote} testId="dress" />
          <Row label={t.card.food} label2={bi?.food} dir={bi?.dir} value={card.foodDietaryNote} testId="food" />
          <div className="py-2 border-b border-dotted border-[hsl(var(--rule))]" data-testid="text-halal-sourcing">
            <p className="text-sm">Food: {card.foodSource && card.foodSource !== "not_stated" ? card.foodSource.replaceAll("_", " ") : "not stated"}.</p>
            {card.foodVendorName && <p className="text-sm">Vendor: {card.foodVendorName}.</p>}
            <p className="text-sm">Halal sourcing as stated by host: {card.foodCertifier?.trim() || "not stated"}.</p>
            <p className="flex flex-wrap gap-x-3 text-xs mt-1">
              <span>Look up halal listings:</span>
              <a className="link-u" href="https://zabihah.com" target="_blank" rel="noopener noreferrer">Zabihah.com</a>
              <a className="link-u" href="https://hmsusa.org" target="_blank" rel="noopener noreferrer">HMS directory (hmsusa.org)</a>
            </p>
          </div>
          <Row label={t.card.comingAlone} label2={bi?.comingAlone} dir={bi?.dir} value={card.comingAloneNote} testId="alone" />
        </Section>
        <Section n="03" title={t.card.whoHelps} title2={bi?.whoHelps} dir={bi?.dir}>
          <Row label={t.card.welcomeContact} label2={bi?.welcomeContact} dir={bi?.dir} value={card.welcomeContactRole} testId="greeter" />
          <Row label={t.card.publicContact} label2={bi?.publicContact} dir={bi?.dir} value={card.publicContactChannel} testId="contact" />
        </Section>
        {!compact && (
          <>
            <section className="pt-6">
              <h3 className="font-display text-2xl font-semibold">{t.card.access}</h3>
              <ul className="mt-2">
                <AccessRow label={t.card.stepFree} label2={bi?.stepFree} dir={bi?.dir} value={card.accessibilityStepFree} testId="stepfree" />
                <AccessRow label={t.card.restroom} label2={bi?.restroom} dir={bi?.dir} value={card.accessibilityRestroom} testId="restroom" />
                <AccessRow label={t.card.seating} label2={bi?.seating} dir={bi?.dir} value={card.accessibilitySeating} testId="seating" />
              </ul>
            </section>
            <Section n="" title={t.card.gettingThere}>
              <Row label={t.card.parking} label2={bi?.parking} dir={bi?.dir} value={card.parkingTransitNote} testId="parking" />
            </Section>
          </>
        )}
        <TrustLegend className="mt-6" />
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
            <input id="org" className="field" required minLength={2} value={org} onChange={(e) => setOrg(e.target.value)} data-testid="input-org" /></div>
        )}
        <div><label className="field-label" htmlFor="email">{t.host.email}</label>
          <input id="email" type="email" autoComplete="email" className="field" required value={email} onChange={(e) => setEmail(e.target.value)} data-testid="input-email" /></div>
        <div><label className="field-label" htmlFor="password">{t.host.password}</label>
          <input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} className="field" required minLength={mode === "register" ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} data-testid="input-password" />
          {mode === "register" && <p className="field-hint">{t.host.passwordHint}</p>}</div>
        {err && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{apiErrorMessage(err, t.host.authError)}</p>}
        <button className="btn btn-primary w-full" disabled={busy} data-testid="button-auth-submit">{busy ? t.common.loading : mode === "login" ? t.host.login : t.host.register}</button>
      </form>
      <form className="rule pt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); magic.mutate({ data: { email: magicEmail } }); }}>
        <label className="field-label" htmlFor="magic">{t.host.magicTitle}</label>
        <div className="flex gap-2">
          <input id="magic" type="email" className="field" required value={magicEmail} onChange={(e) => setMagicEmail(e.target.value)} data-testid="input-magic-email" />
          <button className="btn btn-outline shrink-0" disabled={magic.isPending} data-testid="button-magic">{t.host.magicSend}</button>
        </div>
        {magic.data && <p role="status" className="text-sm text-[hsl(var(--verdigris))]">{magic.data.message}</p>}
        {magic.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{t.common.errorTitle}</p>}
      </form>
    </div>
  );
}
