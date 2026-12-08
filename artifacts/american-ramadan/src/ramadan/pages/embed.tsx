import { useParams } from "wouter";
import { useGetHostPublicCards, getGetHostPublicCardsQueryKey } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R, fmtShortDate, fmtTime, typeLabel } from "../lib";
import { Star, TrustBadge, SampleBadge, Bone } from "../components";

export default function EmbedPage() {
  const { hostSlug } = useParams<{ hostSlug: string }>();
  const q = useGetHostPublicCards(hostSlug, { query: { enabled: !!hostSlug, queryKey: getGetHostPublicCardsQueryKey(hostSlug) } });
  return (
    <div className="min-h-[100dvh] bg-[hsl(var(--ivory))] p-4" lang={t.meta.locale} dir={t.meta.dir}>
      <header className="flex items-center gap-2 border-b-[3px] border-double border-[hsl(var(--ink))]/60 pb-3">
        <Star size={18} className="text-[hsl(var(--madder))]" />
        <div><p className="kicker">{t.embed.upcoming}</p><h1 className="font-display text-xl font-semibold">{q.data?.hostName ?? ""}</h1></div>
      </header>
      {q.isLoading ? <div className="space-y-2 mt-3"><Bone className="h-16" /><Bone className="h-16" /></div> : q.isError ? <p role="alert" className="mt-4">{t.common.errorTitle}</p> : !q.data?.cards.length ? <p className="mt-4 text-[hsl(var(--muted-foreground))]">{t.embed.empty}</p> : (
        <ul className="divide-y divide-[hsl(var(--rule))]">
          {q.data.cards.map((c) => (
            <li key={c.id} className="py-3">
              <a href={R(`/c/${c.slug}`)} target="_blank" rel="noopener" className="block group" data-testid={`link-embed-${c.slug}`}>
                <div className="flex flex-wrap gap-1.5 items-center">{c.isDemo && <SampleBadge />}<TrustBadge status={c.trustStatus} confirmedAt={c.confirmedAt} /></div>
                <p data-card-title className="font-display text-lg font-semibold mt-1 group-hover:text-[hsl(var(--madder))]">{c.title}</p>
                <p className="text-sm text-[hsl(var(--muted-foreground))]">{typeLabel(c.gatheringType)} · {fmtShortDate(c.startsAt, c.timezone)} {fmtTime(c.startsAt, c.timezone)} · {c.venueName}</p>
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11px] mt-4 text-[hsl(var(--muted-foreground))]">{t.trust.legend}</p>
      <p className="kicker mt-2">{t.embed.poweredBy}</p>
    </div>
  );
}
