import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Copy, ExternalLink, Info, MapPin, Clock } from "lucide-react";
import {
  useLoginHost,
  useRegisterHost,
  useGetAuthProviders,
  useRequestSignInCode,
  useVerifySignInCode,
  useGetGooglePending,
  useFinishGoogleSignUp,
  getGetCurrentUserQueryKey,
  useGetCurrentUser,
  useListGuides,
  getListGuidesQueryKey,
  type WelcomeCard,
  type TrustStatus,
  type AccessibilityValue,
} from "@workspace/api-client-react";
import { t, intlLocale, isDraftLocale, activeLocale, switcherLocales, switchLocale } from "@/i18n";
import { en } from "@/i18n/en";
import { DisplayButton } from "@/components/display-settings";
import { useApprovedBilingualPack } from "@/i18n/bilingual";
import { supportFor } from "./support";
import { R, orNYC, isBlank, fmtDate, fmtTime, formatClockTime, childrenLabel, apiErrorMessage } from "./lib";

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
// Two jobs up front (find a table, make a card); everything to read lives under Learn.
const LEARN_PATHS = ["/learn", "/map", "/field-guide", "/atlas", "/history", "/roots", "/guides", "/methods"].map((p) => R(p));
const NAV = [
  { href: R("/find"), label: t.nav.find, match: [R("/find")] },
  { href: R("/create"), label: t.nav.create, match: [R("/create")] },
  { href: R("/learn"), label: t.nav.learn, match: LEARN_PATHS },
  { href: R("/host"), label: t.nav.host, match: [R("/host")] },
];
const isActive = (loc: string, match: string[]) => match.some((m) => loc === m || loc.startsWith(`${m}/`));

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const me = useGetCurrentUser();
  const nav = NAV.map((item) => item.href === R("/host") && me.data?.user
    ? { ...item, label: t.dash.kicker }
    : item);
  return (
    <div className="min-h-[100dvh] flex flex-col" dir={t.meta.dir} lang={t.meta.locale}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:start-2 z-50 btn btn-ink btn-sm">{t.nav.skip}</a>
      {isDraftLocale && <DraftLocaleBanner />}
      <header className="no-print border-b border-[hsl(var(--rule))] bg-[hsl(var(--paper))]/95 backdrop-blur sticky top-0 z-40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 py-3">
            <Link href={R()} className="flex min-h-6 items-center gap-2.5 group" data-testid="link-home">
              <span className="font-display text-xl sm:text-2xl font-semibold leading-none">{t.brand.name}</span>
            </Link>
            <nav aria-label={t.nav.menu} className="hidden sm:block">
              <ul className="flex items-center gap-1">
                {nav.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} aria-current={isActive(loc, n.match) ? "page" : undefined}
                      className={`px-3 py-2 rounded text-sm font-medium transition-colors ${isActive(loc, n.match) ? "text-[hsl(var(--madder))] underline underline-offset-8 decoration-2" : "hover:bg-[hsl(var(--muted))]"}`}
                      data-testid={`link-nav-${n.href.split("/").pop()}`}>{n.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <nav aria-label={t.nav.menu} className="sm:hidden pb-2 min-w-0">
            <ul className="flex flex-wrap gap-x-1 gap-y-0.5">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} aria-current={isActive(loc, n.match) ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center whitespace-nowrap px-2.5 text-[13px] font-medium ${isActive(loc, n.match) ? "text-[hsl(var(--madder))] underline underline-offset-4 decoration-2" : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--ink))]"}`}>{n.label}</Link>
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

// Shown on every page while the active language pack is still waiting for native-speaker review.
export function DraftLocaleBanner() {
  return (
    <div className="no-print border-b border-[hsl(var(--rule))] bg-[hsl(var(--neutral-accent-wash))] px-4 py-2 text-sm" role="note" data-testid="banner-draft-locale">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1">
        <span>{t.i18n.draftBanner}</span>
        <span aria-hidden className="text-[hsl(var(--muted-foreground))]">/</span>
        <span lang="en" dir="ltr">{en.i18n.draftBanner}</span>
        <button type="button" lang="en" dir="ltr" className="ms-auto underline underline-offset-4" onClick={() => switchLocale("en")} data-testid="button-view-english">
          {en.i18n.viewInEnglish}
        </button>
      </div>
    </div>
  );
}

// Lists English plus approved packs only. Renders nothing until a pack is approved.
export function LanguageSwitcher({ locales = switcherLocales, current = activeLocale, onSwitch = switchLocale }: { locales?: { locale: string; label: string }[]; current?: string; onSwitch?: (code: string) => void }) {
  if (locales.length < 2) return null;
  return (
    <label className="inline-flex items-center gap-2">
      <span>{t.i18n.languageLabel}</span>
      <select className="rounded border border-[hsl(var(--rule))] bg-transparent px-2 py-1" value={current} onChange={(e) => onSwitch(e.target.value)} data-testid="select-language">
        {locales.map((l) => <option key={l.locale} value={l.locale}>{l.label}</option>)}
      </select>
    </label>
  );
}

export function Footer() {
  // Guides stay hidden until an editor has approved at least one, so the footer never links to an empty page.
  const guidesQ = useListGuides({ query: { queryKey: getListGuidesQueryKey(), staleTime: 5 * 60_000 } });
  const hasGuides = (guidesQ.data ?? []).some((g) => g.status === "approved");
  const links = [
    { href: R("/field-guide"), l: t.atlas.navLabel },
    { href: R("/roots"), l: t.roots.navLabel },
    { href: R("/numbers"), l: t.numbers.navLabel },
    ...(hasGuides ? [{ href: R("/guides"), l: t.footer.guides }] : []),
    { href: R("/methods"), l: t.footer.methods },
    { href: R("/privacy"), l: t.footer.privacy },
    { href: R("/tour"), l: t.footer.judges },
    { href: R("/developers"), l: t.footer.developers },
    { href: R("/plan"), l: t.nav.plan },
  ];
  return (
    <footer className="no-print mt-12 border-t border-[hsl(var(--rule))]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5">
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-0 text-sm leading-6 text-[hsl(var(--muted-foreground))]">
          {links.map((x) => (
            <li key={`${x.l}-${x.href}`}><Link href={x.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline" data-testid={`link-footer-${x.l.toLowerCase().replace(/\s/g, "-")}`}>{x.l}</Link></li>
          ))}
          <li><DisplayButton /></li>
          {switcherLocales.length > 1 && <li><LanguageSwitcher /></li>}
        </ul>
      </div>
    </footer>
  );
}

export function Page({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`page-container mx-auto max-w-6xl min-w-0 px-4 sm:px-6 py-8 sm:py-12 ${className}`}>{children}</div>;
}

export function PageHead({ kicker, title, lede, compact = false }: { kicker: string; title: string; lede?: string; compact?: boolean }) {
  useEffect(() => {
    const prev = document.title;
    document.title = kicker && kicker !== t.brand.name ? `${kicker} | ${t.brand.name}` : t.brand.name;
    return () => { document.title = prev; };
  }, [kicker]);
  return (
    <header className={`${compact ? "mb-4 sm:mb-8" : "mb-8"} reveal`}>
      <Kicker>{kicker}</Kicker>
      <h1 className={`font-display ${compact ? "mt-2 text-3xl" : "mt-3 text-4xl"} sm:mt-3 sm:text-5xl font-semibold leading-[1.05] max-w-3xl text-balance`}>{title}</h1>
      {lede && <p className={`${compact ? "hidden sm:block" : ""} mt-4 text-base sm:text-lg text-[hsl(var(--muted-foreground))] max-w-2xl`}>{lede}</p>}
      <div className={`rule-double ${compact ? "mt-4" : "mt-6"} sm:mt-6`} />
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
      {status === "needs_reconfirmation" && !confirmedAt ? t.trust.notConfirmedByHost : t.trust.labels[status]}
      {status === "host_confirmed" && confirmedAt && <span className="font-normal">{new Date(confirmedAt).toLocaleDateString(intlLocale, { month: "short", day: "numeric" })}</span>}
    </span>
  );
}
export function cardStatusLabel(card: Pick<WelcomeCard, "trustStatus" | "confirmedAt" | "timezone" | "isDemo">): string {
  if (card.isDemo || card.trustStatus === "sample") return t.common.sample;
  if (card.trustStatus === "public_source") return t.trust.notYetConfirmedByHost;
  if (card.trustStatus === "previous_ramadan") return t.trust.notCurrentInvitation;
  if (card.trustStatus === "cancelled_expired") return t.trust.labels.cancelled_expired;
  if (card.trustStatus === "needs_reconfirmation") {
    return card.confirmedAt ? t.trust.labels.needs_reconfirmation : t.trust.notConfirmedByHost;
  }
  if (card.trustStatus !== "host_confirmed" || !card.confirmedAt) return t.trust.notConfirmedByHost;
  const confirmedAt = new Date(card.confirmedAt);
  if (Number.isNaN(confirmedAt.getTime())) return t.trust.notConfirmedByHost;
  try {
    const date = new Intl.DateTimeFormat(intlLocale, {
      month: "short",
      day: "numeric",
      timeZone: card.timezone || "UTC",
    }).format(confirmedAt);
    return t.trust.confirmedOnDate(date);
  } catch {
    return t.trust.notConfirmedByHost;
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
  return <div className={`sample-band ${className}`} data-testid="band-sample-card">{t.common.sampleCard}</div>;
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
    <p className={`flex gap-2 text-sm text-[hsl(var(--muted-foreground))] border-s-2 border-[hsl(var(--neutral-accent))] ps-3 ${className}`} data-testid="text-trust-legend">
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
export function ErrorState({ onRetry, title = t.common.errorTitle, body = t.common.errorBody, asHeading = false }: { onRetry?: () => void; title?: string; body?: string; asHeading?: boolean }) {
  const Title = asHeading ? "h1" : "p";
  return (
    <div role="alert" className="paper-card p-6 flex gap-4 items-start">
      <AlertCircle className="text-[hsl(var(--madder))] shrink-0" aria-hidden />
      <div>
        <Title className="font-display text-xl">{title}</Title>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">{body}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
          {onRetry && <button className="btn btn-outline" onClick={onRetry} data-testid="button-retry">{t.common.retry}</button>}
          <Link href={R()} className="link-u !inline-flex !min-h-11 items-center text-sm" data-testid="link-error-home">{t.common.goHome}</Link>
        </div>
      </div>
    </div>
  );
}
export function EmptyState({ title, body, children, asHeading = false }: { title: string; body?: string; children?: ReactNode; asHeading?: boolean }) {
  const Title = asHeading ? "h1" : "p";
  return (
    <div className="paper-card p-8 text-center">
        <Title className="font-display text-2xl mt-3">{title}</Title>
        {body && <p className="text-[hsl(var(--muted-foreground))] mt-2 max-w-md mx-auto">{body}</p>}
        {children && <div className="mt-5 flex flex-wrap gap-3 justify-center">{children}</div>}
    </div>
  );
}
export function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-[hsl(var(--muted))] ${className}`} aria-hidden />;
}
export function CardSkeleton({ silent = false }: { silent?: boolean }) {
  return (
    <div className="paper-card p-6 space-y-3" role={silent ? undefined : "status"} aria-hidden={silent || undefined}>
      {!silent && <span className="sr-only">{t.common.loading}</span>}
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
function Row({ label, label2, dir, lang, value, testId, extra }: { label: string; label2?: string; dir?: "ltr" | "rtl"; lang?: string; value?: string | null; testId: string; extra?: ReactNode }) {
  const blank = isBlank(value);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-x-4 gap-y-0.5 py-2.5 border-b border-dotted border-[hsl(var(--rule))] last:border-0">
      <dt className="text-sm font-semibold">
        {label}
        {label2 && <span lang={lang} dir={dir} className="block text-xs font-normal text-[hsl(var(--muted-foreground))]">{label2}</span>}
      </dt>
      <dd className={blank ? "text-[hsl(var(--muted-foreground))] italic" : ""} data-testid={`text-${testId}`}>{orNYC(value)}{extra}</dd>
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
function Section({ n, title, title2, dir, lang, level = "h3", intro, children }: { intro?: string; level?: "h2" | "h3"; n: string; title: string; title2?: string; dir?: "ltr" | "rtl"; lang?: string; children: ReactNode }) {
  const Heading = level;
  return (
    <section className="pt-6">
      <Heading className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 font-display text-2xl font-semibold">
        {n && <span className="font-mono text-xs text-[hsl(var(--madder))] tracking-widest">{n}</span>}
        <span>{title}</span>
        {title2 && <span lang={lang} dir={dir} className="w-full text-sm font-sans font-normal text-[hsl(var(--muted-foreground))]">{title2}</span>}
      </Heading>
      {intro && <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">{intro}</p>}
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
  const base = card.costType === "unknown" ? "" : t.card.costTypes[card.costType] ?? (card.costType ? card.costType : "");
  const note = card.costNote?.trim();
  if (card.costType === "free" && note && /^free\b/i.test(note)) return note;
  return [base, note].filter(Boolean).join(". ") || null;
}
export function regText(card: Pick<WelcomeCard, "registrationType">) {
  if (!card.registrationType || card.registrationType === "unknown") return null;
  return t.card.regTypes[card.registrationType] ?? card.registrationType;
}

const LINK_REG = new Set(["link", "required_link", "external"]);
/** The organizer's own registration link, shown only for current cards that need one. */
function RegistrationLink({ card }: { card: WelcomeCard }) {
  if (!LINK_REG.has(card.registrationType) || card.trustStatus === "previous_ramadan" || card.trustStatus === "cancelled_expired") return null;
  const url = card.registrationUrl?.trim();
  if (!url || !/^https?:\/\//.test(url)) return <span className="block text-sm text-[hsl(var(--muted-foreground))] not-italic">{t.card.regLinkMissing}</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-2 !inline-flex not-italic" data-testid="link-register">
      {t.card.regLinkCta}<ExternalLink size={14} aria-hidden />
    </a>
  );
}

type WelcomeRowSpec = {
  label: string;
  label2?: string;
  dir?: "ltr" | "rtl";
  lang?: string;
  value?: string | null;
  testId: string;
  extra?: ReactNode;
};

function knownRows(rows: WelcomeRowSpec[]): ReactNode[] {
  return rows
    .filter((row) => !isBlank(row.value))
    .map((row) => <Row key={row.testId} {...row} />);
}

export function WelcomeCardView({ card, compact = false, preview = false, titleAs = "h2" }: { card: WelcomeCard; compact?: boolean; preview?: boolean; titleAs?: "h1" | "h2" }) {
  const Title = titleAs;
  // Sections sit one level under the card title, so no level is skipped.
  const sub = titleAs === "h1" ? "h2" : "h3";
  const SubHeading = sub;
  const tz = card.timezone;
  const bi = useApprovedBilingualPack((card as WelcomeCard & { secondaryLanguage?: string | null }).secondaryLanguage);
  const cityRegion = [card.city, card.region].filter(Boolean).join(", ");
  const addressIncludesCity = Boolean(
    card.city && card.publicAddress?.toLocaleLowerCase().includes(card.city.toLocaleLowerCase()),
  );
  const canComeRows: WelcomeRowSpec[] = [
    { label: t.card.whoIsWelcome, label2: bi?.whoIsWelcome, dir: bi?.dir, lang: bi?.locale, value: welcomeList(card), testId: "who" },
    { label: t.card.cost, label2: bi?.cost, dir: bi?.dir, lang: bi?.locale, value: costText(card), testId: "cost" },
    { label: t.card.registration, label2: bi?.registration, dir: bi?.dir, lang: bi?.locale, value: regText(card), testId: "registration", extra: <RegistrationLink card={card} /> },
    { label: t.card.languages, label2: bi?.languages, dir: bi?.dir, lang: bi?.locale, value: card.languages.join(", "), testId: "languages" },
    { label: t.card.children, label2: bi?.children, dir: bi?.dir, lang: bi?.locale, value: childrenLabel(card.childrenPolicy) === t.common.notYetConfirmed ? null : childrenLabel(card.childrenPolicy), testId: "children" },
  ];
  const arrivalRows: WelcomeRowSpec[] = [
    { label: t.card.arrival, label2: bi?.arrival, dir: bi?.dir, lang: bi?.locale, value: card.arrivalNote, testId: "arrival" },
    { label: t.card.entrance, label2: bi?.entrance, dir: bi?.dir, lang: bi?.locale, value: card.entranceNote, testId: "entrance" },
    { label: t.card.comingAlone, label2: bi?.comingAlone, dir: bi?.dir, lang: bi?.locale, value: card.comingAloneNote, testId: "alone" },
    { label: t.card.dress, label2: bi?.dress, dir: bi?.dir, lang: bi?.locale, value: card.dressNote, testId: "dress" },
  ];
  const helpRows: WelcomeRowSpec[] = [
    { label: t.card.welcomeContact, label2: bi?.welcomeContact, dir: bi?.dir, lang: bi?.locale, value: card.welcomeContactRole, testId: "greeter" },
    { label: t.card.publicContact, label2: bi?.publicContact, dir: bi?.dir, lang: bi?.locale, value: card.publicContactChannel, testId: "contact" },
  ];
  const foodRows: WelcomeRowSpec[] = [
    { label: t.card.food, label2: bi?.food, dir: bi?.dir, lang: bi?.locale, value: card.foodDietaryNote, testId: "food" },
  ];
  const travelRows: WelcomeRowSpec[] = compact ? [] : [
    { label: t.card.parking, label2: bi?.parking, dir: bi?.dir, lang: bi?.locale, value: card.parkingTransitNote, testId: "parking" },
  ];
  const accessRows = [
    { label: t.card.stepFree, label2: bi?.stepFree, value: card.accessibilityStepFree, testId: "stepfree" },
    { label: t.card.restroom, label2: bi?.restroom, value: card.accessibilityRestroom, testId: "restroom" },
    { label: t.card.seating, label2: bi?.seating, value: card.accessibilitySeating, testId: "seating" },
  ];
  // The support section carries the same information with links, so the plain row steps aside.
  const support = supportFor(card);
  if (!support && card.helpNeeded?.trim() && card.trustStatus !== "previous_ramadan" && card.trustStatus !== "cancelled_expired") {
    helpRows.push({ label: t.card.howToHelp, value: card.helpNeeded.trim(), testId: "help-needed" });
  }
  const unknownGroups = [
    { label: t.card.whenThere, fields: arrivalRows.filter((row) => isBlank(row.value)).map((row) => row.label) },
    { label: t.card.canIcome, fields: canComeRows.filter((row) => isBlank(row.value)).map((row) => row.label) },
    { label: t.card.whoHelps, fields: helpRows.filter((row) => row.testId !== "help-needed" && isBlank(row.value)).map((row) => row.label) },
    { label: t.card.access, fields: accessRows.filter((row) => row.value !== "confirmed").map((row) => row.label) },
    { label: t.card.foodTitle, fields: foodRows.filter((row) => isBlank(row.value)).map((row) => row.label) },
    { label: t.card.gettingThere, fields: travelRows.filter((row) => isBlank(row.value)).map((row) => row.label) },
  ].filter((group) => group.fields.length > 0);
  const arrivalContent = knownRows(arrivalRows);
  const canComeContent = knownRows(canComeRows);
  const helpContent = knownRows(helpRows);
  const foodContent = knownRows(foodRows);
  const travelContent = knownRows(travelRows);
  const knownAccess = accessRows.filter((row) => row.value === "confirmed");
  return (
    <article className="paper-card min-w-0 relative overflow-hidden" data-testid={`card-welcome-${card.slug}`}>
      {card.isDemo && <SampleBand />}
      {!card.isDemo && (
        <div className="flex flex-wrap items-center gap-2 px-5 pt-4 sm:px-8">
          <TrustBadge status={card.trustStatus} confirmedAt={card.confirmedAt} />
          {/* Skip the status line when it would repeat the badge. */}
          {cardStatusLabel(card) !== (card.trustStatus === "needs_reconfirmation" && !card.confirmedAt ? t.trust.notConfirmedByHost : t.trust.labels[card.trustStatus]) && <CardStatusText card={card} />}
          {(card.trustStatus === "public_source" || card.trustStatus === "previous_ramadan") && card.publicSourceUrl && /^https?:\/\//i.test(card.publicSourceUrl) && (
            <a className="text-sm underline underline-offset-4" href={card.publicSourceUrl} target="_blank" rel="noopener noreferrer" data-testid="link-card-source">
              {t.trust.organizerAnnouncement}
            </a>
          )}
        </div>
      )}
      <div className="welcome-card-content min-w-0 p-5 sm:p-8 relative">
        <CapacityBand status={card.capacityStatus} className="mt-4" />
        <CardSeal className="mt-6 text-[hsl(var(--verdigris))]" />
        <Title className={`font-display mt-4 text-3xl sm:text-[2.6rem] max-[320px]:text-2xl font-semibold leading-[1.05] text-balance ${preview && isBlank(card.title) ? "text-[hsl(var(--muted-foreground))] font-normal" : ""}`} data-testid="text-card-title">
          {isBlank(card.title) ? (preview ? t.maker.previewTitle : t.common.notYetConfirmed) : card.title}
        </Title>
        <p className="mt-2 text-[hsl(var(--muted-foreground))]">{t.card.hostedBy} <span className={`font-semibold ${preview && isBlank(card.hostOrganization) ? "text-[hsl(var(--muted-foreground))] font-normal" : "text-[hsl(var(--ink))]"}`} data-testid="text-card-host">{preview && isBlank(card.hostOrganization) ? t.maker.previewHost : orNYC(card.hostOrganization)}</span></p>

        <div className="mt-6 grid sm:grid-cols-2 gap-4 rule-double pt-5">
          <div className="flex gap-3">
            <Clock className="text-[hsl(var(--madder))] shrink-0 mt-1" size={20} aria-hidden />
            <div>
              <p className="kicker">{t.card.when}</p>
              {bi && <p lang={bi.locale} dir={bi.dir} className="text-xs text-[hsl(var(--muted-foreground))]">{bi.when}</p>}
              <p className="font-semibold" data-testid="text-card-date">{fmtDate(card.startsAt, tz)}</p>
              <p>{fmtTime(card.startsAt, tz)}{card.endsAt ? t.card.timeRangeTo(fmtTime(card.endsAt, tz)) : ""}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <MapPin className="text-[hsl(var(--madder))] shrink-0 mt-1" size={20} aria-hidden />
            <div>
              <p className="kicker">{t.card.where}</p>
              {bi && <p lang={bi.locale} dir={bi.dir} className="text-xs text-[hsl(var(--muted-foreground))]">{bi.where}</p>}
              <p className="font-semibold" data-testid="text-card-venue">{orNYC(card.venueName)}</p>
              {card.venueType === "private_home" ? <p>{t.maker.privateHome}{card.city ? ` · ${card.city}${card.region ? `, ${card.region}` : ""}` : ""}</p> : <p className={isBlank(card.publicAddress) ? "italic text-[hsl(var(--muted-foreground))]" : ""}>{orNYC(card.publicAddress)}</p>}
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

        {arrivalContent.length > 0 && <Section level={sub} n="01" title={t.card.whenThere} title2={bi?.whenThere} dir={bi?.dir} lang={bi?.locale}>{arrivalContent}</Section>}
        {canComeContent.length > 0 && <Section level={sub} n="02" title={t.card.canIcome} title2={bi?.canICome} dir={bi?.dir} lang={bi?.locale}>{canComeContent}</Section>}
        {helpContent.length > 0 && <Section level={sub} n="03" title={t.card.whoHelps} title2={bi?.whoHelps} dir={bi?.dir} lang={bi?.locale}>{helpContent}</Section>}
        {support && (
          <section className="pt-6" data-testid="section-support">
            <SubHeading className="font-display text-2xl font-semibold">{t.card.supportTitle}</SubHeading>
            <ul className="mt-2 divide-y divide-[hsl(var(--rule))]">
              {support.opportunities.map((o) => (
                <li key={o.type} className="py-3">
                  <p className="font-semibold">{o.label}</p>
                  <p className="text-sm">{o.description}</p>
                  {o.opensOn && <p className="text-sm text-[hsl(var(--muted-foreground))]">{t.card.supportOpens(o.opensOn)}</p>}
                  <a href={o.url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-2 !min-h-11" data-testid={`link-support-${o.type}`}>
                    {o.cta}<ExternalLink size={14} aria-hidden /><span className="sr-only"> {t.card.supportNewTab}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">{t.card.supportManagedBy(support.organization)}</p>
          </section>
        )}
        {knownAccess.length > 0 && (
          <section className="pt-6">
            <SubHeading className="font-display text-2xl font-semibold">{t.card.access}</SubHeading>
            <ul className="mt-2">
              {knownAccess.map((row) => <AccessRow key={row.testId} label={row.label} label2={row.label2} dir={bi?.dir} lang={bi?.locale} value={row.value} testId={row.testId} />)}
            </ul>
          </section>
        )}
        {foodContent.length > 0 && <Section level={sub} n="04" title={t.card.foodTitle}>{foodContent}</Section>}
        {travelContent.length > 0 && <Section level={sub} n="" title={t.card.gettingThere}>{travelContent}</Section>}
        {unknownGroups.length > 0 && (
          <details className="mt-6 border-t border-[hsl(var(--rule))]" data-testid="card-questions">
            <summary className="cursor-pointer py-3 font-semibold">{t.card.checkBefore}</summary>
            <Section level={sub} n="" title={t.common.notYetConfirmed} intro={t.card.unknownIntro}>
              {unknownGroups.map((group) => (
                <div key={group.label} className="grid grid-cols-1 gap-x-4 gap-y-0.5 border-b border-dotted border-[hsl(var(--rule))] py-2.5 last:border-0 sm:grid-cols-[11rem_1fr]">
                  <dt className="text-sm font-semibold">{group.label}</dt>
                  <dd>{group.fields.join(", ")}</dd>
                </div>
              ))}
            </Section>
          </details>
        )}
      </div>
    </article>
  );
}

/* ---------- Auth panel ---------- */
function GoogleMark() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 48 48" className="shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

/** Finishes a first-time Google sign-in by asking for the organization name. */
function GoogleFinish({ onDone }: { onDone: () => void }) {
  const pending = useGetGooglePending();
  const finish = useFinishGoogleSignUp();
  const [org, setOrg] = useState("");
  if (pending.isLoading || !pending.data?.email) return null;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        finish.mutate({ data: { organizationName: org } }, { onSuccess: onDone });
      }}
    >
      <p className="text-sm">{t.host.googleFinish(pending.data.email)}</p>
      <div>
        <label className="field-label" htmlFor="g-org">{t.host.org}</label>
        <input id="g-org" type="text" autoComplete="organization" className="field" required minLength={2} value={org} onChange={(e) => setOrg(e.target.value)} data-testid="input-google-org" />
      </div>
      {finish.error && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{apiErrorMessage(finish.error, t.common.errorTitle)}</p>}
      <button className="btn btn-primary w-full" disabled={finish.isPending || org.trim().length < 2} data-testid="button-google-finish">
        {finish.isPending ? t.common.loading : t.host.createAccount}
      </button>
    </form>
  );
}

/** Email and password, kept for hosts who already use them. */
function PasswordForm({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [org, setOrg] = useState("");
  const login = useLoginHost();
  const register = useRegisterHost();
  const busy = login.isPending || register.isPending;
  const err = login.error || register.error;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "login") login.mutate({ data: { email, password } }, { onSuccess: onDone });
    else register.mutate({ data: { email, password, organizationName: org } }, { onSuccess: onDone });
  };
  return (
    <div className="space-y-5">
      <div role="tablist" className="inline-flex rounded border border-[hsl(var(--rule))] p-1 bg-[hsl(var(--paper))]">
        {(["login", "register"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} data-testid={`tab-${m}`}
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
    </div>
  );
}

/**
 * One sign-in for new and returning hosts: Google, or a 6-digit code by email, with no password to make.
 * Each method appears only when the server has it configured; email and password is the fallback.
 */
export function AuthPanel({ onDone }: { onDone?: () => void }) {
  const qc = useQueryClient();
  const providers = useGetAuthProviders();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [org, setOrg] = useState("");
  const [needsOrg, setNeedsOrg] = useState(false);
  const [usePassword, setUsePassword] = useState(false);
  const request = useRequestSignInCode();
  const verify = useVerifySignInCode();
  const signin = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("signin") : null;
  const done = () => {
    qc.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() });
    onDone?.();
  };

  if (providers.isLoading) return <div className="space-y-3"><Bone className="h-10" /><Bone className="h-10" /></div>;
  const google = !!providers.data?.google;
  const codes = !!providers.data?.emailDelivery;

  if (signin === "google-finish") return <GoogleFinish onDone={done} />;

  const sendCode = (e?: FormEvent) => {
    e?.preventDefault();
    request.mutate({ data: { email } }, { onSuccess: () => { setStep("code"); setCode(""); setNeedsOrg(false); } });
  };
  const submitCode = (e: FormEvent) => {
    e.preventDefault();
    verify.mutate(
      { data: { email, code, ...(needsOrg && org.trim() ? { organizationName: org.trim() } : {}) } },
      { onSuccess: (r) => (r.status === "needs_organization" ? setNeedsOrg(true) : done()) },
    );
  };

  return (
    <div className="space-y-6">
      {signin === "google-error" && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{t.host.googleError}</p>}
      {google && (
        <a href="/api/auth/google/start" className="btn btn-outline w-full gap-3" data-testid="button-google">
          <GoogleMark /> {t.host.google}
        </a>
      )}
      {codes && !usePassword && (
        <>
          {google && <p className="text-center text-xs uppercase tracking-wider text-[hsl(var(--muted-foreground))]">{t.host.or}</p>}
          {step === "email" ? (
            <form onSubmit={sendCode} className="space-y-4" noValidate>
              <div>
                <label className="field-label" htmlFor="code-email">{t.host.email}</label>
                <input id="code-email" type="email" inputMode="email" autoComplete="email" className="field" required value={email} onChange={(e) => setEmail(e.target.value)} data-testid="input-code-email" />
                <p className="field-hint">{t.host.codeHint}</p>
              </div>
              {request.error && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{apiErrorMessage(request.error, t.common.errorTitle)}</p>}
              <button className="btn btn-primary w-full" disabled={request.isPending || !email.includes("@")} data-testid="button-send-code">
                {request.isPending ? t.common.loading : t.host.sendCode}
              </button>
            </form>
          ) : (
            <form onSubmit={submitCode} className="space-y-4" noValidate>
              <p role="status" className="text-sm">{t.host.codeSent(email)}</p>
              <div>
                <label className="field-label" htmlFor="code">{t.host.codeLabel}</label>
                <input id="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} autoFocus
                  className="field text-center text-2xl tracking-[0.5em] font-semibold tabular-nums" value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} data-testid="input-code" />
              </div>
              {needsOrg && (
                <div>
                  <p className="text-sm mb-2">{t.host.newHere}</p>
                  <label className="field-label" htmlFor="code-org">{t.host.org}</label>
                  <input id="code-org" type="text" autoComplete="organization" className="field" required minLength={2} autoFocus value={org} onChange={(e) => setOrg(e.target.value)} data-testid="input-code-org" />
                </div>
              )}
              {verify.error && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{apiErrorMessage(verify.error, t.common.errorTitle)}</p>}
              <button className="btn btn-primary w-full" disabled={verify.isPending || code.length !== 6 || (needsOrg && org.trim().length < 2)} data-testid="button-verify-code">
                {verify.isPending ? t.common.loading : needsOrg ? t.host.createAccount : t.host.login}
              </button>
              <div className="flex justify-between text-sm">
                <button type="button" className="link-u" onClick={() => { setStep("email"); verify.reset(); }} data-testid="button-change-email">{t.host.changeEmail}</button>
                <button type="button" className="link-u" onClick={() => sendCode()} disabled={request.isPending} data-testid="button-resend-code">{t.host.resendCode}</button>
              </div>
            </form>
          )}
        </>
      )}
      {codes ? (
        usePassword ? (
          <div className="space-y-4">
            <PasswordForm onDone={done} />
            <button type="button" className="link-u text-sm" onClick={() => setUsePassword(false)} data-testid="button-use-code">{t.host.useCode}</button>
          </div>
        ) : (
          <button type="button" className="link-u text-sm" onClick={() => setUsePassword(true)} data-testid="button-use-password">{t.host.usePassword}</button>
        )
      ) : (
        <>
          {google && <p className="text-center text-xs uppercase tracking-wider text-[hsl(var(--muted-foreground))]">{t.host.or}</p>}
          <PasswordForm onDone={done} />
        </>
      )}
    </div>
  );
}
