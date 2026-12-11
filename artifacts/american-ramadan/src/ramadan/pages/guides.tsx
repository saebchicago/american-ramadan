import type { ReactNode } from "react";
import { Link, useParams } from "wouter";
import { ArrowRight } from "lucide-react";
import { useListGuides, useGetGuide, getGetGuideQueryKey } from "@workspace/api-client-react";
import { t, intlLocale } from "@/i18n";
import { R } from "../lib";
import { Shell, Page, PageHead, ErrorState, EmptyState, CardSkeleton } from "../components";

function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p));
}
export function Markdown({ src }: { src: string }) {
  const blocks = src.split(/\n{2,}/);
  return (
    <div className="space-y-3 leading-relaxed">
      {blocks.map((b, i) => {
        const s = b.trim();
        if (s.startsWith("### ")) return <h4 key={i} className="font-display text-lg font-semibold pt-2">{s.slice(4)}</h4>;
        if (s.startsWith("## ")) return <h3 key={i} className="font-display text-xl font-semibold pt-2">{s.slice(3)}</h3>;
        if (s.startsWith("# ")) return <h2 key={i} className="font-display text-2xl font-semibold pt-2">{s.slice(2)}</h2>;
        if (/^[-*] /m.test(s)) return <ul key={i} className="list-disc ps-5 space-y-1">{s.split("\n").map((l, j) => <li key={j}>{inline(l.replace(/^[-*]\s+/, ""))}</li>)}</ul>;
        return <p key={i}>{inline(s)}</p>;
      })}
    </div>
  );
}

export function GuidesPage() {
  const q = useListGuides();
  const guides = (q.data ?? []).filter((g) => g.status === "approved");
  return (
    <Shell>
      <Page>
        <PageHead kicker={t.guides.kicker} title={t.guides.title} lede={t.guides.lede} />
        {q.isLoading ? <div className="grid md:grid-cols-2 gap-4"><CardSkeleton /><CardSkeleton /></div> : q.isError ? <ErrorState onRetry={() => q.refetch()} /> : guides.length === 0 ? <EmptyState title={t.guides.empty} /> : (
          <ol className="grid md:grid-cols-2 gap-x-10">
            {guides.map((g, i) => (
              <li key={g.slug} className="border-t border-[hsl(var(--rule))]">
                <Link href={R(`/guides/${g.slug}`)} className="group grid grid-cols-[2.5rem_1fr] gap-3 py-6" data-testid={`link-guide-${g.slug}`}>
                  <span className="font-display text-3xl text-[hsl(var(--madder))]">{i + 1}</span>
                  <span>
                    <span className="font-display text-2xl font-semibold group-hover:text-[hsl(var(--madder))] transition-colors">{g.title}</span>
                    <span className="block mt-1 text-[hsl(var(--muted-foreground))]">{g.summary}</span>
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold">{t.guides.read}<ArrowRight size={14} className="rtl:-scale-x-100 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Page>
    </Shell>
  );
}

export function GuidePage() {
  const { slug } = useParams<{ slug: string }>();
  const q = useGetGuide(slug, { query: { enabled: !!slug, queryKey: getGetGuideQueryKey(slug) } });
  const g = q.data;
  return (
    <Shell>
      <Page className="max-w-3xl">
        <Link href={R("/guides")} className="link-u text-sm">{t.common.back}</Link>
        {q.isLoading ? <div className="mt-6"><CardSkeleton /></div> : !g || g.status !== "approved" ? (
          <div className="mt-6"><EmptyState title={t.common.notFoundTitle} body={t.common.notFoundBody} /></div>
        ) : (
          <article className="mt-6 reveal">
            <PageHead kicker={t.guides.kicker} title={g.title} lede={g.summary} />
            <div className="text-lg"><Markdown src={g.bodyMarkdown} /></div>
            <p className="kicker mt-10">{t.guides.updated} {new Date(g.updatedAt).toLocaleDateString(intlLocale, { month: "long", day: "numeric", year: "numeric" })}</p>
          </article>
        )}
      </Page>
    </Shell>
  );
}
