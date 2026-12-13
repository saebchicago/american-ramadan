import { Link } from "wouter";
import { ArrowRight, ExternalLink, BarChart3, BookOpen, Compass, Map, ScrollText, Sprout } from "lucide-react";
import { useListGuides, getListGuidesQueryKey } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { ROOTS } from "../roots";
import { R } from "../lib";
import { Shell, Page, PageHead } from "../components";

const reading = ROOTS.find((entry) => entry.id === "quran-76-8-9");

function ReadingSky() {
  return (
    <svg viewBox="0 0 360 210" aria-hidden="true" className="w-full max-w-[17rem] sm:max-w-sm">
      <g fill="none" stroke="#99c9bd" strokeWidth=".8">
        {[78, 96, 114, 132, 150].map((r) => (
          <path key={r} d={`M${180 - r} 168a${r} ${r} 0 0 1 ${2 * r} 0`} opacity={r === 114 ? ".75" : ".32"} />
        ))}
      </g>
      <path fill="#ffda94" d="M193 55a33 33 0 1 0 20 51 30 30 0 0 1-20-51Z" />
      <g fill="#fff2ce">
        {[[67,89],[118,52],[248,65],[280,112],[128,110],[219,32]].map(([x,y]) => (
          <path key={x} transform={`translate(${x} ${y})`} d="M0-7 1.6-1.6 6 0 1.6 1.6 0 7-1.6 1.6-6 0-1.6-1.6Z" />
        ))}
      </g>
      {[1, -1].map((side) => (
        <g key={side} transform={`translate(180 0) scale(${side} 1)`}>
          <path fill="#cb7049" d="M0 179Q54 156 135 169L120 181Q54 169 0 191Z" />
          <path fill="#ffedcd" d="M0 153Q36 121 101 126L124 162Q50 151 0 181Z" />
          <path stroke="#9d533d" strokeWidth="1.4" fill="none" d="M0 181V153M12 154Q50 133 89 135M12 162Q48 142 95 144M12 170Q48 151 101 153" />
        </g>
      ))}
    </svg>
  );
}

const ITEMS = [
  { key: "map", href: "/map", Icon: Map },
  { key: "fieldGuide", href: "/field-guide", Icon: Compass },
  { key: "roots", href: "/roots", Icon: Sprout },
  { key: "numbers", href: "/numbers", Icon: BarChart3 },
  { key: "guides", href: "/guides", Icon: BookOpen },
  { key: "methods", href: "/methods", Icon: ScrollText },
] as const;

export default function LearnPage() {
  // Guides stay hidden until an editor approves one, matching the footer.
  const guidesQ = useListGuides({ query: { queryKey: getListGuidesQueryKey(), staleTime: 5 * 60_000 } });
  const hasGuides = (guidesQ.data ?? []).some((g) => g.status === "approved");
  const items = ITEMS.filter((i) => i.key !== "guides" || hasGuides);
  return (
    <Shell>
      <Page>
        <PageHead kicker={t.learn.kicker} title={t.learn.title} lede={t.learn.lede} />
        {reading && (
          <section aria-labelledby="reading-title" className="mb-6 grid items-center bg-[#123e43] px-5 py-6 text-[#fff3dc] sm:grid-cols-[1fr_38%] sm:px-9 sm:py-8">
            <div>
              <p className="text-sm font-semibold tracking-wide text-[#ffda94]">{reading.primaryRef}</p>
              <h2 id="reading-title" className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">{t.learn.question}</h2>
              <p className="mt-3 max-w-lg leading-6">{t.learn.reflection}</p>
              <div className="mt-3 flex flex-wrap gap-x-6">
                <a href={reading.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4" data-testid="learn-reading">
                  {t.learn.reading} <ExternalLink size={15} aria-hidden />
                </a>
                <Link href={R("/find?help=1")} className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4" data-testid="learn-help">
                  {t.find.waysToHelp} <ArrowRight size={16} className="rtl:-scale-x-100" aria-hidden />
                </Link>
              </div>
            </div>
            <div className="flex justify-center"><ReadingSky /></div>
          </section>
        )}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ key, href, Icon }) => (
            <li key={key}>
              <Link href={R(href)} className="paper-card group flex h-full flex-col gap-2 p-5 transition-shadow hover:shadow-md" data-testid={`link-learn-${key}`}>
                <Icon size={22} aria-hidden className="text-[hsl(var(--madder))]" />
                <span className="flex items-center gap-2 font-display text-xl font-semibold">
                  {t.learn.items[key].title}
                  <ArrowRight size={16} aria-hidden className="rtl:-scale-x-100 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="text-sm leading-6 text-[hsl(var(--muted-foreground))]">{t.learn.items[key].body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Page>
    </Shell>
  );
}
