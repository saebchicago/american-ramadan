import type { ReactNode } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Printer } from "lucide-react";
import { useGetCard, getGetCardQueryKey, type WelcomeCard } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { useApprovedBilingualPack } from "@/i18n/bilingual";
import { R, orNYC, fmtDate, fmtTime, formatClockTime, typeLabel, childrenLabel } from "../lib";
import { CardStatusText, SampleBand, ErrorState, EmptyState, CardSkeleton, welcomeList, costText, regText } from "../components";

function useCardOrState() {
  const { slug } = useParams<{ slug: string }>();
  const q = useGetCard(slug, { query: { enabled: !!slug, queryKey: getGetCardQueryKey(slug) } });
  return { slug, q };
}

function Toolbar({ slug }: { slug: string }) {
  return (
    <div className="no-print flex items-center justify-between gap-3 max-w-[8.5in] mx-auto px-4 py-4">
      <Link href={R(`/c/${slug}`)} className="btn btn-ghost btn-sm" data-testid="link-back-card"><ArrowLeft size={15} aria-hidden className="rtl:-scale-x-100" />{t.common.back}</Link>
      <button className="btn btn-primary" onClick={() => window.print()} data-testid="button-print"><Printer size={16} aria-hidden />{t.common.print}</button>
    </div>
  );
}

function Wrap({ slug, render }: { slug: string; render: (c: WelcomeCard) => ReactNode }) {
  const { q } = useCardOrState();
  return (
    <div className="min-h-[100dvh] bg-[hsl(var(--muted))] pb-10 print:bg-white print:p-0">
      <Toolbar slug={slug} />
      <div className="px-4">
        {q.isLoading ? <div className="max-w-[8.5in] mx-auto"><CardSkeleton /></div> : q.isError && (q.error as { status?: number } | null)?.status !== 404 ? <div className="max-w-[8.5in] mx-auto"><ErrorState asHeading onRetry={() => q.refetch()} /></div> : !q.data ? <div className="max-w-[8.5in] mx-auto"><EmptyState asHeading title={t.card.notFound} body={t.common.notFoundBody}><Link href={R("/find")} className="btn btn-primary">{t.nav.find}</Link></EmptyState></div> : render(q.data)}
      </div>
    </div>
  );
}

const L = ({ k, k2, dir, lang, v }: { k: string; k2?: string; dir?: "ltr" | "rtl"; lang?: string; v?: string | null }) => (
  <div className="py-1.5 border-b border-dotted border-[hsl(var(--rule))]">
    <dt className="text-[10pt] font-semibold">
      {k}
      {k2 && <span lang={lang} dir={dir} className="block text-[9pt] font-normal text-[hsl(var(--muted-foreground))]">{k2}</span>}
    </dt>
    <dd className={`text-[11pt] ${!v ? "italic text-[hsl(var(--muted-foreground))]" : ""}`}>{orNYC(v)}</dd>
  </div>
);

function FlyerSheet({ c }: { c: WelcomeCard }) {
  const bi = useApprovedBilingualPack((c as WelcomeCard & { secondaryLanguage?: string | null }).secondaryLanguage);
  return (
    <article className="print-sheet bg-[hsl(var(--ivory))] mx-auto w-full max-w-[8.5in] min-h-[10.2in] shadow-xl p-[0.55in] flex flex-col relative overflow-hidden" data-testid="sheet-flyer">
      {c.isDemo && <SampleBand className="-mx-[0.55in] -mt-[0.55in] px-[0.55in]" />}
      <div className="flex items-center justify-between mt-2">
        <p className="kicker">{typeLabel(c.gatheringType)}</p>
        {!c.isDemo && <CardStatusText card={c} className="text-end" />}
      </div>
      <p className="font-display italic text-2xl mt-6 text-[hsl(var(--madder))]">{c.trustStatus === "previous_ramadan" ? t.flyer.pastRecord : t.flyer.everyoneWelcome}</p>
      <h1 className="font-display text-[34pt] leading-[1.02] font-semibold mt-2">{c.title}</h1>
      <p className="mt-2 text-lg">{c.hostOrganization}</p>
      <div className="rule-double my-5" />
      <div className="grid grid-cols-2 gap-6 text-[13pt]">
        <div>
          <p className="kicker">{t.card.when}</p>
          {bi && <p lang={bi.locale} dir={bi.dir} className="text-[9pt] text-[hsl(var(--muted-foreground))]">{bi.when}</p>}
          <p className="font-semibold">{fmtDate(c.startsAt, c.timezone)}</p>
          <p>{fmtTime(c.startsAt, c.timezone)}</p>
        </div>
        <div>
          <p className="kicker">{t.card.where}</p>
          {bi && <p lang={bi.locale} dir={bi.dir} className="text-[9pt] text-[hsl(var(--muted-foreground))]">{bi.where}</p>}
          <p className="font-semibold">{c.venueName}</p>
          <p>{c.venueType === "private_home" ? [c.city, c.region].filter(Boolean).join(", ") : c.publicAddress}</p>
        </div>
      </div>
      {c.iftarTime && <p className="mt-4 text-sm"><span className="font-semibold">{t.ramadan.iftarTitle}: {formatClockTime(c.iftarTime.maghribTime)}.</span> {t.ramadan.iftarLabel}</p>}
      <div className="grid grid-cols-2 gap-x-8 mt-6 flex-1">
        <section>
          <h2 className="font-display text-xl font-semibold mb-1">
            {t.card.canIcome}
            {bi && <span lang={bi.locale} dir={bi.dir} className="block text-sm font-sans font-normal text-[hsl(var(--muted-foreground))]">{bi.canICome}</span>}
          </h2>
          <dl>
            <L k={t.card.whoIsWelcome} k2={bi?.whoIsWelcome} dir={bi?.dir} lang={bi?.locale} v={welcomeList(c)} />
            <L k={t.card.cost} k2={bi?.cost} dir={bi?.dir} lang={bi?.locale} v={costText(c)} />
            <L k={t.card.registration} k2={bi?.registration} dir={bi?.dir} lang={bi?.locale} v={regText(c)} />
            <L k={t.card.children} k2={bi?.children} dir={bi?.dir} lang={bi?.locale} v={c.childrenPolicy ? childrenLabel(c.childrenPolicy) : null} />
          </dl>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold mb-1">
            {t.card.whenThere}
            {bi && <span lang={bi.locale} dir={bi.dir} className="block text-sm font-sans font-normal text-[hsl(var(--muted-foreground))]">{bi.whenThere}</span>}
          </h2>
          <dl>
            <L k={t.card.entrance} k2={bi?.entrance} dir={bi?.dir} lang={bi?.locale} v={c.entranceNote} />
            <L k={t.card.dress} k2={bi?.dress} dir={bi?.dir} lang={bi?.locale} v={c.dressNote} />
            <L k={t.card.welcomeContact} k2={bi?.welcomeContact} dir={bi?.dir} lang={bi?.locale} v={c.welcomeContactRole} />
            <L k={t.card.stepFree} k2={bi?.stepFree} dir={bi?.dir} lang={bi?.locale} v={c.accessibilityStepFree === "confirmed" ? t.common.confirmed : null} />
          </dl>
        </section>
      </div>
      <div className="flex items-end justify-between gap-6 mt-6 pt-4 border-t border-[hsl(var(--rule))]">
        <p className="text-[8.5pt] max-w-[4.6in] text-[hsl(var(--muted-foreground))]">{t.trust.legend}</p>
        <div className="text-center shrink-0"><img src={`/api/cards/${c.slug}/qr`} alt={t.card.qrAlt} className="w-[1.3in] h-[1.3in]" /><p className="text-[8pt] mt-1">{t.flyer.scan}</p></div>
      </div>
    </article>
  );
}

export function FlyerPage() {
  const { slug } = useCardOrState();
  return <Wrap slug={slug} render={(c) => <FlyerSheet c={c} />} />;
}

function DoorSignSheet({ c }: { c: WelcomeCard }) {
  const bi = useApprovedBilingualPack((c as WelcomeCard & { secondaryLanguage?: string | null }).secondaryLanguage);
  return (
    <article className="print-sheet door-sign-sheet bg-[hsl(var(--ivory))] mx-auto w-full max-w-[8.5in] min-h-[10.2in] shadow-xl p-[0.6in] flex flex-col items-center text-center relative overflow-hidden" data-testid="sheet-door-sign">
      {c.isDemo && <SampleBand className="absolute inset-x-0 top-0 text-start" />}
      {!c.isDemo && <CardStatusText card={c} className="door-sign-status relative mt-3" />}
      <h1 className="door-sign-welcome font-display text-[38pt] sm:text-[42pt] leading-[1.04] font-semibold mt-6 max-w-[6.5in] relative text-balance">{c.trustStatus === "previous_ramadan" ? t.flyer.pastRecord : t.doorSign.heading}</h1>
      {bi && <p lang={bi.locale} dir={bi.dir} className="mt-3 text-2xl font-semibold max-w-[6in] relative text-[hsl(var(--madder))]">{bi.doorSignHeading}</p>}
      <p className="door-sign-detail mt-3 text-lg max-w-[5.5in] relative text-[hsl(var(--muted-foreground))]">{t.doorSign.sub}</p>
      {bi && <p lang={bi.locale} dir={bi.dir} className="door-sign-detail mt-1 text-base max-w-[5.5in] relative text-[hsl(var(--muted-foreground))]">{bi.doorSignSub}</p>}
      <div className="door-sign-qr-frame mt-8 p-4 bg-white border-4 border-black relative">
        <img src={`/api/cards/${c.slug}/qr`} alt={t.card.qrAlt} className="door-sign-qr w-[3.4in] h-[3.4in] max-w-full" data-testid="img-qr" />
      </div>
      <p data-card-title className="door-sign-event-title font-display text-2xl mt-6 relative">{c.title}</p>
      <p className="door-sign-detail relative">{c.hostOrganization}</p>
      <p className="door-sign-url mt-2 font-mono relative">{window.location.host}{R(`/c/${c.slug}`)}</p>
    </article>
  );
}

export function DoorSignPage() {
  const { slug } = useCardOrState();
  return <Wrap slug={slug} render={(c) => <DoorSignSheet c={c} />} />;
}
