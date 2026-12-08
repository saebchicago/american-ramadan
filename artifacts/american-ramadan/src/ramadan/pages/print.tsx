import type { ReactNode } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Printer } from "lucide-react";
import { useGetCard, getGetCardQueryKey, type WelcomeCard } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { useApprovedBilingualPack } from "@/i18n/bilingual";
import { R, orNYC, fmtDate, fmtTime, typeLabel, childrenLabel } from "../lib";
import { Star, SampleBadge, TrustBadge, ErrorState, CardSkeleton, welcomeList, costText, regText } from "../components";

function useCardOrState() {
  const { slug } = useParams<{ slug: string }>();
  const q = useGetCard(slug, { query: { enabled: !!slug, queryKey: getGetCardQueryKey(slug) } });
  return { slug, q };
}

function Toolbar({ slug }: { slug: string }) {
  return (
    <div className="no-print flex items-center justify-between gap-3 max-w-[8.5in] mx-auto px-4 py-4">
      <Link href={R(`/c/${slug}`)} className="btn btn-ghost btn-sm" data-testid="link-back-card"><ArrowLeft size={15} aria-hidden />{t.common.back}</Link>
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
        {q.isLoading ? <div className="max-w-[8.5in] mx-auto"><CardSkeleton /></div> : q.isError || !q.data ? <div className="max-w-[8.5in] mx-auto"><ErrorState onRetry={() => q.refetch()} /></div> : render(q.data)}
      </div>
    </div>
  );
}

const L = ({ k, k2, dir, v }: { k: string; k2?: string; dir?: "ltr" | "rtl"; v?: string | null }) => (
  <div className="py-1.5 border-b border-dotted border-[hsl(var(--rule))]">
    <dt className="text-[10pt] font-semibold">
      {k}
      {k2 && <span dir={dir} className="block text-[9pt] font-normal text-[hsl(var(--muted-foreground))]">{k2}</span>}
    </dt>
    <dd className={`text-[11pt] ${!v ? "italic opacity-70" : ""}`}>{orNYC(v)}</dd>
  </div>
);

function FlyerSheet({ c }: { c: WelcomeCard }) {
  const bi = useApprovedBilingualPack((c as WelcomeCard & { secondaryLanguage?: string | null }).secondaryLanguage);
  return (
    <article className="print-sheet bg-[hsl(var(--ivory))] mx-auto w-full max-w-[8.5in] min-h-[10.2in] shadow-xl p-[0.55in] flex flex-col relative overflow-hidden" data-testid="sheet-flyer">
      <div className="absolute top-0 inset-x-0 h-3 bg-[hsl(var(--madder))]" />
      <div className="flex items-center justify-between mt-2">
        <p className="kicker">{typeLabel(c.gatheringType)}</p>
        <div className="flex flex-col items-end gap-1">
          <div className="flex gap-2">{c.isDemo && <SampleBadge />}<TrustBadge status={c.trustStatus} confirmedAt={c.confirmedAt} /></div>
          {bi?.trustLabels[c.trustStatus] && <span dir={bi.dir} className="text-[8.5pt] text-[hsl(var(--muted-foreground))]">{bi.trustLabels[c.trustStatus]}</span>}
        </div>
      </div>
      <p className="font-display italic text-2xl mt-6 text-[hsl(var(--madder))]">{t.flyer.everyoneWelcome}</p>
      <h1 className="font-display text-[34pt] leading-[1.02] font-semibold mt-2">{c.title}</h1>
      <p className="mt-2 text-lg">{c.hostOrganization}</p>
      <div className="rule-double my-5" />
      <div className="grid grid-cols-2 gap-6 text-[13pt]">
        <div>
          <p className="kicker">{t.card.when}</p>
          {bi && <p dir={bi.dir} className="text-[9pt] text-[hsl(var(--muted-foreground))]">{bi.when}</p>}
          <p className="font-semibold">{fmtDate(c.startsAt, c.timezone)}</p>
          <p>{fmtTime(c.startsAt, c.timezone)}</p>
        </div>
        <div>
          <p className="kicker">{t.card.where}</p>
          {bi && <p dir={bi.dir} className="text-[9pt] text-[hsl(var(--muted-foreground))]">{bi.where}</p>}
          <p className="font-semibold">{c.venueName}</p>
          <p>{c.publicAddress}</p>
        </div>
      </div>
      {c.iftarTime && <p className="mt-4 text-sm"><span className="font-semibold">{t.ramadan.iftarTitle}: {c.iftarTime.maghribTime}.</span> {t.ramadan.iftarLabel}</p>}
      <div className="grid grid-cols-2 gap-x-8 mt-6 flex-1">
        <dl>
          <p className="font-display text-xl font-semibold mb-1">
            {t.card.canIcome}
            {bi && <span dir={bi.dir} className="block text-sm font-sans font-normal text-[hsl(var(--muted-foreground))]">{bi.canICome}</span>}
          </p>
          <L k={t.card.whoIsWelcome} k2={bi?.whoIsWelcome} dir={bi?.dir} v={welcomeList(c)} />
          <L k={t.card.cost} k2={bi?.cost} dir={bi?.dir} v={costText(c)} />
          <L k={t.card.registration} k2={bi?.registration} dir={bi?.dir} v={regText(c)} />
          <L k={t.card.children} k2={bi?.children} dir={bi?.dir} v={c.childrenPolicy ? childrenLabel(c.childrenPolicy) : null} />
        </dl>
        <dl>
          <p className="font-display text-xl font-semibold mb-1">
            {t.card.whenThere}
            {bi && <span dir={bi.dir} className="block text-sm font-sans font-normal text-[hsl(var(--muted-foreground))]">{bi.whenThere}</span>}
          </p>
          <L k={t.card.entrance} k2={bi?.entrance} dir={bi?.dir} v={c.entranceNote} />
          <L k={t.card.dress} k2={bi?.dress} dir={bi?.dir} v={c.dressNote} />
          <L k={t.card.welcomeContact} k2={bi?.welcomeContact} dir={bi?.dir} v={c.welcomeContactRole} />
          <L k={t.card.stepFree} k2={bi?.stepFree} dir={bi?.dir} v={c.accessibilityStepFree === "confirmed" ? t.common.confirmed : null} />
        </dl>
      </div>
      <div className="flex items-end justify-between gap-6 mt-6 pt-4 border-t border-[hsl(var(--rule))]">
        <p className="text-[8.5pt] max-w-[4.6in] text-[hsl(var(--muted-foreground))]">{t.trust.legend}</p>
        <div className="text-center shrink-0"><img src={`/api/cards/${c.slug}/qr`} alt="" className="w-[1.3in] h-[1.3in]" /><p className="text-[8pt] mt-1">{t.flyer.scan}</p></div>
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
    <article className="print-sheet bg-[hsl(var(--ivory))] mx-auto w-full max-w-[8.5in] min-h-[10.2in] shadow-xl p-[0.6in] flex flex-col items-center text-center relative overflow-hidden" data-testid="sheet-door-sign">
      <Star size={560} className="absolute -bottom-48 -left-48 text-[hsl(var(--saffron))] opacity-[0.12]" />
      <Star size={48} className="text-[hsl(var(--madder))] relative" />
      {c.isDemo && <div className="mt-3 relative"><SampleBadge /></div>}
      <h1 className="font-display text-[38pt] sm:text-[42pt] leading-[1.04] font-semibold mt-6 max-w-[6.5in] relative text-balance">{t.doorSign.heading}</h1>
      {bi && <p dir={bi.dir} className="mt-3 text-2xl font-semibold max-w-[6in] relative text-[hsl(var(--madder))]">{bi.doorSignHeading}</p>}
      <p className="mt-3 text-lg max-w-[5.5in] relative text-[hsl(var(--muted-foreground))]">{t.doorSign.sub}</p>
      {bi && <p dir={bi.dir} className="mt-1 text-base max-w-[5.5in] relative text-[hsl(var(--muted-foreground))]">{bi.doorSignSub}</p>}
      <div className="mt-8 p-4 bg-white border-4 border-[hsl(var(--ink))] relative">
        <img src={`/api/cards/${c.slug}/qr`} alt={`QR code for ${c.title}`} className="w-[3.4in] h-[3.4in] max-w-full" data-testid="img-qr" />
      </div>
      <p className="font-display text-2xl mt-6 relative">{c.title}</p>
      <p className="relative">{c.hostOrganization}</p>
      <p className="mt-auto pt-6 text-[9pt] text-[hsl(var(--muted-foreground))] relative font-mono">{window.location.origin}{R(`/c/${c.slug}`)}</p>
    </article>
  );
}

export function DoorSignPage() {
  const { slug } = useCardOrState();
  return <Wrap slug={slug} render={(c) => <DoorSignSheet c={c} />} />;
}
