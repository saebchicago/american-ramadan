import type { ReactNode } from "react";
import { Link } from "wouter";
import { ExternalLink } from "lucide-react";
import { useHealthCheck, useListCards, getListCardsQueryKey } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R } from "../lib";
import { Shell, Page, PageHead, TrustLegend, TrustBadge, SampleBadge, CopyField, Bone, Star } from "../components";

const Prose = ({ children }: { children: ReactNode }) => <div className="max-w-3xl space-y-5 text-lg leading-relaxed [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:pt-4 [&_a]:underline [&_a]:underline-offset-4">{children}</div>;
const Ext = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener">{children}</a>;

export function PrivacyPage() {
  return (
    <Shell><Page>
      <PageHead kicker={t.footer.privacy} title="We collect as little as we can, and say so plainly." />
      <Prose>
        <h2>What we never ask</h2>
        <p>American Ramadan never asks whether you are Muslim, a convert, fasting, your health, or your immigration status. No form on this site has a field for any of these.</p>
        <h2>My plan stays on your device</h2>
        <p>Saved cards, the record that you opened a registration link, and request receipts are kept in your browser's local storage. They are separate records: saved, link opened, request submitted, confirmed, waitlisted, and cancelled are never merged or inferred from one another. Clearing your browser data removes them.</p>
        <h2>Request a place</h2>
        <p>If a host enables requests, your name, contact, party size, and optional note go only to that host so they can reply. Requests are scheduled for deletion after the gathering.</p>
        <h2>Bring Someone invites</h2>
        <p>An invite stores the sender's first name and optional note so the recipient can see who invited them. Invites expire.</p>
        <h2>Location</h2>
        <p>"Use my location" runs only when tapped. Coordinates are rounded and sent to search; they are not stored.</p>
        <h2>Counts</h2>
        <p>Hosts see aggregate counts only: views, shares, calendar adds, and invites created. No per-person tracking.</p>
      </Prose>
    </Page></Shell>
  );
}

export function LimitationsPage() {
  const statuses = Object.keys(t.trust.labels) as (keyof typeof t.trust.labels)[];
  return (
    <Shell><Page>
      <PageHead kicker={t.footer.limitations} title="What a Welcome Card can and cannot tell you." />
      <TrustLegend className="text-base max-w-3xl" />
      <h2 className="font-display text-3xl font-semibold mt-10">Trust status legend</h2>
      <dl className="mt-4 max-w-3xl divide-y divide-[hsl(var(--rule))] border-y border-[hsl(var(--rule))]">
        {statuses.map((s) => (
          <div key={s} className="py-4 grid sm:grid-cols-[14rem_1fr] gap-2 items-start">
            <dt>{s === "sample" ? <SampleBadge /> : <TrustBadge status={s} />}</dt>
            <dd>{t.trust.descriptions[s]}</dd>
          </div>
        ))}
      </dl>
      <Prose>
        <h2>Other limits</h2>
        <p>Iftar times are calculated sunset times from Aladhan and can differ from what a host observes. {t.ramadan.iftarLabel}</p>
        <p>Ramadan dates are calculated. {t.ramadan.notice2027}</p>
        <p>Places listed from OpenStreetMap are community-mapped and may be outdated. {t.trust.osmLabel}.</p>
        <p>Blank fields read "{t.common.notYetConfirmed}". We never fill them in with assumptions.</p>
      </Prose>
    </Page></Shell>
  );
}

export function DataSourcesPage() {
  const rows = [
    { n: "OpenStreetMap", b: "Place listings for mosques and community centers. Data is available under the Open Database License (ODbL).", l: [["openstreetmap.org/copyright", "https://www.openstreetmap.org/copyright"], ["ODbL 1.0", "https://opendatacommons.org/licenses/odbl/1-0/"]] },
    { n: "Aladhan", b: "Calculated sunset (Maghrib) times shown as iftar estimates.", l: [["aladhan.com", "https://aladhan.com/prayer-times-api"]] },
    { n: "US Census Geocoder", b: "Converting addresses into coordinates for distance search.", l: [["geocoding.geo.census.gov", "https://geocoding.geo.census.gov/"]] },
    { n: "US Census ZCTA Gazetteer", b: "ZIP code centroids for ZIP-based search.", l: [["Gazetteer files", "https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html"]] },
    { n: "LaunchGood", b: "Optional nearby causes, shown below welcome content only when configured.", l: [["launchgood.com", "https://www.launchgood.com/"]] },
  ];
  return (
    <Shell><Page>
      <PageHead kicker={t.footer.dataSources} title="Where the information comes from." />
      <ul className="max-w-3xl">
        {rows.map((r) => (
          <li key={r.n} className="py-5 border-t border-[hsl(var(--rule))]">
            <h2 className="font-display text-2xl font-semibold">{r.n}</h2>
            <p className="mt-1">{r.b}</p>
            <p className="mt-2 flex flex-wrap gap-4 text-sm">{r.l.map(([l, h]) => <a key={h} href={h} target="_blank" rel="noopener" className="link-u inline-flex items-center gap-1">{l}<ExternalLink size={12} aria-hidden /></a>)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm">Map data © OpenStreetMap contributors.</p>
    </Page></Shell>
  );
}

export function DevelopersPage() {
  const health = useHealthCheck();
  const origin = window.location.origin;
  const endpoints = [
    ["GET", "/api/cards", "Search public Welcome Cards (zip, city, near, filters)"],
    ["GET", "/api/cards/:slug", "One Welcome Card"],
    ["GET", "/api/cards/:slug/ics", "Calendar file for one card"],
    ["GET", "/api/hosts/:hostSlug/ics", "Calendar feed for a host"],
    ["GET", "/api/cards/:slug/image?format=social", "1080 x 1350 share image"],
    ["GET", "/api/cards/:slug/image?format=og", "1200 x 630 link preview image"],
    ["GET", "/api/cards/:slug/qr", "QR code for the door sign"],
    ["GET", "/api/osm/places", "OpenStreetMap-listed places, unconfirmed"],
    ["GET", "/api/guides", "First-time guides"],
  ];
  return (
    <Shell><Page>
      <PageHead kicker={t.footer.developers} title="An open format for welcome." lede="Every Welcome Card is public, structured data. Build on it." />
      <p className="flex items-center gap-2 text-sm mb-8" data-testid="status-api">
        <span className={`h-2.5 w-2.5 rounded-full ${health.data ? "bg-[hsl(var(--verdigris))]" : health.isError ? "bg-[hsl(var(--destructive))]" : "bg-[hsl(var(--muted-foreground))]"}`} aria-hidden />
        API status: {health.isLoading ? t.common.loading : health.data?.status ?? "unavailable"}
      </p>
      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-10">
        <section>
          <h2 className="font-display text-3xl font-semibold">Endpoints</h2>
          <ul className="mt-4 divide-y divide-[hsl(var(--rule))] border-y border-[hsl(var(--rule))]">
            {endpoints.map(([m, p, d]) => <li key={p} className="py-3 grid grid-cols-[3rem_1fr] gap-2"><span className="font-mono text-xs text-[hsl(var(--madder))] pt-0.5">{m}</span><span><code className="font-mono text-sm break-all">{p}</code><span className="block text-sm text-[hsl(var(--muted-foreground))]">{d}</span></span></li>)}
          </ul>
        </section>
        <section className="space-y-6">
          <div className="paper-card p-5">
            <h2 className="font-display text-2xl font-semibold">Welcome Card schema</h2>
            <p className="text-sm mt-1">JSON Schema describing every field. Public card pages also include schema.org Event JSON-LD.</p>
            <a href={R("/welcome-card.schema.json")} className="btn btn-outline btn-sm mt-3" data-testid="link-schema">welcome-card.schema.json</a>
          </div>
          <div className="paper-card p-5 space-y-3">
            <h2 className="font-display text-2xl font-semibold">Embed a host's cards</h2>
            <CopyField label="iframe" value={`<iframe src="${origin}${R("/embed/host/HOST-SLUG")}" title="Welcome Cards" width="100%" height="520" style="border:0"></iframe>`} testId="dev-embed" />
          </div>
          <div className="paper-card p-5 space-y-3">
            <h2 className="font-display text-2xl font-semibold">Calendar feeds</h2>
            <CopyField label="Host feed" value={`${origin}/api/hosts/HOST-SLUG/ics`} testId="dev-ics" />
          </div>
        </section>
      </div>
    </Page></Shell>
  );
}

export function JudgesPage() {
  const params = { include_sample: true };
  const q = useListCards(params, { query: { queryKey: getListCardsQueryKey(params) } });
  const samples = (q.data?.cards ?? []).filter((c) => c.isDemo).slice(0, 3);
  return (
    <Shell><Page>
      <PageHead kicker={t.judges.kicker} title={t.judges.title} />
      <div className="grid lg:grid-cols-2 gap-8 items-start">
        <section className="paper-card p-6 relative overflow-hidden">
          <Star size={140} className="absolute -right-10 -top-10 text-[hsl(var(--saffron))] opacity-20" />
          <h2 className="font-display text-2xl font-semibold">{t.judges.credsTitle}</h2>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">{t.judges.credsBody}</p>
          <div className="mt-4 space-y-3">
            <CopyField label="Email" value={t.judges.email} testId="judge-email" />
            <CopyField label="Password" value={t.judges.password} testId="judge-password" />
          </div>
          <Link href={R("/host")} className="btn btn-primary mt-5 w-full" data-testid="link-judge-signin">{t.judges.openDash}</Link>
        </section>
        <section>
          <h2 className="font-display text-2xl font-semibold">{t.judges.samplesTitle}</h2>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">{t.judges.samplesBody}</p>
          {q.isLoading ? <div className="space-y-2 mt-4"><Bone className="h-14" /><Bone className="h-14" /><Bone className="h-14" /></div> : samples.length === 0 ? <p className="mt-4">{t.judges.samplesEmpty}</p> : (
            <ul className="mt-4 space-y-2">
              {samples.map((c) => (
                <li key={c.id}><Link href={R(`/c/${c.slug}`)} className="paper-card p-4 flex items-center gap-3 hover:-translate-y-0.5 transition-transform" data-testid={`link-sample-${c.slug}`}><SampleBadge /><span className="font-semibold">{c.title}</span></Link></li>
              ))}
            </ul>
          )}
          <h2 className="font-display text-2xl font-semibold mt-10">{t.judges.walkTitle}</h2>
          <ol className="mt-3 space-y-2 list-decimal pl-5">{t.judges.walk.map((w) => <li key={w}>{w}</li>)}</ol>
          <Link href={R("/create")} className="btn btn-ink mt-5" data-testid="link-judge-maker">{t.judges.openMaker}</Link>
        </section>
      </div>
    </Page></Shell>
  );
}

export function NotFoundPage() {
  return (
    <Shell><Page>
      <PageHead kicker="404" title={t.common.notFoundTitle} lede={t.common.notFoundBody} />
      <Link href={R()} className="btn btn-primary">{t.common.goHome}</Link>
    </Page></Shell>
  );
}
