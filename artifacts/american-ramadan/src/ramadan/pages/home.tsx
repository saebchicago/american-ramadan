import { Link } from "wouter";
import { ArrowRight, Calendar, ExternalLink } from "lucide-react";
import { useListRamadanInAmerica } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R } from "../lib";
import { Shell, Page, Star, Kicker, ErrorState, EmptyState, Bone } from "../components";

function RamadanInAmerica() {
  const { data, isLoading, isError, refetch } = useListRamadanInAmerica();
  return (
    <section aria-labelledby="ria" className="mt-20">
      <Kicker>{t.home.raKicker}</Kicker>
      <h2 id="ria" className="font-display text-3xl sm:text-4xl font-semibold mt-2">{t.home.raTitle}</h2>
      <div className="rule-double mt-4 mb-6" />
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className="paper-card p-5 space-y-2"><Bone className="h-5 w-2/3" /><Bone className="h-4 w-full" /><Bone className="h-4 w-4/5" /></div>)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data || data.length === 0 ? (
        <EmptyState title={t.home.raTitle} body={t.home.raEmpty} />
      ) : (
        <ul className="grid gap-x-10 md:grid-cols-2">
          {data.map((e) => (
            <li key={e.id} className="py-5 border-b border-[hsl(var(--rule))]" data-testid={`item-ria-${e.id}`}>
              {e.publishedAt && <p className="kicker">{new Date(e.publishedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>}
              <h3 className="font-display text-xl font-semibold mt-1">{e.title}</h3>
              <p className="mt-1 text-[hsl(var(--muted-foreground))]">{e.summary}</p>
              <a href={e.sourceUrl} rel="noopener" target="_blank" className="link-u text-sm mt-2 inline-flex items-center gap-1">{t.home.raSource}: {e.sourceLabel} <ExternalLink size={13} aria-hidden /></a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function HomePage() {
  const qs = [
    { q: t.home.q1, b: t.home.q1b },
    { q: t.home.q2, b: t.home.q2b },
    { q: t.home.q3, b: t.home.q3b },
  ];
  return (
    <Shell>
      <section className="relative overflow-hidden border-b border-[hsl(var(--rule))]">
        <div className="absolute inset-y-0 right-0 w-1/2 lattice opacity-60 hidden md:block" aria-hidden />
        <Star size={520} spin className="absolute -right-40 -top-24 text-[hsl(var(--madder))] opacity-[0.07] hidden md:block" />
        <Page className="relative !pb-14 sm:!pb-20">
          <p className="kicker reveal">{t.brand.kicker}</p>
          <h1 className="font-display mt-5 text-[2.7rem] leading-[1.02] sm:text-7xl font-semibold max-w-4xl text-balance reveal reveal-1" data-testid="text-headline">
            Every gathering should feel <em className="text-[hsl(var(--madder))] font-medium">open</em> to the first-timer.
          </h1>
          <p className="mt-6 text-lg sm:text-xl max-w-2xl text-[hsl(var(--muted-foreground))] reveal reveal-2">{t.home.lede}</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 reveal reveal-3">
            <Link href={R("/create")} className="btn btn-primary text-base px-6" data-testid="link-cta-create">{t.home.ctaCreate}<ArrowRight size={18} aria-hidden /></Link>
            <Link href={R("/find")} className="btn btn-ink text-base px-6" data-testid="link-cta-find">{t.home.ctaFind}</Link>
          </div>
          <div className="mt-10 inline-flex items-start gap-3 rounded border border-[hsl(var(--saffron))] bg-[hsl(var(--saffron-wash))]/60 px-4 py-3 max-w-xl reveal reveal-4" data-testid="text-ramadan-2027">
            <Calendar size={18} className="mt-0.5 shrink-0 text-[hsl(30_60%_28%)]" aria-hidden />
            <p className="text-sm"><span className="font-semibold">{t.ramadan.noticeTitle}. </span>{t.ramadan.notice2027}</p>
          </div>
        </Page>
      </section>

      <Page>
        <Kicker>{t.home.questionsKicker}</Kicker>
        <ol className="mt-6 grid md:grid-cols-[1.3fr_1fr_1fr] gap-px bg-[hsl(var(--rule))] border border-[hsl(var(--rule))]">
          {qs.map((x, i) => (
            <li key={x.q} className={`bg-[hsl(var(--ivory))] p-6 sm:p-8 ${i === 0 ? "md:row-span-1" : ""}`}>
              <span className="font-mono text-xs text-[hsl(var(--madder))] tracking-widest">0{i + 1}</span>
              <h2 className={`font-display font-semibold mt-2 ${i === 0 ? "text-4xl" : "text-2xl"}`}>{x.q}</h2>
              <p className="mt-3 text-[hsl(var(--muted-foreground))]">{x.b}</p>
            </li>
          ))}
        </ol>

        <section className="mt-20 grid md:grid-cols-[1fr_1.6fr] gap-10" aria-labelledby="how">
          <div>
            <Kicker>{t.home.howKicker}</Kicker>
            <h2 id="how" className="font-display text-3xl sm:text-4xl font-semibold mt-2 text-balance">A printed invitation, rebuilt for the phone in someone's pocket.</h2>
            <p className="mt-4 text-[hsl(var(--muted-foreground))]">{t.home.hostsBody}</p>
            <Link href={R("/create")} className="btn btn-outline mt-6" data-testid="link-how-create">{t.home.ctaCreate}</Link>
          </div>
          <ol className="space-y-0">
            {t.home.how.map((s, i) => (
              <li key={s.t} className="grid grid-cols-[3rem_1fr] gap-4 py-6 border-t border-[hsl(var(--rule))] group">
                <span className="font-display text-4xl text-[hsl(var(--madder))] transition-transform group-hover:-translate-y-0.5">{i + 1}</span>
                <div><h3 className="font-display text-2xl font-semibold">{s.t}</h3><p className="mt-1 text-[hsl(var(--muted-foreground))]">{s.b}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <RamadanInAmerica />
      </Page>
    </Shell>
  );
}
