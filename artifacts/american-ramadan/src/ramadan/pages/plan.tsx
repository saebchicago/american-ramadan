import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { useGetPlaceRequestStatus, getGetPlaceRequestStatusQueryKey, useGetCard, getGetCardQueryKey } from "@workspace/api-client-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { t, intlLocale } from "@/i18n";
import { R, usePlan, planItemEnded, fmtShortDate, fmtTime, type PlanItem } from "../lib";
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

const LIVE_STATES = ["submitted", "confirmed", "waitlisted"];

function RequestStatus({ item, ended }: { item: PlanItem; ended: boolean }) {
  const plan = usePlan();
  const token = item.request?.receiptToken ?? "";
  const live = !!item.request && LIVE_STATES.includes(item.request.status) && !ended;
  const q = useGetPlaceRequestStatus(token, { query: { enabled: !!token && live, queryKey: getGetPlaceRequestStatusQueryKey(token), refetchInterval: 60000, retry: 1 } });
  const upsertRef = useRef(plan.upsert);
  upsertRef.current = plan.upsert;
  useEffect(() => {
    if (q.data && item.request && q.data.status !== item.request.status) upsertRef.current({ ...item, isDemo: !!item.isDemo }, { request: { ...item.request, status: q.data.status } });
  }, [q.data, item]);
  if (!item.request) return null;
  const s = item.request.status === "submitted" ? "request_submitted" : item.request.status;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Chip s={s} />
      {q.isFetching && <span className="text-xs text-[hsl(var(--muted-foreground))]">{t.plan.checking}</span>}
      {q.isError && !q.isFetching && <span className="text-xs text-[hsl(var(--muted-foreground))]" data-testid={`text-status-error-${item.slug}`}>{t.plan.statusCheckFailed}</span>}
    </span>
  );
}

function PlanRow({ item, onRemove }: { item: PlanItem; onRemove: (slug: string) => void }) {
  const plan = usePlan();
  const upsertRef = useRef(plan.upsert);
  upsertRef.current = plan.upsert;
  const q = useGetCard(item.slug, { query: { queryKey: getGetCardQueryKey(item.slug), retry: 1, refetchOnWindowFocus: false } });
  const fresh = q.data;
  useEffect(() => {
    if (!fresh) return;
    const next = { title: fresh.title, hostOrganization: fresh.hostOrganization, startsAt: fresh.startsAt, timezone: fresh.timezone, endsAt: fresh.endsAt ?? null };
    const changed = next.title !== item.title || next.hostOrganization !== item.hostOrganization || next.startsAt !== item.startsAt || next.timezone !== item.timezone || next.endsAt !== (item.endsAt ?? null);
    if (changed) upsertRef.current({ ...item, isDemo: !!item.isDemo }, next);
  }, [fresh, item]);
  const shown = fresh ?? item;
  const stale = q.isError && !fresh;
  const ended = planItemEnded({ startsAt: shown.startsAt, endsAt: fresh ? fresh.endsAt : item.endsAt });
  const d = (iso?: string) => (iso ? ` ${new Date(iso).toLocaleDateString(intlLocale, { month: "short", day: "numeric" })}` : "");
  return (
    <li className="paper-card p-5 grid sm:grid-cols-[1fr_auto] gap-3 items-start" data-testid={`item-plan-${item.slug}`}>
      <div>
        {item.isDemo && <SampleBadge />}
        <Link href={R(`/c/${item.slug}`)} data-card-title className="block font-display text-2xl font-semibold mt-1 hover:text-[hsl(var(--madder))]">{shown.title}</Link>
        <p className="text-sm text-[hsl(var(--muted-foreground))]">{shown.hostOrganization} · {fmtShortDate(shown.startsAt, shown.timezone)} {fmtTime(shown.startsAt, shown.timezone)}</p>
        {stale && <p className="text-xs text-[hsl(var(--muted-foreground))]" data-testid={`text-last-saved-${item.slug}`}>{t.plan.lastSavedDetails}</p>}
        <div className="flex flex-wrap gap-2 mt-3">
          {item.savedAt && <Chip s="saved" extra={d(item.savedAt)} />}
          {item.linkOpenedAt && <Chip s="link_opened" extra={d(item.linkOpenedAt)} />}
          <RequestStatus item={item} ended={ended} />
        </div>
        {item.request && <p className="font-mono text-xs mt-2 text-[hsl(var(--muted-foreground))]">{t.plan.receipt}: {item.request.receiptToken.slice(0, 10)}</p>}
      </div>
      <button className="btn btn-ghost btn-sm" onClick={() => onRemove(item.slug)} data-testid={`button-remove-${item.slug}`}>{t.plan.remove}</button>
    </li>
  );
}

export default function PlanPage() {
  const plan = usePlan();
  const [writeFailed, setWriteFailed] = useState(false);
  const run = (ok: boolean) => setWriteFailed(!ok);
  return (
    <Shell>
      <Page>
        <PageHead kicker={t.plan.kicker} title={t.plan.title} lede={t.plan.lede} />
        {plan.items.length === 0 ? (
          <EmptyState title={t.plan.empty} body={t.plan.emptyBody}><Link href={R("/find")} className="btn btn-primary">{t.nav.find}</Link></EmptyState>
        ) : (
          <>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mb-4">{t.plan.stateHelp}</p>
            {writeFailed && <p className="text-sm text-[hsl(var(--destructive))] mb-4" role="alert" data-testid="text-plan-write-failed">{t.plan.storageFailed}</p>}
            <ul className="space-y-3">
              {plan.items.map((it) => <PlanRow key={it.slug} item={it} onRemove={(slug) => run(plan.remove(slug))} />)}
            </ul>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="btn btn-outline btn-sm mt-6" data-testid="button-clear-plan">{t.plan.clearAll}</button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-[hsl(var(--ivory))]">
                <AlertDialogHeader>
                  <AlertDialogTitle>{t.plan.clearTitle}</AlertDialogTitle>
                  <AlertDialogDescription>{t.plan.clearBody}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t.plan.clearKeep}</AlertDialogCancel>
                  <AlertDialogAction onClick={() => run(plan.clear())} data-testid="button-confirm-clear-plan">{t.plan.clearConfirm}</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </Page>
    </Shell>
  );
}
