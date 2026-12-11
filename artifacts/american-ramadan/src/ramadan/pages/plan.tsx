import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { useGetPlaceRequestStatus, getGetPlaceRequestStatusQueryKey } from "@workspace/api-client-react";
import { t, intlLocale } from "@/i18n";
import { R, usePlan, fmtShortDate, fmtTime, type PlanItem } from "../lib";
import { Shell, Page, PageHead, EmptyState, SampleBadge } from "../components";

const STATE_STYLE: Record<string, string> = {
  saved: "text-[hsl(var(--ink))]",
  link_opened: "text-[hsl(var(--muted-foreground))] border-dashed",
  request_submitted: "text-[hsl(var(--muted-foreground))] bg-[hsl(var(--neutral-accent-wash))]",
  confirmed: "text-[hsl(var(--verdigris))] bg-[hsl(var(--verdigris-wash))]",
  waitlisted: "text-[hsl(var(--ink))] bg-[hsl(var(--muted))]",
  cancelled: "text-[hsl(var(--destructive))]",
};
const Chip = ({ s, extra }: { s: string; extra?: string }) => <span className={`chip ${STATE_STYLE[s]}`} data-testid={`status-plan-${s}`}>{t.plan.states[s]}{extra && <span className="font-normal">{extra}</span>}</span>;

function RequestStatus({ item }: { item: PlanItem }) {
  const plan = usePlan();
  const token = item.request?.receiptToken ?? "";
  const q = useGetPlaceRequestStatus(token, { query: { enabled: !!token && item.request?.status === "submitted", queryKey: getGetPlaceRequestStatusQueryKey(token), refetchInterval: 60000 } });
  const upsertRef = useRef(plan.upsert);
  upsertRef.current = plan.upsert;
  useEffect(() => {
    if (q.data && item.request && q.data.status !== item.request.status) upsertRef.current({ ...item, isDemo: !!item.isDemo }, { request: { ...item.request, status: q.data.status } });
  }, [q.data, item]);
  if (!item.request) return null;
  const s = item.request.status === "submitted" ? "request_submitted" : item.request.status;
  return (
    <span className="inline-flex items-center gap-2">
      <Chip s={s} />
      {q.isFetching && <span className="text-xs text-[hsl(var(--muted-foreground))]">{t.plan.checking}</span>}
    </span>
  );
}

export default function PlanPage() {
  const plan = usePlan();
  const d = (iso?: string) => (iso ? ` ${new Date(iso).toLocaleDateString(intlLocale, { month: "short", day: "numeric" })}` : "");
  return (
    <Shell>
      <Page>
        <PageHead kicker={t.plan.kicker} title={t.plan.title} lede={t.plan.lede} />
        {plan.items.length === 0 ? (
          <EmptyState title={t.plan.empty} body={t.plan.emptyBody}><Link href={R("/find")} className="btn btn-primary">{t.nav.find}</Link></EmptyState>
        ) : (
          <>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mb-4">{t.plan.stateHelp}</p>
            <ul className="space-y-3">
              {plan.items.map((it) => (
                <li key={it.slug} className="paper-card p-5 grid sm:grid-cols-[1fr_auto] gap-3 items-start" data-testid={`item-plan-${it.slug}`}>
                  <div>
                    {it.isDemo && <SampleBadge />}
                    <Link href={R(`/c/${it.slug}`)} data-card-title className="block font-display text-2xl font-semibold mt-1 hover:text-[hsl(var(--madder))]">{it.title}</Link>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">{it.hostOrganization} · {fmtShortDate(it.startsAt, it.timezone)} {fmtTime(it.startsAt, it.timezone)}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {it.savedAt && <Chip s="saved" extra={d(it.savedAt)} />}
                      {it.linkOpenedAt && <Chip s="link_opened" extra={d(it.linkOpenedAt)} />}
                      <RequestStatus item={it} />
                    </div>
                    {it.request && <p className="font-mono text-xs mt-2 text-[hsl(var(--muted-foreground))]">{t.plan.receipt}: {it.request.receiptToken.slice(0, 10)}</p>}
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => plan.remove(it.slug)} data-testid={`button-remove-${it.slug}`}>{t.plan.remove}</button>
                </li>
              ))}
            </ul>
            <button className="btn btn-outline btn-sm mt-6" onClick={() => plan.clear()} data-testid="button-clear-plan">{t.plan.clearAll}</button>
          </>
        )}
      </Page>
    </Shell>
  );
}
