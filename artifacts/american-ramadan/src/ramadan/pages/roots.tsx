import { Link } from "wouter";
import { Shell, Page, PageHead } from "../components";
import { R } from "../lib";
import { ROOTS, type RootEntry } from "../roots";
import { t } from "@/i18n";
import { CalendarDrift, Figure } from "../viz";

const ORDER: RootEntry["tradition"][] = ["Judaism", "Christianity", "Islam", "Shared"];

export default function RootsPage() {
  return (
    <Shell>
      <Page>
        <PageHead kicker={t.roots.kicker} title={t.roots.title} lede={t.roots.lede} />
        {ORDER.map((tradition) => {
          const entries = ROOTS.filter((e) => e.tradition === tradition);
          if (!entries.length) return null;
          return (
            <section key={tradition} className="mt-8" aria-labelledby={`roots-${tradition}`}>
              <h2 id={`roots-${tradition}`} className="font-display text-xl">
                {t.roots.traditions[tradition]}
              </h2>
              <ul className="mt-3 space-y-3">
                {entries.map((e) => (
                  <li key={e.id} className="border-s-2 border-[hsl(var(--rule))] ps-4" data-testid={`root-${e.id}`}>
                    <details>
                      <summary className="cursor-pointer leading-7">
                        <span className="text-xs uppercase tracking-wide text-[hsl(var(--muted-foreground))]">{e.era} · {e.primaryRef}</span>
                        <br />
                        {e.title ? <strong>{e.title}. </strong> : null}
                        {e.line}
                      </summary>
                      <p className="mt-2 text-sm leading-6">{e.depth}</p>
                      {e.application ? (
                        <p className="mt-2 border-s-2 border-[hsl(var(--rule))] ps-3 text-sm italic leading-6" data-testid={`root-application-${e.id}`}>
                          <span className="not-italic text-xs uppercase tracking-wide text-[hsl(var(--muted-foreground))]">{t.roots.applicationLabel}</span>
                          <br />
                          {e.application}
                        </p>
                      ) : null}
                      {e.links?.map((l) => (
                        <p key={l.url} className="mt-1 text-sm">
                          <a href={l.url} target="_blank" rel="noopener noreferrer" className="link-u">
                            {l.label}
                          </a>
                          {l.note ? <span className="text-[hsl(var(--muted-foreground))]"> {l.note}</span> : null}
                        </p>
                      ))}
                      <p className="mt-1 text-sm">
                        <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-u">
                          {t.map.source}: {e.sourceTitle}
                        </a>
                      </p>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        <div className="mt-10">
          <Figure id="drift" title={t.numbers.driftTitle} note={t.numbers.driftNote}>
            <CalendarDrift />
            <p className="mt-3 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{t.numbers.driftMethod}</p>
          </Figure>
        </div>
        <p className="mt-10 text-sm text-[hsl(var(--muted-foreground))]">
          {t.roots.note}{" "}
          <Link href={`${R("/map")}?region=middle-east-north-africa`} className="link-u" data-testid="link-roots-to-map">
            {t.roots.mapLink}
          </Link>
        </p>
      </Page>
    </Shell>
  );
}
