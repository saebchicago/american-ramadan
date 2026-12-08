import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Landmark } from "lucide-react";
import { Link } from "wouter";
import { Shell, Page, PageHead, Kicker, EmptyState, ErrorState, Bone } from "../components";
import { R } from "../lib";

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

async function fetchHistory(params: { near?: string; radius?: number; limit?: number }): Promise<HistoryResponse> {
  const qs = new URLSearchParams();
  if (params.near) qs.set("near", params.near);
  if (params.radius) qs.set("radius", String(params.radius));
  if (params.limit) qs.set("limit", String(params.limit));
  const res = await fetch(`/api/history${qs.toString() ? `?${qs.toString()}` : ""}`);
  if (!res.ok) throw new Error("Could not load historical places.");
  return (await res.json()) as HistoryResponse;
}

export function NearYouInHistory({ lat, lon }: { lat?: number | null; lon?: number | null }) {
  const enabled = typeof lat === "number" && typeof lon === "number" && !Number.isNaN(lat) && !Number.isNaN(lon);
  const near = enabled ? `${lat},${lon}` : undefined;
  const { data } = useQuery({
    queryKey: ["history-near", near],
    queryFn: () => fetchHistory({ near, radius: 50, limit: 3 }),
    enabled,
  });

  if (!data || data.items.length === 0) return null;

  return (
    <section className="mt-10" aria-labelledby="near-history-heading" data-testid="section-near-history">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Kicker>Near you in history</Kicker>
        <Link href={R("/history")} className="link-u text-xs">
          Browse all states
        </Link>
      </div>
      <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
        {data.disclaimer}
      </p>
      <ul className="mt-3 grid sm:grid-cols-3 gap-3">
        {data.items.map((item) => (
          <li key={item.id} className="paper-card p-4 flex flex-col justify-between gap-2" data-testid={`item-history-${item.id}`}>
            <div>
              <p className="font-display font-semibold text-base leading-snug">{item.name}</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                {[
                  item.inceptionYear ? `Founded ${item.inceptionYear}` : null,
                  item.distanceMiles !== null ? `${item.distanceMiles} mi` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs pt-1 border-t border-[hsl(var(--rule))]">
              <a href={item.sourceUrl} target="_blank" rel="noopener" className="link-u inline-flex items-center gap-1">
                {item.sourceLabel}
                <ExternalLink size={11} aria-hidden />
              </a>
              {item.wikipediaUrl && (
                <a href={item.wikipediaUrl} target="_blank" rel="noopener" className="link-u inline-flex items-center gap-1">
                  Wikipedia
                  <ExternalLink size={11} aria-hidden />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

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
  const states = Array.from(grouped.entries()).sort(([a], [b]) => {
    if (a === "Other US locations") return 1;
    if (b === "Other US locations") return -1;
    return a.localeCompare(b);
  });

  return (
    <Shell>
      <Page>
        <PageHead
          kicker="Public records"
          title="Near you in history"
          lede="Mosques and Islamic centers in the United States listed in Wikidata public records. From public records. Verify before citing."
        />

        {isLoading ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="paper-card p-5 space-y-2">
                <Bone className="h-5 w-1/3" />
                <Bone className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load public history records."
            body="Check your connection and try reloading the page."
            onRetry={() => refetch()}
          />
        ) : states.length === 0 ? (
          <EmptyState
            title="No historical records loaded yet."
            body="When public Wikidata records or sourced editor entries are imported, they will appear here grouped by state."
          >
            <Link href={R("/find")} className="btn btn-primary">
              Find a gathering
            </Link>
          </EmptyState>
        ) : (
          <div className="space-y-10">
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Showing {data?.total ?? 0} sourced records across {states.length} groups. {data?.disclaimer}
            </p>
            {states.map(([stateCode, items]) => (
              <section key={stateCode} aria-labelledby={`state-${stateCode}`}>
                <h2 id={`state-${stateCode}`} className="font-display text-2xl font-semibold flex items-center gap-2">
                  <Landmark size={18} className="text-[hsl(var(--madder))]" aria-hidden />
                  {stateCode}
                  <span className="font-mono text-xs text-[hsl(var(--muted-foreground))] font-normal">
                    ({items.length})
                  </span>
                </h2>
                <div className="rule-double mt-2 mb-4" />
                <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {items.map((item) => (
                    <li key={item.id} className="paper-card p-4 flex flex-col justify-between gap-2">
                      <div>
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
                          {[item.city, item.region, item.inceptionYear ? `Founded ${item.inceptionYear}` : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs pt-2 border-t border-[hsl(var(--rule))]">
                        <a href={item.sourceUrl} target="_blank" rel="noopener" className="link-u inline-flex items-center gap-1">
                          {item.sourceLabel}
                          <ExternalLink size={11} aria-hidden />
                        </a>
                        {item.wikipediaUrl && (
                          <a href={item.wikipediaUrl} target="_blank" rel="noopener" className="link-u inline-flex items-center gap-1">
                            Wikipedia
                            <ExternalLink size={11} aria-hidden />
                          </a>
                        )}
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
