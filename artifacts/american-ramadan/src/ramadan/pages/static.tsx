import { useMemo, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { ExternalLink } from "lucide-react";
import { useHealthCheck, useListCards, getListCardsQueryKey } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R } from "../lib";
import { Shell, Page, PageHead, TrustLegend, TrustBadge, SampleBadge, CopyField, Bone } from "../components";

const Prose = ({ children }: { children: ReactNode }) => <div className="max-w-3xl space-y-5 text-lg leading-relaxed [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:pt-4 [&_a]:underline [&_a]:underline-offset-4">{children}</div>;
// Readable link text: host plus path, query dropped, trimmed to 36 characters. The full URL stays in href.
function shortUrl(url: string, max = 36) {
  try {
    const u = new URL(url);
    const text = `${u.hostname.replace(/^www\./, "")}${u.pathname === "/" ? "" : u.pathname.replace(/\/$/, "")}`;
    return text.length > max ? `${text.slice(0, max - 3)}...` : text;
  } catch {
    return url;
  }
}
const Ext = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener">{children}</a>;

export function PrivacyPage() {
  return (
    <Shell><Page>
      <PageHead kicker={t.footer.privacy} title="We collect as little as we can, and say so plainly." />
      <Prose>
        <h2>What we never ask</h2>
        <p>Ramadan Map never asks whether you are Muslim, a convert, fasting, your health, or your immigration status. No form has a field for any of these.</p>
        <h2>My plan stays on your device</h2>
        <p>Saved cards, records of opened registration links, and request receipts are kept in your browser's local storage. Saved, link opened, request submitted, confirmed, waitlisted, and canceled are separate records, never merged or inferred from one another. Clearing your browser data removes them.</p>
        <h2>Request a place</h2>
        <p>If a host enables requests, your name, contact, party size, and optional note go only to that host so they can reply. Requests are deleted 72 hours after the gathering ends.</p>
        <h2>Bring Someone invites</h2>
        <p>An invite stores the sender's first name and optional note so the recipient can see who invited them. Invites expire 24 hours after the gathering ends.</p>
        <h2>Pin suggestions</h2>
        <p>A pin suggestion stores what you send. Your email is optional, stored with the suggestion and used only to ask about the source.</p>
        <h2>Location</h2>
        <p>"Use my location" runs only when tapped. Your coordinates are sent to our server to run the search and are not stored. Lookups of nearby history send Wikipedia your location rounded to about 1 km. A U.S. address you type is sent to the U.S. Census Bureau geocoder to find its coordinates.</p>
        <h2>Other services your browser contacts</h2>
        <p>The map loads its tiles from OpenStreetMap, so OpenStreetMap receives your IP address and the area you view. If you choose Google sign-in, Google handles that sign-in. Email sign-in codes are sent through Resend, an email delivery service, which receives your address. "Directions in Google Maps" is a link to Google. Replit hosts this site and adds a script from i.replit.com to the published pages.</p>
        <h2>The belonging check</h2>
        <p>The two-question check after a gathering stores your answer with a random token kept in your browser, so one device counts once. It is not linked to a name or an account.</p>
        <h2>Counts</h2>
        <p>Hosts see totals only: card views, share actions, calendar links opened, and invites created. These count clicks, not people or attendance.</p>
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
    { n: "OpenStreetMap", b: "Place listings for mosques and community centers, under the Open Database License (ODbL).", l: [["openstreetmap.org/copyright", "https://www.openstreetmap.org/copyright"], ["ODbL 1.0", "https://opendatacommons.org/licenses/odbl/1-0/"]] },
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
      <PageHead kicker={t.footer.developers} title="An open format for welcome." lede="Public Welcome Cards are structured data. Build on it." />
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

export function MethodsPage() {
  const statuses = Object.keys(t.trust.labels) as (keyof typeof t.trust.labels)[];
  const sources = [
    {
      name: "US Census 2026 ZCTA Gazetteer",
      license: "Public domain (U.S. Government) · Vintage: 2026",
      detail: "33,791 US ZIP Code Tabulation Area centers, used to turn a ZIP code into a location without a third-party service.",
      url: "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2026_Gazetteer/",
    },
    {
      name: "National Register of Historic Places (NPS)",
      license: "Public domain (U.S. Government) · Vintage: 2026-12-08",
      detail: "Public, non-restricted historic properties from the National Park Service spatial layer. Restricted, archaeological, burial, and sacred sites are suppressed.",
      url: "https://mapservices.nps.gov/arcgis/rest/services/cultural_resources/nrhp_locations/MapServer",
    },
    {
      name: "OpenStreetMap (via Geofabrik state and country extracts)",
      license: "ODbL-1.0 · Vintage: 2026-12-08",
      detail: "Community institutions, libraries, parks, schools, town halls, museums, historic sites, and places of worship, stored separately and never merged with other datasets or ranked by religion.",
      url: "https://www.openstreetmap.org/copyright",
    },
    {
      name: "Wikidata (query-next.wikidata.org)",
      license: "CC0 1.0 · Vintage: 2026-12-08",
      detail: "Structured records for museums, libraries, parks, historic buildings, monuments, places of worship, schools, town halls, and community centers. Items with NRHP references absent from the NPS public spatial layer are suppressed.",
      url: "https://www.wikidata.org/",
    },
    {
      name: "Wikipedia (en.wikipedia.org)",
      license: "CC BY-SA 4.0 · Live (cached for 14 days)",
      detail: "Nearby encyclopedia articles and verbatim introductory excerpts labeled Excerpt. Never rewritten by an LLM.",
      url: "https://en.wikipedia.org/wiki/Wikipedia:Text_of_the_Creative_Commons_Attribution-ShareAlike_4.0_International_License",
    },
    {
      name: "USGS Geographic Names Information System (GNIS)",
      license: "Public domain (U.S. Geological Survey) · Vintage: 2026-12-08",
      detail: "Topical Historical Features and Populated Places from The National Map staged products.",
      url: "https://prd-tnm.s3.amazonaws.com/index.html?prefix=StagedProducts/GeographicNames/",
    },
    {
      name: "Aladhan",
      license: "Calculated times · Cached per local date",
      detail: "Calculated sunset (Maghrib) times using ISNA method 2, cached server-side and labeled as calculated.",
      url: "https://aladhan.com/prayer-times-api",
    },
    {
      name: "HMdb.org (outbound link only)",
      license: "External site · Not scraped or embedded",
      detail: "Outbound link only ('See markers on HMdb.org'). We never scrape, store, frame, or embed HMdb content.",
      url: "https://www.hmdb.org/",
    },
  ];
  return (
    <Shell><Page>
      <PageHead
        kicker="Methods"
        title="How we check what is on the map."
        lede="Trust labels, sources, privacy and known gaps."
      />
      <div className="space-y-12 max-w-4xl">
        <section>
          <h2 className="font-display text-3xl font-semibold">Trust labels</h2>
          <TrustLegend className="mt-3 text-base" />
          <dl className="mt-4 divide-y divide-[hsl(var(--rule))] border-y border-[hsl(var(--rule))]">
            {statuses.map((s) => (
              <div key={s} className="py-3.5 grid sm:grid-cols-[14rem_1fr] gap-2 items-start">
                <dt>{s === "sample" ? <SampleBadge /> : <TrustBadge status={s} />}</dt>
                <dd>{t.trust.descriptions[s]}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="suggestions">
          <h2 className="font-display text-3xl font-semibold">Suggested pins</h2>
          <p className="mt-3">Public suggestions go to a private review queue. A pin is added only after we check its source.</p>
        </section>

        <section id="credits">
          <h2 className="font-display text-3xl font-semibold">Data sources and licenses</h2>
          <ul className="mt-4 divide-y divide-[hsl(var(--rule))] border-y border-[hsl(var(--rule))]">
            {sources.map((s) => (
              <li key={s.name} className="py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-lg">{s.name}</h3>
                  <span className="font-mono text-xs text-[hsl(var(--muted-foreground))]">{s.license}</span>
                </div>
                <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">{s.detail}</p>
                <a href={s.url} target="_blank" rel="noopener" title={s.url} className="link-u text-sm mt-1 inline-flex min-h-11 max-w-full items-center gap-1">
                  {shortUrl(s.url)}
                  <ExternalLink size={11} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">
            International coverage: the Wikidata and OpenStreetMap imports also support Canada, the United Kingdom, Australia, Germany, France, the Netherlands, Italy, Finland, and New Zealand. The National Register and GNIS are US only.
          </p>
        </section>

        <section id="display">
          <h2 className="font-display text-3xl font-semibold">Display</h2>
          <p className="mt-3">{t.display.methods}</p>
        </section>

        <section>
          <h2 className="font-display text-3xl font-semibold">What we do not collect</h2>
          <ul className="mt-3 space-y-2 list-disc ps-5 text-base">
            <li>We never ask whether a guest is Muslim, a convert, fasting, their health status, or their immigration status.</li>
            <li>Reading a card, saving to My Plan, and opening a registration link require no account and stay in browser local storage.</li>
            <li>Device location is used only when you tap "Use my location" and is never stored on the server.</li>
            <li>Host dashboards show totals only (card views, share actions, calendar links opened, invites created). They count clicks, not attendance, and never track a person.</li>
            <li>Optional "Request a place" submissions store only what the host needs to reply and are deleted 72 hours after the gathering ends.</li>
          </ul>
        </section>

        <section data-testid="methods-evidence">
          <h2 className="font-display text-3xl font-semibold">What the Field Guide can and cannot show</h2>
          <ul className="mt-3 space-y-2 list-disc ps-5 text-base">
            <li>The Field Guide holds 1,055 records: 690 customs and 365 moments. Each links to the page it draws on.</li>
            <li>It can show that a practice or event was reported, where, and by whom.</li>
            <li>It cannot show how common a practice is or what effect it had. Coverage follows what English-language news, public radio and Wikipedia have reported, so some places and periods are thin.</li>
            <li>73% of records are placed at a city or area point, not the exact site. 19% rest on a Wikipedia article. 76% of moments date from 2001 or later.</li>
            <li>The December 12, 2026 source check covered 1,043 records. Of these, 604 matched the source, 266 were corrected, 9 were removed and 164 could not be checked. A separate review revisited 185 unresolved entries from this and earlier checks. We kept 71 after comparing them with the reporting and set aside 114 pending further review.</li>
            <li>Reading paths are hand-picked groups of records around one question. They add no facts and make no claim of impact.</li>
          </ul>
        </section>

        <section id="sources-weighed">
          <h2 className="font-display text-3xl font-semibold">How we weigh a source</h2>
          <p className="mt-3">Each record is placed by how close it stands to what it describes.</p>
          <ul className="mt-3 space-y-2 list-disc ps-5 text-base">
            <li>Scripture is quoted as text, with its reference.</li>
            <li>Hadith are reports gathered in later collections. We cite the collection and number.</li>
            <li>Chroniclers and travelers are named and dated. When one copies another, we say so: parts of Ibn Battuta's Mecca and Damascus chapters repeat Ibn Jubayr, who wrote about 140 years earlier.</li>
            <li>Customs come from news reporting and fieldwork, and are pinned where they were seen.</li>
          </ul>
          <p className="mt-3">
            Historian Abdullah al-Ahsan sets out this approach in{" "}
            <a href="https://www.islamicity.org/107025/history-myth-and-miracle-historical-methodology-in-seeking-divine-guidance/" target="_blank" rel="noopener" className="link-u">History, Myth, and Miracle</a>{" "}
            (IslamiCity, 2026): history rests on converging evidence, and later chronicles need reading for back-projection.{" "}
            <span className="text-sm text-[hsl(var(--muted-foreground))]">Disclosure: the author is the builder's father.</span>
          </p>
        </section>

        <section id="further-reading">
          <h2 className="font-display text-3xl font-semibold">Further reading</h2>
          <ul className="mt-3 space-y-3 text-base">
            <li><a href="https://www.gutenberg.org/ebooks/70796" target="_blank" rel="noopener" className="link-u">Edward William Lane, An Account of the Manners and Customs of the Modern Egyptians (1836)</a>. Cairo's Ramadan as he saw it, from the pre-dawn caller to the end of the fast.</li>
            <li><a href="https://openlibrary.org/works/OL2832387W" target="_blank" rel="noopener" className="link-u">Marjo Buitelaar, Fasting and Feasting in Morocco: Women's Participation in Ramadan (Berg, 1993)</a>. Fieldwork on the part women play in the month.</li>
            <li><a href="https://www.brandeis.edu/near-eastern-judaic/faculty/singer.html" target="_blank" rel="noopener" className="link-u">Amy Singer, Constructing Ottoman Beneficence: An Imperial Soup Kitchen in Jerusalem (SUNY Press, 2002)</a>. The endowed kitchen, which still gives out meals.</li>
            <li><a href="https://doi.org/10.1111/j.1467-9655.2009.01540.x" target="_blank" rel="noopener" className="link-u">Samuli Schielke, Being Good in Ramadan (Journal of the Royal Anthropological Institute, 2009)</a>. Young Egyptians, and the distance between the month's ideals and everyday life.</li>
            <li><a href="https://doi.org/10.31436/id.v14i2.101" target="_blank" rel="noopener" className="link-u">Irfan Ahmad Khan, Reflections on the Qur'an: Understanding Surahs al-Fatihah and al-Baqarah (Islamic Foundation, 2005)</a>. A study of the surah that holds the fasting verses (2:183 to 187), by a Chicago scholar who read each surah as a structured whole. <span className="text-sm text-[hsl(var(--muted-foreground))]">Disclosure: the author is the builder's grandfather.</span></li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-3xl font-semibold">Known limits</h2>
          <ul className="mt-3 space-y-2 list-disc ps-5 text-base">
            <li>Sunset (iftar) times are calculated estimates and can differ from local host schedules.</li>
            <li>Ramadan 2027 dates are calculated; local moon sighting may differ by a day.</li>
            <li>OpenStreetMap place listings are community-mapped and unconfirmed unless a host publishes a Welcome Card.</li>
            <li>Historical records from Wikidata are public records; check the source before citing.</li>
            <li>Blank fields display as "{t.common.notYetConfirmed}" rather than being guessed or filled in automatically.</li>
            <li>Anyone can report a card. A card with three open reports is hidden from Find results until an administrator reviews it.</li>
          </ul>
        </section>
      </div>
    </Page></Shell>
  );
}

const DEMO_BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/demo`;
// Screen recordings of the live site. The caption says what each shows, for anyone who does not play it.
const JUDGE_CLIPS = [
  { file: "find", seconds: 9, title: "Find a table", detail: "From the home page to a list of gatherings, then one card with its time, address and what happens on arrival." },
  { file: "make", seconds: 7, title: "Share a gathering", detail: "A host starts from the Open iftar at work template and types a title. The form counts the required fields done." },
  { file: "guide", seconds: 7, title: "Read a path", detail: "The Field Guide path on breaking the fast alone, with one record opened to its source." },
];

export function JudgesPage() {
  // The featured card is a current public announcement, never a past program.
  const params = useMemo(() => ({ trust_status: "public_source" as const }), []);
  const q = useListCards(params, { query: { queryKey: getListCardsQueryKey(params) } });
  const records = q.data?.cards ?? [];
  const FEATURED = "2027-gb-uow-world-in-westminster-iftar-marylebone";
  const featuredCard = records.find((c) => c.slug === FEATURED) ?? records[0];
  const featuredSlug = featuredCard?.slug ?? FEATURED;
  const featuredCta = featuredCard && featuredCard.slug !== FEATURED ? "Open a current announcement" : "Open the Westminster card";

  const serviceCard = records.find((c) => c.slug === "2027-salam-sacramento-weekend-community-iftar" && c.helpNeeded?.trim());
  const pathSteps = [
    { label: "1. Find a table in London", cta: "Search London", href: `${R("/find")}?city=London`, detail: "No account, no location prompt. Current cards first, last Ramadan's programs below, clearly labeled." },
    { label: "2. See what to expect", cta: featuredCta, href: R(`/c/${featuredSlug}`), detail: "Check the announcement and registration link. Open Questions before you go for details to ask the organizer." },
    serviceCard
      ? { label: "3. Help serve a meal", cta: "See SALAM’s options", href: R(`/c/${serviceCard.slug}`), detail: "In Sacramento, volunteers pack meals and bring them to guests. Open Ways to help on the card for the center’s volunteer and sponsorship dates." }
      : { label: "3. Share a gathering", cta: "Open the card maker", href: R("/create"), detail: "Start with what you know. Preview the invitation before sharing it." },
  ];
  // Shown only while a current announcement lists a way to help, so the link never leads to an empty list.
  const helpStep = records.some((c) => c.helpNeeded?.trim())
    ? [{ label: "Ways to help", cta: "See ways to help", href: `${R("/find")}?help=1`, detail: "Find iftar service, meal sponsorship and year-round volunteer programs. Check each organizer’s page for dates. Ramadan Map takes no payments." }]
    : [];
  const moreSteps = [
    ...helpStep,
    ...(serviceCard ? [{ label: "Share a gathering", cta: "Open the card maker", href: R("/create"), detail: "Preview an invitation with what you know today." }] : []),
    { label: "Ramadan Field Guide", cta: "Open the Field Guide", href: R("/field-guide"), detail: "690 place-specific customs and 365 moments, 93 of them across faiths. Each line links its source." },
    { label: "Reading paths", cta: "Open a path", href: `${R("/field-guide")}?story=institutions`, detail: "Six questions answered with sourced records, such as how hospitals, campuses, jails and prisons adapt to the fast, and who cooks the meal." },
    { label: "Gatherings near a pin", cta: "Open the map", href: `${R("/map")}?region=north-america`, detail: "Each tradition or history pin lists up to three real gatherings within 100 miles." },
    { label: "Printable flyer and door sign", cta: "Open the flyer", href: R(`/c/${featuredSlug}/flyer`), detail: "One page for a noticeboard, with a QR code to the card." },
    { label: "By the numbers", cta: "See the charts", href: R("/numbers"), detail: "The Field Guide drawn seven ways, six counted live from its own records, limits included." },
    { label: "Roots of the fast", cta: "Read Roots of the fast", href: R("/roots"), detail: "Fasting in Judaism, Christianity and Islam, each with its text and a source." },
    { label: "Methods and trust rules", cta: "Read the methods", href: R("/methods"), detail: "Trust labels, data licenses, privacy limits and known gaps." },
  ];

  // One line each. Every statement is checked by a test in data-integrity.test.mjs.
  const alsoHere = [
    { label: "Today's spotlight", cta: "See the spotlight", href: `${R("/map")}#spotlight`, detail: "One sourced record a day above the map, the same for every visitor. It changes at midnight Eastern Time." },
    { label: "Causes layer (LaunchGood)", cta: "Open the map", href: R("/map"), detail: "When LaunchGood access is configured, the map shows a Causes layer that links to LaunchGood campaigns. Ramadan Map takes no payments." },
    { label: "Email sign-in codes", cta: "Open sign-in", href: R("/host"), detail: "Hosts can sign in with a 6-digit code sent by email, good for 10 minutes, when email delivery is set up. The demo login here uses a password." },
  ];

  return (
    <Shell><Page>
      <PageHead
        kicker="Quick tour"
        title="Where can I join an iftar? How can I help?"
        lede="Start with an organizer’s public announcement. You can explore dinners and follow sources without signing in or sharing your location."
      />
      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-6 items-start">
        <section className="paper-card p-6">
          <h2 className="font-display text-2xl font-semibold">Try it in three steps</h2>
          <ol className="mt-4 divide-y divide-[hsl(var(--rule))]">
            {pathSteps.map((step) => (
              <li key={step.label} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{step.label}</p>
                  <p className="mt-1 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{step.detail}</p>
                </div>
                <Link href={step.href} className="btn btn-outline btn-sm shrink-0">
                  {step.cta}
                </Link>
              </li>
            ))}
          </ol>
          <h3 className="mt-6 font-display text-xl font-semibold">More to see</h3>
          <ul className="mt-2 divide-y divide-[hsl(var(--rule))]">
            {moreSteps.map((step) => (
              <li key={step.label} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{step.label}</p>
                  <p className="mt-1 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{step.detail}</p>
                </div>
                <Link href={step.href} className="btn btn-outline btn-sm shrink-0">{step.cta}</Link>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 font-display text-xl font-semibold">Also here</h3>
          <ul className="mt-2 divide-y divide-[hsl(var(--rule))]" data-testid="list-judges-also">
            {alsoHere.map((item) => (
              <li key={item.label} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{item.label}</p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">{item.detail}</p>
                </div>
                <Link href={item.href} className="btn btn-outline btn-sm shrink-0">
                  {item.cta}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="paper-card p-6">
            <h2 className="font-display text-2xl font-semibold">What the listings show</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="font-semibold">Current public announcements{q.isSuccess ? ` (${records.length})` : ""}</dt>
                <dd className="text-[hsl(var(--muted-foreground))] mt-1">
                  {t.judges.samplesBody} These counts describe published programs. Attendance, signups and donations are not measured here.
                </dd>
              </div>
              <div>
                <dt className="font-semibold">Other public data</dt>
                <dd className="text-[hsl(var(--muted-foreground))] mt-1">
                  OpenStreetMap place listings (kept separate, labeled unconfirmed), Wikidata US historical records, and calculated sunset times from Aladhan.
                </dd>
              </div>
            </dl>
            {!q.isLoading && records.length > 0 && (
              <ul className="mt-4 pt-3 border-t border-[hsl(var(--rule))] space-y-1.5 text-xs">
                {records.map((c) => (
                  <li key={c.id}>
                    <Link href={R(`/c/${c.slug}`)} className="link-u" data-testid={`link-record-${c.slug}`}>
                      {c.title} ({[c.city, c.region].filter(Boolean).join(", ")})
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="paper-card p-6 relative overflow-hidden">
            <h2 className="font-display text-2xl font-semibold">Optional host demo</h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
              {t.judges.credsBody}
            </p>
            <div className="mt-4 space-y-3">
              <CopyField label="Email" value={t.judges.email} testId="judge-email" />
              <CopyField label="Password" value={t.judges.password} testId="judge-password" />
            </div>
            <Link href={R("/host")} className="btn btn-primary mt-4 w-full" data-testid="link-judge-signin">
              Sign in to demo host dashboard
            </Link>
          </section>

          <section className="paper-card p-6" data-testid="section-built-by">
            <h2 className="font-display text-2xl font-semibold">{t.judges.builtTitle}</h2>
            <p className="text-sm mt-2">{t.judges.builtBody}</p>
            <p className="text-sm mt-2">
              <a href="https://michigans.me" target="_blank" rel="noopener noreferrer" className="link-u" data-testid="link-about-founder">{t.judges.aboutFounder}</a>
            </p>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mt-3">
              {t.judges.otherTools}{" "}
              {OTHER_TOOLS.map((tool, i) => (
                <span key={tool.href}>
                  <a href={tool.href} target="_blank" rel="noopener noreferrer" className="link-u">{tool.name}</a>
                  {i < OTHER_TOOLS.length - 1 ? ", " : "."}
                </span>
              ))}
            </p>
          </section>
        </div>
      </div>
      <section className="mt-8" aria-labelledby="judge-clips" data-testid="section-judge-clips">
        <h2 id="judge-clips" className="font-display text-2xl font-semibold">Three short clips</h2>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">Recorded on this site on December 12, 2026. No sound. Each plays only when you press play.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3 max-w-3xl">
          {JUDGE_CLIPS.map((clip) => (
            <figure key={clip.file} className="paper-card p-3">
              <video
                className="w-full rounded border border-[hsl(var(--rule))] bg-[hsl(var(--paper))] aspect-[390/760]"
                controls muted playsInline preload="none"
                poster={`${DEMO_BASE}/${clip.file}.jpg`}
                aria-label={clip.title}
                aria-describedby={`clip-${clip.file}`}
                data-testid={`video-judge-${clip.file}`}
              >
                <source src={`${DEMO_BASE}/${clip.file}.mp4`} type="video/mp4" />
              </video>
              <figcaption className="mt-2">
                <p className="font-semibold text-sm">{clip.title} <span className="font-normal text-[hsl(var(--muted-foreground))]">({clip.seconds} seconds)</span></p>
                <p id={`clip-${clip.file}`} className="text-xs text-[hsl(var(--muted-foreground))] mt-1">{clip.detail}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </Page></Shell>
  );
}

const OTHER_TOOLS = [
  { name: "ConditionMap", href: "https://conditionmap.com" },
  { name: "Values in Care", href: "https://valuesincare.com" },
  { name: "DecisionPlay", href: "https://decisionplay.app" },
  { name: "AccessMI", href: "https://accessmi.org" },
];

export function NotFoundPage() {
  return (
    <Shell><Page>
      <PageHead kicker="404" title={t.common.notFoundTitle} lede={t.common.notFoundBody} />
      <Link href={R()} className="btn btn-primary">{t.common.goHome}</Link>
    </Page></Shell>
  );
}
