import { Link } from "wouter";
import { t } from "@/i18n";
import { R } from "../lib";
import { Shell, Page, PageHead } from "../components";
import { coverageNote, CalendarDrift, DotWorld, EraBars, EvidenceBars, Figure, Legend, PlaceBars, RegionBars, StatRow, ThemeBars, PLACES, TOTALS } from "../viz";

export default function NumbersPage() {
  const n = t.numbers;
  return (
    <Shell>
      <Page>
        <PageHead kicker={n.kicker} title={n.title} lede={n.lede(TOTALS.records.toLocaleString("en-US"), PLACES.length)} />
        <StatRow className="mb-8" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="min-w-0 lg:col-span-2">
            <Figure id="world" title={n.worldTitle} note={n.worldNote}>
              <DotWorld />
              <p className="mt-4 max-w-3xl border-s-2 border-[hsl(var(--madder))] ps-4 text-sm leading-6" data-testid="coverage-note">{coverageNote()}</p>
              <div className="mt-3"><Legend /></div>
            </Figure>
          </div>
          <Figure id="regions" title={n.regionsTitle} note={n.regionsNote}>
            <RegionBars />
            <div className="mt-3"><Legend /></div>
          </Figure>
          <Figure id="eras" title={n.erasTitle} note={n.erasNote}>
            <EraBars />
          </Figure>
          <Figure id="places" title={n.placesTitle} note={n.placesNote}>
            <PlaceBars />
            <div className="mt-3"><Legend /></div>
          </Figure>
          <Figure id="themes" title={n.themesTitle} note={n.themesNote}>
            <ThemeBars />
          </Figure>
          <div className="min-w-0 lg:col-span-2">
            <Figure id="drift" title={n.driftTitle} note={n.driftNote}>
              <CalendarDrift />
              <p className="mt-3 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{n.driftMethod}</p>
            </Figure>
          </div>
          <div className="min-w-0 lg:col-span-2">
            <Figure id="evidence" title={n.evidenceTitle} note={n.evidenceNote}>
              <EvidenceBars />
            </Figure>
          </div>
        </div>
        <p className="mt-8 max-w-2xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">
          {n.caveat}{" "}
          <Link href={R("/methods")} className="link-u">{n.methodsLink}</Link>
        </p>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href={R("/map")} className="link-u font-medium">{t.home.ctaMap}</Link>
          <Link href={R("/field-guide")} className="link-u font-medium">{t.atlas.navLabel}</Link>
          <Link href={R("/roots")} className="link-u font-medium">{t.roots.navLabel}</Link>
        </p>
      </Page>
    </Shell>
  );
}
