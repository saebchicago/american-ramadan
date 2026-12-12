import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Flag, Landmark } from "lucide-react";
import { Link } from "wouter";
import { Shell, Page, PageHead, Kicker, EmptyState, ErrorState, Bone } from "../components";
import { R } from "../lib";

export interface NearbyItem {
  id: string;
  name: string;
  kind: string;
  distance_km: number;
  source_name: string;
  source_url: string;
  license: string;
  attribution: string;
  retrieved_at: string;
  excerpt: string | null;
  inception?: string | null;
  designation?: string | null;
}

interface NearbyResponse {
  radius_km: number;
  zip: string | null;
  cell_key: string;
  total: number;
  groups: {
    historic_register: NearbyItem[];
    wikidata_places: NearbyItem[];
    wikipedia_articles: NearbyItem[];
    community_institutions_osm: NearbyItem[];
    place_names_gnis: NearbyItem[];
    archives_dpla: NearbyItem[];
  };
}

export interface HistoryItem {
  id: string;
  wikidataQid: string | null;
  name: string;
  kind: string;
  inceptionYear: number | null;
  lat: number;
  lon: number;
  city: string | null;
  region: string | null;
  wikipediaUrl: string | null;
  sourceUrl: string;
  sourceLabel: string;
  distanceMiles: number | null;
}

interface HistoryResponse {
  items: HistoryItem[];
  total: number;
  disclaimer: string;
}

async function fetchNearby(params: { zip?: string; lat?: number; lon?: number; radiusKm?: number }): Promise<NearbyResponse> {
  const qs = new URLSearchParams();
  if (params.zip) {
    qs.set("zip", params.zip);
  } else if (typeof params.lat === "number" && typeof params.lon === "number") {
    qs.set("lat", String(params.lat));
    qs.set("lon", String(params.lon));
  }
  qs.set("radius_km", String(params.radiusKm ?? 10));
  const res = await fetch(`/api/nearby?${qs.toString()}`);
  if (!res.ok) throw new Error("Could not load nearby sourced places.");
  return (await res.json()) as NearbyResponse;
}

// A US ZIP, an international postal code, or a city name. Non-ZIP places are resolved to
// a city or district level point by /api/geocode (curated centroids, then Wikidata).
export function isUsZip(value: string): boolean {
  return /^\d{5}$/.test(value.trim());
}

async function geocodePlace(place: string, country?: string): Promise<{ lat: number; lon: number }> {
  const res = await fetch(`/api/geocode?address=${encodeURIComponent(place.trim())}${country && country !== "US" ? `&country=${encodeURIComponent(country)}` : ""}`);
  if (!res.ok) throw new Error("Could not locate that place.");
  const g = (await res.json()) as { lat: number; lon: number };
  return { lat: g.lat, lon: g.lon };
}

async function fetchHistory(params: { limit?: number }): Promise<HistoryResponse> {
  const qs = new URLSearchParams();
  if (params.limit) qs.set("limit", String(params.limit));
  const res = await fetch(`/api/history${qs.toString() ? `?${qs.toString()}` : ""}`);
  if (!res.ok) throw new Error("Could not load historical places.");
  return (await res.json()) as HistoryResponse;
}

function formatSourceChip(item: NearbyItem): string {
  if (item.source_name === "Wikipedia") return `Wikipedia, ${item.license}`;
  if (item.source_name === "National Register (NPS)") return "National Register (NPS)";
  if (item.source_name === "Wikidata") return `Wikidata, ${item.license}`;
  if (item.source_name === "OpenStreetMap") return `OpenStreetMap, ${item.license}`;
  return `${item.source_name}, ${item.license}`;
}

function formatKind(kind: string): string {
  return kind.replace(/^historic:/, "").replace(/_/g, " ");
}

function NearbyRow({ item }: { item: NearbyItem }) {
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  const [reported, setReported] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim()) return;
    setErr(null);
    try {
      const res = await fetch("/api/nearby/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item_ref: item.id, reason: reason.trim() }),
      });
      if (!res.ok) throw new Error("Could not submit report.");
      setReported(true);
      setReporting(false);
      setReason("");
    } catch {
      setErr("Could not submit report. Please try again.");
    }
  }

  return (
    <li className="paper-card p-4 flex flex-col justify-between gap-2" data-testid={`item-nearby-${item.id}`}>
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-display font-semibold text-base leading-snug">{item.name}</p>
          <span className="text-xs text-[hsl(var(--muted-foreground))] shrink-0">{item.distance_km} km</span>
        </div>
        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1 capitalize">
          {[formatKind(item.kind), item.inception ? `Listed/founded ${item.inception}` : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {item.excerpt && (
          <p className="text-xs text-[hsl(var(--foreground))] mt-2 leading-relaxed">
            <span className="font-semibold uppercase tracking-wide text-[10px] text-[hsl(var(--muted-foreground))] me-1.5">
              Excerpt:
            </span>
            {item.excerpt}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[hsl(var(--rule))] text-xs">
        <a
          href={item.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="chip border-[hsl(var(--rule))] inline-flex items-center gap-1 hover:border-[hsl(var(--ink))]"
        >
          {formatSourceChip(item)}
          <ExternalLink size={11} aria-hidden />
        </a>

        {reported ? (
          <span className="text-[hsl(var(--muted-foreground))]">Report recorded</span>
        ) : (
          <button
            type="button"
            onClick={() => setReporting((v) => !v)}
            className="inline-flex items-center gap-1 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--ink))]"
            data-testid={`button-report-nearby-${item.id}`}
          >
            <Flag size={11} aria-hidden />
            Report a problem
          </button>
        )}
      </div>

      {reporting && (
        <form onSubmit={submitReport} className="mt-2 pt-2 border-t border-[hsl(var(--rule))] space-y-2">
          <label className="block text-xs font-medium" htmlFor={`report-${item.id}`}>
            What is wrong with this record?
          </label>
          <input
            id={`report-${item.id}`}
            type="text"
            inputMode="text"
            autoComplete="off"
            className="field text-xs py-1.5"
            placeholder="Incorrect location, sensitive site, closed, or broken link"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            required
          />
          {err && <p className="text-xs text-[hsl(var(--destructive))]">{err}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary text-xs py-1 px-3">
              Submit report
            </button>
            <button type="button" onClick={() => setReporting(false)} className="btn btn-ghost text-xs py-1 px-3">
              Cancel
            </button>
          </div>
        </form>
      )}
    </li>
  );
}

export function NearYouInHistory({
  zip,
  place,
  lat,
  lon,
  radiusKm = 10,
  enabled: loadEnabled = true,
  embedded = false,
  country,
}: {
  zip?: string | null;
  place?: string | null;
  lat?: number | null;
  lon?: number | null;
  radiusKm?: number;
  enabled?: boolean;
  embedded?: boolean;
  country?: string;
}) {
  const validZip = zip && isUsZip(zip) ? zip.trim() : undefined;
  const placeText = !validZip && place && !isUsZip(place) ? place.trim() : "";
  const passedCoords = typeof lat === "number" && typeof lon === "number" && !Number.isNaN(lat) && !Number.isNaN(lon);
  const placeQuery = useQuery({
    queryKey: ["nearby-place-geocode", placeText.toLowerCase(), country ?? "US"],
    queryFn: () => geocodePlace(placeText, country),
    enabled: Boolean(loadEnabled && placeText && !passedCoords),
    staleTime: 10 * 60 * 1000,
  });
  if (placeQuery.data) {
    lat = placeQuery.data.lat;
    lon = placeQuery.data.lon;
  }
  const hasCoords = typeof lat === "number" && typeof lon === "number" && !Number.isNaN(lat) && !Number.isNaN(lon);
  const enabled = Boolean(loadEnabled && (validZip || hasCoords));

  const { data, isLoading, isError } = useQuery({
    queryKey: ["nearby-places", validZip ?? `${lat?.toFixed(2)},${lon?.toFixed(2)}`, radiusKm],
    queryFn: () => fetchNearby({ zip: validZip, lat: hasCoords ? (lat as number) : undefined, lon: hasCoords ? (lon as number) : undefined, radiusKm }),
    enabled,
  });

  if (!enabled) return null;

  const groups: Array<{
    key: keyof NearbyResponse["groups"];
    title: string;
    isOsm?: boolean;
  }> = [
    { key: "historic_register", title: "National Register (NPS)" },
    { key: "wikidata_places", title: "Wikidata places" },
    { key: "wikipedia_articles", title: "Wikipedia articles" },
    { key: "community_institutions_osm", title: "Community institutions (OpenStreetMap)", isOsm: true },
    { key: "place_names_gnis", title: "Place names (USGS GNIS)" },
  ];

  const hasAnyOsm = (data?.groups.community_institutions_osm.length ?? 0) > 0;

  return (
    <section
      className={embedded ? "" : "mt-10"}
      aria-label={embedded ? "Nearby public records" : undefined}
      aria-labelledby={embedded ? undefined : "near-history-place-heading"}
      data-testid="section-near-history"
    >
      {!embedded && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <Kicker>Public records</Kicker>
            <h2 id="near-history-place-heading" className="font-display text-2xl font-semibold mt-1">
              Near you in history and place
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <a
              href="https://www.hmdb.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="link-u inline-flex items-center gap-1"
              data-testid="link-hmdb-outbound"
            >
              See markers on HMdb.org
              <ExternalLink size={11} aria-hidden />
            </a>
            <Link href={R("/methods")} className="link-u">
              Data credits and licenses
            </Link>
            <Link href={R("/history")} className="link-u">
              Browse directory
            </Link>
          </div>
        </div>
      )}

      <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
        Public records within {data?.radius_km ?? radiusKm} km for all communities. Ordered by distance only. Check the source before citing.
      </p>

      {isLoading && (
        <div className="mt-4 grid sm:grid-cols-2 gap-3">
          <Bone className="h-24" />
          <Bone className="h-24" />
        </div>
      )}

      {isError && (
        <p className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">
          Could not load nearby public records right now. Try refreshing in a moment.
        </p>
      )}

      {!isLoading && !isError && data && data.total === 0 && (
        <div className="mt-4 paper-card p-5 text-sm text-[hsl(var(--muted-foreground))]" data-testid="nearby-empty">
          No places found within {data.radius_km} km.
        </div>
      )}

      {!isLoading && !isError && data && data.total > 0 && (
        <div className="mt-5 space-y-6">
          {groups.map(({ key, title, isOsm }) => {
            const items = data.groups[key];
            if (!items || items.length === 0) return null;
            return (
              <div key={key} data-testid={`nearby-group-${key}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-[hsl(var(--rule))]">
                  <h3 className="font-display text-lg font-semibold">
                    {title} <span className="text-xs font-normal text-[hsl(var(--muted-foreground))]">({items.length})</span>
                  </h3>
                  {isOsm && (
                    <a
                      href="https://www.openstreetmap.org/copyright"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-u text-xs"
                      data-testid="link-osm-copyright"
                    >
                      © OpenStreetMap
                    </a>
                  )}
                </div>
                <ul className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {items.slice(0, 6).map((item) => (
                    <NearbyRow key={item.id} item={item} />
                  ))}
                </ul>
              </div>
            );
          })}

          {hasAnyOsm && (
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              OpenStreetMap entries are kept separate from other datasets and are not merged or ranked by religion.{" "}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="link-u"
              >
                © OpenStreetMap
              </a>
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export const NearYouInHistoryAndPlace = NearYouInHistory;

export default function HistoryPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["history-all"],
    queryFn: () => fetchHistory({ limit: 500 }),
  });

  const grouped = new Map<string, HistoryItem[]>();
  for (const item of data?.items ?? []) {
    const key = item.region || "Other US locations";
    const list = grouped.get(key) ?? [];
    list.push(item);
    grouped.set(key, list);
  }
  const sections = Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b));

  return (
    <Shell>
      <Page>
        <PageHead
          kicker="Public records"
          title="Near you in history and place"
          lede="Community places and historic properties from Wikidata and, in the US, the National Register of Historic Places (NPS) and USGS GNIS. From public records. Check the source before citing."
        />

        <div className="mb-6 flex flex-wrap gap-4 text-xs">
          <a
            href="https://www.hmdb.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="link-u inline-flex items-center gap-1"
          >
            See markers on HMdb.org
            <ExternalLink size={11} aria-hidden />
          </a>
          <Link href={R("/methods")} className="link-u">
            Data credits, licenses, and vintage
          </Link>
        </div>

        {isLoading && (
          <div className="space-y-3">
            <Bone className="h-20" />
            <Bone className="h-20" />
            <Bone className="h-20" />
          </div>
        )}

        {isError && <ErrorState onRetry={() => refetch()} />}

        {!isLoading && !isError && sections.length === 0 && (
          <EmptyState
            title="No public records loaded yet"
            body="Run the NRHP, GNIS, and Wikidata importers to populate sourced places."
          >
            <Link href={R("/find")} className="btn btn-primary">
              Find a gathering
            </Link>
          </EmptyState>
        )}

        {!isLoading && !isError && sections.length > 0 && (
          <div className="space-y-8">
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Showing {data?.total ?? 0} sample records across {sections.length} datasets. Search by ZIP on{" "}
              <Link href={R("/find")} className="link-u">
                Find a gathering
              </Link>{" "}
              to see all places within 10 km.
            </p>
            {sections.map(([groupName, items]) => (
              <section key={groupName} aria-labelledby={`history-group-${groupName}`}>
                <h2
                  id={`history-group-${groupName}`}
                  className="font-display text-xl font-semibold flex items-center gap-2 pb-2 border-b border-[hsl(var(--rule))]"
                >
                  <Landmark size={18} className="text-[hsl(var(--neutral-accent))]" aria-hidden />
                  {groupName}
                  <span className="text-xs font-normal text-[hsl(var(--muted-foreground))]">({items.length})</span>
                </h2>
                <ul className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {items.map((item) => (
                    <li key={item.id} className="paper-card p-4 flex flex-col justify-between gap-2">
                      <div>
                        <p className="font-display font-semibold text-base leading-snug">{item.name}</p>
                        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1 capitalize">
                          {[formatKind(item.kind), item.inceptionYear ? `Listed/founded ${item.inceptionYear}` : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs pt-1 border-t border-[hsl(var(--rule))]">
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-u inline-flex items-center gap-1"
                        >
                          {item.sourceLabel}
                          <ExternalLink size={11} aria-hidden />
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Page>
    </Shell>
  );
}
