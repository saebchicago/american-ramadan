// Charts drawn from the Field Guide's own records. Every number is counted at render time
// from traditions.ts and milestones.ts, so a chart can never drift from the data.
// Counts describe the records held here, not how widely a custom is practiced.
import { tabularRamadanStart } from "./tabular-calendar";
import { Link } from "wouter";
import { t } from "@/i18n";
import { R } from "./lib";
import { TRADITIONS } from "./traditions";
import { MILESTONES } from "./milestones";
import { ATLAS_REGIONS, COUNTRIES, JERUSALEM, type AtlasRegion } from "./atlasMeta";
import { THEMES, pinsWithTheme, type ThemeKey } from "./related";

const CUSTOM = "hsl(var(--madder))";
const MOMENT = "hsl(var(--chart-3))";

const num = (n: number) => n.toLocaleString("en-US");
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/* ---------- Counts ---------- */

export const TOTALS = {
  customs: TRADITIONS.length,
  moments: MILESTONES.length,
  records: TRADITIONS.length + MILESTONES.length,
  interfaith: MILESTONES.filter((m) => m.interfaith).length,
};

type PlaceRow = { code: string; name: string; region: AtlasRegion; customs: number; moments: number };

function placeRows(): PlaceRow[] {
  const rows = new Map<string, PlaceRow>();
  const add = (code: string | undefined, kind: "customs" | "moments") => {
    const key = code ?? "JERUSALEM";
    // Same fallback as the Field Guide, so both pages always agree on the count.
    const meta = code ? (COUNTRIES[code] ?? { name: code, region: "Americas" as AtlasRegion }) : JERUSALEM;
    const row = rows.get(key) ?? { code: key, name: meta.name, region: meta.region, customs: 0, moments: 0 };
    row[kind] += 1;
    rows.set(key, row);
  };
  TRADITIONS.forEach((r) => add(r.country, "customs"));
  MILESTONES.forEach((r) => add(r.country, "moments"));
  return [...rows.values()].sort((a, b) => b.customs + b.moments - (a.customs + a.moments) || a.name.localeCompare(b.name));
}

export const PLACES = placeRows();

export function coverageNote() {
  const first = PLACES[0];
  if (!first) return null;
  const count = first.customs + first.moments;
  return t.numbers.geography(first.name, num(count), num(TOTALS.records), pct(count, TOTALS.records));
}

const ERAS: { label: string; from: number; to: number }[] = [
  { label: "Before 1000", from: -Infinity, to: 999 },
  { label: "1000 to 1499", from: 1000, to: 1499 },
  { label: "1500 to 1799", from: 1500, to: 1799 },
  { label: "1800s", from: 1800, to: 1899 },
  { label: "1900 to 1949", from: 1900, to: 1949 },
  { label: "1950 to 1999", from: 1950, to: 1999 },
  { label: "2000s", from: 2000, to: 2009 },
  { label: "2010s", from: 2010, to: 2019 },
  { label: "2020s", from: 2020, to: Infinity },
];

/* ---------- Building blocks ---------- */

export function Figure({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <figure className="paper-card min-w-0 p-4 sm:p-6" aria-labelledby={`${id}-title`} data-testid={`viz-${id}`}>
      <figcaption>
        <h2 id={`${id}-title`} className="font-display text-2xl font-semibold leading-tight">{title}</h2>
        {note && <p className="mt-1.5 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{note}</p>}
      </figcaption>
      <div className="mt-4">{children}</div>
    </figure>
  );
}

export function Legend() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[hsl(var(--muted-foreground))]">
      <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: CUSTOM }} />{t.numbers.customs}</span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: MOMENT }} />{t.numbers.moments}</span>
    </p>
  );
}

/** One labeled bar row. Two segments when both counts are given. The count is always printed, so the bar is never the only carrier. */
function BarRow({ label, a, b, max, href, color = CUSTOM }: { label: string; a: number; b?: number; max: number; href?: string; color?: string }) {
  const total = a + (b ?? 0);
  const name = href ? <Link href={href} className="link-u">{label}</Link> : label;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1 py-1.5 text-sm">
      <span className="min-w-0 break-words leading-5">{name}</span>
      <span className="font-semibold tabular-nums">{num(total)}</span>
      <span aria-hidden className="col-span-2 flex h-2 overflow-hidden rounded-sm bg-[hsl(var(--muted))]">
        <span style={{ width: `${(a / Math.max(1, max)) * 100}%`, background: color }} />
        {b != null && b > 0 && <span style={{ width: `${(b / Math.max(1, max)) * 100}%`, background: MOMENT }} />}
      </span>
      {b != null && (
        <span className="col-span-2 text-xs tabular-nums text-[hsl(var(--muted-foreground))]">
          {t.numbers.breakdown(a, b)}
        </span>
      )}
    </li>
  );
}

/* ---------- Charts ---------- */

/** Every record as a dot at its own coordinates. No basemap: the records draw the continents. */
export function DotWorld({ className = "" }: { className?: string }) {
  const W = 720, H = 300, top = 72, bottom = -50;
  const x = (lon: number) => ((lon + 180) / 360) * W;
  const y = (lat: number) => ((top - lat) / (top - bottom)) * H;
  const inFrame = (lat: number) => lat <= top && lat >= bottom;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.numbers.dotWorldAlt(num(TOTALS.records), PLACES.length)} className={`block h-auto w-full ${className}`} style={{ direction: "ltr" }} data-testid="viz-dot-world">
      {[-30, 0, 30, 60].map((lat) => (
        <line key={lat} x1={0} x2={W} y1={y(lat)} y2={y(lat)} stroke="hsl(var(--rule))" strokeOpacity={lat === 0 ? 0.45 : 0.2} strokeWidth={1} strokeDasharray={lat === 0 ? undefined : "2 5"} />
      ))}
      <g fill={MOMENT} fillOpacity={0.85}>
        {MILESTONES.filter((m) => inFrame(m.lat)).map((m) => <circle key={m.id} cx={x(m.lon)} cy={y(m.lat)} r={2.1} />)}
      </g>
      <g fill={CUSTOM} fillOpacity={0.75}>
        {TRADITIONS.filter((r) => inFrame(r.lat)).map((r) => <circle key={r.id} cx={x(r.lon)} cy={y(r.lat)} r={2.1} />)}
      </g>
    </svg>
  );
}

export function EraBars() {
  const rows = ERAS.map((e) => ({ ...e, n: MILESTONES.filter((m) => m.year >= e.from && m.year <= e.to).length }));
  const max = Math.max(1, ...rows.map((r) => r.n));
  const recent = MILESTONES.filter((m) => m.year >= 2001).length;
  return (
    <>
      <p className="mb-3 border-s-2 border-current ps-3 text-sm font-medium">{t.numbers.chronology(num(recent), num(TOTALS.moments), pct(recent, TOTALS.moments))}</p>
      <ul>
        {rows.map((r) => <BarRow key={r.label} label={r.label} a={r.n} max={max} color={MOMENT} />)}
      </ul>
    </>
  );
}

export function RegionBars() {
  const rows = ATLAS_REGIONS.map((region) => {
    const inRegion = PLACES.filter((p) => p.region === region);
    return { region, customs: inRegion.reduce((s, p) => s + p.customs, 0), moments: inRegion.reduce((s, p) => s + p.moments, 0) };
  });
  const max = Math.max(...rows.map((r) => r.customs + r.moments));
  return (
    <ul>
      {rows.map((r) => <BarRow key={r.region} label={r.region} a={r.customs} b={r.moments} max={max} />)}
    </ul>
  );
}

export function PlaceBars({ limit = 15 }: { limit?: number }) {
  const rows = PLACES.slice(0, limit);
  const max = rows[0] ? rows[0].customs + rows[0].moments : 1;
  return (
    <ul>
      {rows.map((p) => (
        <BarRow key={p.code} label={p.name} a={p.customs} b={p.moments} max={max} href={`${R("/field-guide")}?country=${p.code === "JERUSALEM" ? "JER" : p.code}`} />
      ))}
    </ul>
  );
}

export function ThemeBars() {
  const rows = (Object.keys(THEMES) as ThemeKey[])
    .map((key) => ({ key, n: pinsWithTheme(key).length }))
    .sort((a, b) => b.n - a.n);
  const max = rows[0]?.n ?? 1;
  return (
    <ul>
      {rows.map((r) => <BarRow key={r.key} label={t.numbers.themes[r.key]} a={r.n} max={max} href={`${R("/field-guide")}?theme=${r.key}`} />)}
    </ul>
  );
}

function host(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

/** How each pin is placed, and where the text comes from. The site's limits, drawn. */
export function EvidenceBars() {
  const all = [...TRADITIONS.map((r) => ({ approximate: r.approximate, url: r.readUrl })), ...MILESTONES.map((m) => ({ approximate: m.approximate, url: m.sourceUrl }))];
  const approx = all.filter((r) => r.approximate).length;
  const hosts = new Map<string, number>();
  for (const record of all) {
    const h = host(record.url);
    if (!h) continue;
    const key = h.endsWith(".wikipedia.org") ? "wikipedia.org" : h;
    hosts.set(key, (hosts.get(key) ?? 0) + 1);
  }
  const top = [...hosts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = top[0]?.[1] ?? 1;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <h3 className="text-sm font-semibold">{t.numbers.placement}</h3>
        <div aria-hidden className="mt-2 flex h-4 overflow-hidden rounded-sm bg-[hsl(var(--muted))]">
          <span style={{ width: `${pct(all.length - approx, all.length)}%`, background: "hsl(var(--chart-4))" }} />
        </div>
        <p className="mt-2 text-sm leading-6">{t.numbers.placementLine(pct(all.length - approx, all.length), pct(approx, all.length))}</p>
        <p className="mt-3 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{t.numbers.sourceCount(num(hosts.size))}</p>
      </div>
      <div>
        <h3 className="text-sm font-semibold">{t.numbers.topSources}</h3>
        <ul className="mt-1">
          {top.map(([h, n]) => <BarRow key={h} label={h} a={n} max={max} color="hsl(var(--chart-4))" />)}
        </ul>
      </div>
    </div>
  );
}

/* ---------- Calendar drift ---------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** One bar per Hijri year, 1415 to 1460: where the fasting month falls in the solar year. */
export function CalendarDrift() {
  const W = 720, H = 300, left = 34, right = 8, topPad = 8, bottomPad = 22;
  const years = Array.from({ length: 46 }, (_, i) => 1415 + i).map((h) => {
    const start = tabularRamadanStart(h);
    // Align month boundaries across leap and ordinary years on the same 365-day axis.
    const doy = (Date.UTC(2001, start.getUTCMonth(), start.getUTCDate()) - Date.UTC(2001, 0, 1)) / 86_400_000;
    return { h, g: start.getUTCFullYear(), doy };
  });
  const colW = (W - left - right) / years.length;
  const y = (doy: number) => topPad + (doy / 365) * (H - topPad - bottomPad);
  const monthStart = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  return (
    <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={t.numbers.driftTitle}>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.numbers.driftAlt} className="block h-auto w-full min-w-[34rem]" style={{ direction: "ltr" }} data-testid="svg-drift">
      {monthStart.map((d, i) => (
        <g key={d}>
          <line x1={left} x2={W - right} y1={y(d)} y2={y(d)} stroke="hsl(var(--rule))" strokeOpacity={0.25} />
          <text x={left - 6} y={y(d + 15) + 3} textAnchor="end" fontSize={10} fill="hsl(var(--muted-foreground))">{MONTHS[i]}</text>
        </g>
      ))}
      {years.map((r, i) => {
        const x = left + i * colW + 1;
        const w = Math.max(2, colW - 2);
        const fill = r.g === 2027 ? CUSTOM : MOMENT;
        const end = r.doy + 30;
        return (
          <g key={r.h} fill={fill} fillOpacity={r.g === 2027 ? 1 : 0.7}>
            <rect x={x} y={y(r.doy)} width={w} height={y(Math.min(end, 365)) - y(r.doy)} rx={1.5} />
            {end > 365 && <rect x={x} y={y(0)} width={w} height={y(end - 365) - y(0)} rx={1.5} />}
            {((r.g % 5 === 0 && r.g !== 2025 && years[i - 1]?.g !== r.g) || r.g === 2027) && <text x={x + w / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="hsl(var(--muted-foreground))" fillOpacity={1}>{r.g}</text>}
          </g>
        );
      })}
    </svg>
    </div>
  );
}

/* ---------- Compact pieces for other pages ---------- */

export function StatRow({ className = "" }: { className?: string }) {
  const stats: [string, string][] = [
    [num(TOTALS.customs), t.numbers.customs],
    [num(TOTALS.moments), t.numbers.moments],
    [num(TOTALS.interfaith), t.numbers.acrossFaiths(num(TOTALS.moments))],
    [num(PLACES.length), t.numbers.places],
  ];
  return (
    <dl className={`grid grid-cols-2 gap-4 rounded-sm bg-[#123e43] p-5 text-[#fff3dc] sm:grid-cols-4 ${className}`}>
      {stats.map(([value, label]) => (
        <div key={label} className="flex min-w-0 flex-col gap-1">
          <dt className="order-2 text-sm">{label}</dt>
          <dd className="font-display mt-1 text-4xl font-semibold tabular-nums leading-none text-[#ffda94]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The dot map with four counts and a link to the full page. Used on Home, Learn, the Field Guide and the tour. */
export default function ReachStrip({ headingLevel = "h2" }: { headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  return (
    <section aria-labelledby="reach-title" className="paper-card min-w-0 p-4 sm:p-6" data-testid="section-reach">
      <H id="reach-title" className="font-display text-2xl font-semibold leading-tight">{t.numbers.reachTitle}</H>
      <p className="mt-1.5 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{t.numbers.reachNote}</p>
      <DotWorld className="mt-3" />
      <div className="mt-3"><Legend /></div>
      <StatRow className="mt-4" />
      <p className="mt-4 text-sm"><Link href={R("/numbers")} className="link-u font-medium" data-testid="link-numbers">{t.numbers.more}</Link></p>
    </section>
  );
}
