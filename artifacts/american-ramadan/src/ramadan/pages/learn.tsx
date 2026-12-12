import { Link } from "wouter";
import { ArrowRight, BarChart3, BookOpen, Compass, Map, ScrollText, Sprout } from "lucide-react";
import { useListGuides, getListGuidesQueryKey } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R } from "../lib";
import { Shell, Page, PageHead } from "../components";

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
