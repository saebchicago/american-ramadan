import { Link } from "wouter";
import { ArrowRight, Calendar } from "lucide-react";
import { t } from "@/i18n";
import { R } from "../lib";
import { Shell, Page } from "../components";

export default function HomePage() {
  return (
    <Shell>
      <section className="relative overflow-hidden">
        <Page className="!py-5 sm:!py-8">
          <div className="max-w-3xl mx-auto">
            <h1
              className="home-headline font-display text-[2.55rem] leading-[1.02] sm:text-6xl font-semibold text-balance reveal reveal-1"
              data-testid="text-headline"
            >
              {t.home.headline}
            </h1>
            <p className="mt-3 text-[15px] leading-6 text-[hsl(var(--muted-foreground))] max-w-2xl reveal reveal-2">
              {t.home.lede}
            </p>
            <p className="mt-2 text-[13px] leading-5 text-[hsl(var(--muted-foreground))] max-w-2xl reveal reveal-3">
              {t.home.globalLine}
            </p>
            <div className="mt-5 flex flex-col items-start gap-3 reveal reveal-4">
              <Link
                href={R("/find")}
                className="btn btn-primary min-h-14 w-full sm:w-auto px-6 text-base"
                data-testid="link-cta-find"
              >
                {t.home.ctaFind}
                <ArrowRight size={18} aria-hidden />
              </Link>
              <Link
                href={R("/create")}
                className="link-u text-sm font-medium"
                data-testid="link-cta-create"
              >
                {t.home.ctaHost}
              </Link>
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))]" data-testid="text-ramadan-2027">
              <Calendar size={14} className="shrink-0" aria-hidden />
              <span><span className="font-semibold">{t.ramadan.noticeTitle}.</span> {t.ramadan.notice2027}</span>
            </p>
          </div>
        </Page>
      </section>
    </Shell>
  );
}
