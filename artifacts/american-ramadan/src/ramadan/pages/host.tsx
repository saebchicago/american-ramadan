import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Plus, Copy, Pencil, ShieldCheck, Ban, Inbox, AlertTriangle, LogOut } from "lucide-react";
import {
  useGetCurrentUser, getGetCurrentUserQueryKey, useLogoutHost, useListHostCards, getListHostCardsQueryKey, useDuplicateHostCard, useConfirmHostCard,
  useCancelHostCard, useListHostCardRequests, getListHostCardRequestsQueryKey, useUpdateHostRequestStatus, useCreateCardSeries, useUpdateSeriesNights,
  useUpdateGuideStatus, useRunIntakeAssist, getListGuidesQueryKey, useUpdateHostCard, getListCardsQueryKey, type WelcomeCard, type HostPlaceRequest, type CardSeries, type FirstTimeGuide, type RequestStatusUpdateStatus,
} from "@workspace/api-client-react";
import { t, intlLocale } from "@/i18n";
import { R, fmtShortDate, fmtTime, typeLabel } from "../lib";
import { Shell, Page, PageHead, AuthPanel, TrustBadge, SampleBadge, ErrorState, EmptyState, CardSkeleton, CopyField, Kicker, Bone } from "../components";
import { emptyForm } from "../card-form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

export function HostPage() {
  const me = useGetCurrentUser();
  const [, navigate] = useLocation();
  return (
    <Shell>
      <Page className="max-w-5xl">
        <div className="grid md:grid-cols-[1fr_1fr] gap-10 items-start">
          <PageHead kicker={t.host.kicker} title={t.host.title} lede={t.home.hostsBody} />
          <div className="paper-card p-6">
            {me.isLoading ? <div className="space-y-3"><Bone className="h-10" /><Bone className="h-10" /></div> : me.data?.user ? (
              <div className="space-y-4">
                <p>{t.host.welcome} <span className="font-semibold">{me.data.user.email}</span></p>
                <Link href={R("/host/dashboard")} className="btn btn-primary w-full" data-testid="link-dashboard">{t.dash.kicker}</Link>
              </div>
            ) : <AuthPanel onDone={() => navigate(R("/host/dashboard"))} />}
          </div>
        </div>
      </Page>
    </Shell>
  );
}

type HostRequest = HostPlaceRequest;
const REQUEST_STATUSES = ["submitted", "confirmed", "waitlisted", "cancelled"] as const;

function RequestRow({ r, cardId, announce }: { r: HostRequest; cardId: string; announce: (msg: string) => void }) {
  const upd = useUpdateHostRequestStatus();
  const qc = useQueryClient();
  const ref = useRef<HTMLSelectElement>(null);
  const [value, setValue] = useState<string>(r.status);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setValue(r.status); }, [r.status]);
  const headingId = `rh-${r.id}`;
  const change = (next: string) => {
    const previous = value;
    setValue(next);
    setFailed(false);
    upd.mutate({ id: r.id, data: { status: next as RequestStatusUpdateStatus } }, {
      onSuccess: () => { announce(t.dash.requestStatusUpdated); qc.invalidateQueries({ queryKey: getListHostCardRequestsQueryKey(cardId) }); ref.current?.focus(); },
      onError: () => { setValue(previous); setFailed(true); announce(t.dash.requestStatusFailed); ref.current?.focus(); },
    });
  };
  return (
    <li className="py-3 grid sm:grid-cols-[1fr_auto] gap-2 items-center" data-testid={`row-request-${r.id}`}>
      <div>
        <p id={headingId} className="font-semibold">{r.guestName} <span className="font-normal text-sm text-[hsl(var(--muted-foreground))]">· {r.partySize}</span></p>
        <p className="text-sm font-mono">{r.contactValue}</p>
        {r.note && <p className="text-sm italic mt-1">{r.note}</p>}
      </div>
      <div>
        <select ref={ref} id={`rs-${r.id}`} className="field btn-sm w-auto" value={value} aria-label={t.dash.requestStatusFor(r.guestName, r.partySize)} aria-busy={upd.isPending} data-testid={`select-request-status-${r.id}`}
          onChange={(e) => change(e.target.value)}>
          {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{t.plan.states[s === "submitted" ? "request_submitted" : s]}</option>)}
        </select>
        {failed && <p className="text-sm mt-1 text-[hsl(var(--destructive))]">{t.dash.requestStatusFailed}</p>}
      </div>
    </li>
  );
}

function Requests({ cardId }: { cardId: string }) {
  const q = useListHostCardRequests(cardId, { query: { enabled: !!cardId, queryKey: getListHostCardRequestsQueryKey(cardId) } });
  const [message, setMessage] = useState("");
  if (q.isLoading) return <Bone className="h-16 mt-3" />;
  if (q.isError) return <div className="mt-3"><ErrorState onRetry={() => q.refetch()} /></div>;
  if (!q.data?.length) return <p className="text-sm mt-3 text-[hsl(var(--muted-foreground))]">{t.dash.noRequests}</p>;
  const announce = (msg: string) => { setMessage(""); window.setTimeout(() => setMessage(msg), 50); };
  return (
    <>
      <p role="status" aria-live="polite" className="sr-only" data-testid={`status-requests-${cardId}`}>{message}</p>
      <ul className="mt-3 divide-y divide-[hsl(var(--rule))] border-y border-[hsl(var(--rule))]">
        {q.data.map((r) => <RequestRow key={r.id} r={r} cardId={cardId} announce={announce} />)}
      </ul>
    </>
  );
}

function AdminTrustControls({ c }: { c: WelcomeCard }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [label, setLabel] = useState<"" | "public_source" | "previous_ramadan">(
    c.trustStatus === "public_source" || c.trustStatus === "previous_ramadan" ? c.trustStatus : "",
  );
  const [sourceUrl, setSourceUrl] = useState(c.publicSourceUrl ?? "");
  const update = useUpdateHostCard();
  const eventEndMs = c.endsAt
    ? new Date(c.endsAt).getTime()
    : new Date(c.startsAt).getTime() + 4 * 60 * 60 * 1000;
  const isPast = eventEndMs < Date.now();
  const validSource = /^https?:\/\/\S+$/i.test(sourceUrl.trim());
  const canSave = !update.isPending &&
    (label !== "public_source" || validSource) &&
    (label !== "previous_ramadan" || isPast);
  return (
    <form
      className="mt-4 rounded border border-[hsl(var(--rule))] p-3"
      data-testid={`form-admin-trust-${c.id}`}
      onSubmit={(event) => {
        event.preventDefault();
        update.mutate(
          {
            id: c.id,
            data: {
              adminTrustStatus: label || null,
              publicSourceUrl: label === "public_source" ? sourceUrl.trim() : null,
            },
          },
          {
            onSuccess: () => {
              qc.invalidateQueries({ queryKey: getListHostCardsQueryKey() });
              qc.invalidateQueries({ queryKey: getListCardsQueryKey() });
              toast({ title: t.maker.saved });
            },
            onError: () => toast({ title: t.common.errorTitle, variant: "destructive" }),
          },
        );
      }}
    >
      <label className="field-label" htmlFor={`admin-trust-${c.id}`}>{t.dash.publicCardLabel}</label>
      <select
        id={`admin-trust-${c.id}`}
        className="field"
        value={label}
        onChange={(event) => setLabel(event.target.value as typeof label)}
        data-testid={`select-admin-trust-${c.id}`}
      >
        <option value="">{t.dash.noSpecialLabel}</option>
        <option value="public_source">{t.find.publicSource}</option>
        <option value="previous_ramadan">{t.find.previousRamadan}</option>
      </select>
      {label === "public_source" && (
        <div className="mt-3">
          <label className="field-label" htmlFor={`source-url-${c.id}`}>{t.dash.announcementUrl}</label>
          <input
            id={`source-url-${c.id}`}
            className="field"
            type="url"
            inputMode="url"
            autoComplete="url"
            required
            value={sourceUrl}
            onChange={(event) => setSourceUrl(event.target.value)}
            data-testid={`input-source-url-${c.id}`}
          />
          {!validSource && <p className="mt-1 text-sm text-[hsl(var(--destructive))]">{t.dash.announcementUrlError}</p>}
        </div>
      )}
      {label === "previous_ramadan" && !isPast && (
        <p className="mt-2 text-sm text-[hsl(var(--destructive))]">{t.dash.previousOnlyPast}</p>
      )}
      <button className="btn btn-outline btn-sm mt-3" type="submit" disabled={!canSave} data-testid={`button-save-admin-trust-${c.id}`}>
        {t.dash.saveLabel}
      </button>
    </form>
  );
}

function CardRow({ c, admin = false }: { c: WelcomeCard; admin?: boolean }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showReq, setShowReq] = useState(false);
  const inv = { onSuccess: () => qc.invalidateQueries({ queryKey: getListHostCardsQueryKey() }), onError: () => toast({ title: t.common.errorTitle, variant: "destructive" as const }) };
  const dup = useDuplicateHostCard();
  const conf = useConfirmHostCard();
  const canc = useCancelHostCard();
  const cancelled = c.trustStatus === "cancelled_expired";
  return (
    <li className="paper-card p-5" data-testid={`row-card-${c.id}`}>
      {c.trustStatus === "needs_reconfirmation" && (
        <div role="alert" className="flex gap-3 items-start bg-[hsl(var(--neutral-accent-wash))] rounded p-3 mb-4 text-sm">
          <AlertTriangle size={18} className="shrink-0 text-[hsl(var(--muted-foreground))]" aria-hidden />
          <div className="flex-1">{t.dash.reconfirm}</div>
          <button className="btn btn-ink btn-sm" disabled={conf.isPending} onClick={() => conf.mutate({ id: c.id }, inv)} data-testid={`button-reconfirm-${c.id}`}>{t.dash.confirm}</button>
        </div>
      )}
      <div className="flex flex-wrap gap-2 items-center">{c.isDemo && <SampleBadge />}<TrustBadge status={c.trustStatus} confirmedAt={c.confirmedAt} /><span className="kicker ms-auto">{typeLabel(c.gatheringType)} · {c.status}</span></div>
      <h3 data-card-title className="font-display text-2xl font-semibold mt-2">{c.title}</h3>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">{fmtShortDate(c.startsAt, c.timezone)} {fmtTime(c.startsAt, c.timezone)} · {c.venueName}</p>
      {c.counts && (
        <p className="mt-3 font-mono text-xs text-[hsl(var(--muted-foreground))]" aria-label={t.dash.counts} title={t.dash.counts}>
          {c.counts.views} {t.dash.views} · {c.counts.shares} {t.dash.shares} · {c.counts.calendarAdds} {t.dash.calendarAdds} · {c.counts.invitesCreated} {t.dash.invites}
        </p>
      )}
      {c.belongingSummary && (
        <p className="mt-3 text-sm" data-testid={`text-belonging-summary-${c.id}`}>
          {t.dash.belongingSummary(c.belongingSummary.responseCount, c.belongingSummary.welcomeAverage, c.belongingSummary.belongingAverage)}
          {" "}<span className="text-xs text-[hsl(var(--muted-foreground))]">{t.dash.belongingNote}</span>
        </p>
      )}
      <div className="flex flex-wrap gap-2 mt-4">
        <Link href={R(`/host/cards/${c.id}/edit`)} className="btn btn-outline btn-sm" data-testid={`link-edit-${c.id}`}><Pencil size={14} aria-hidden />{t.dash.edit}</Link>
        <Link href={R(`/c/${c.slug}`)} className="btn btn-ghost btn-sm" data-testid={`link-view-${c.id}`}><ExternalLink size={14} aria-hidden />{t.dash.view}</Link>
        <button className="btn btn-ghost btn-sm" disabled={dup.isPending} onClick={() => dup.mutate({ id: c.id }, inv)} data-testid={`button-duplicate-${c.id}`}><Copy size={14} aria-hidden />{t.dash.duplicate}</button>
        {!cancelled && <button className="btn btn-ghost btn-sm" disabled={conf.isPending} onClick={() => conf.mutate({ id: c.id }, { ...inv, onSuccess: () => { inv.onSuccess(); toast({ title: t.trust.labels.host_confirmed }); } })} data-testid={`button-confirm-${c.id}`}><ShieldCheck size={14} aria-hidden />{t.dash.confirm}</button>}
        <button className="btn btn-ghost btn-sm" aria-expanded={showReq} onClick={() => setShowReq((s) => !s)} data-testid={`button-requests-${c.id}`}><Inbox size={14} aria-hidden />{t.dash.requests}</button>
        {!cancelled && (
          <AlertDialog>
            <AlertDialogTrigger asChild><button className="btn btn-ghost btn-sm text-[hsl(var(--destructive))]" data-testid={`button-cancel-${c.id}`}><Ban size={14} aria-hidden />{t.dash.cancelCard}</button></AlertDialogTrigger>
            <AlertDialogContent className="bg-[hsl(var(--ivory))]">
              <AlertDialogHeader><AlertDialogTitle className="font-display text-2xl">{t.dash.cancelTitle}</AlertDialogTitle><AlertDialogDescription>{t.dash.cancelBody}</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t.dash.keepGathering}</AlertDialogCancel>
                <AlertDialogAction className="bg-[hsl(var(--destructive))]" onClick={() => canc.mutate({ id: c.id }, inv)} data-testid={`button-confirm-cancel-${c.id}`}>{t.dash.cancelCard}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
      {admin && <AdminTrustControls key={`${c.id}-${c.trustStatus}`} c={c} />}
      {showReq && <Requests cardId={c.id} />}
    </li>
  );
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}-${String(value.getUTCDate()).padStart(2, "0")}`;
}

// Real occurrences only. Weekdays come from the date string (UTC noon), never the browser zone.
function seriesDates(start: string, end: string, pattern: string) {
  const out: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return out;
  const step = pattern === "weekly" ? 7 : 1;
  let d = start;
  if (pattern === "every_friday_ramadan") {
    while (d <= end && !isFriday(d) && out.length < 400) d = addDays(d, 1);
  }
  const stride = pattern === "every_friday_ramadan" ? 7 : step;
  while (d <= end && out.length < 60) { out.push(d); d = addDays(d, stride); }
  return out;
}

function isFriday(date: string) {
  return new Date(`${date}T12:00:00Z`).getUTCDay() === 5;
}

function nextFriday(date: string) {
  const value = new Date(`${date}T12:00:00Z`);
  const days = (5 - value.getUTCDay() + 7) % 7 || 7;
  value.setUTCDate(value.getUTCDate() + days);
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}-${String(value.getUTCDate()).padStart(2, "0")}`;
}

function SeriesItem({ s }: { s: CardSeries }) {
  const [nights, setNights] = useState<Record<string, string>>(s.nightOverrides);
  const dates = seriesDates(s.startDate, s.endDate, s.recurrencePattern);
  const upd = useUpdateSeriesNights();
  const qc = useQueryClient();
  const { toast } = useToast();
  return (
    <li className="paper-card p-5" data-testid={`row-series-${s.id}`}>
      <h4 className="font-display text-xl font-semibold">{s.title}</h4>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">{s.recurrencePattern} · {s.startDate} to {s.endDate}</p>
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 mt-4">
        {dates.map((n) => (
          <li key={n}>
            <label className="text-xs font-mono block mb-0.5" htmlFor={`n-${s.id}-${n}`}>{new Date(`${n}T12:00:00Z`).toLocaleDateString(intlLocale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}</label>
            <select id={`n-${s.id}-${n}`} className={`field btn-sm ${nights[n] ? "border-[hsl(var(--madder))]" : ""}`} value={nights[n] ?? "scheduled"} data-testid={`select-night-${n}`}
              onChange={(e) => { const v = { ...nights }; if (e.target.value === "scheduled") delete v[n]; else v[n] = e.target.value; setNights(v); }}>
              {Object.entries(t.dash.nightOptions).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </li>
        ))}
      </ul>
      <button className="btn btn-ink btn-sm mt-4" disabled={upd.isPending} data-testid={`button-save-nights-${s.id}`}
        onClick={() => upd.mutate({ id: s.id, data: { nightOverrides: Object.fromEntries(Object.entries(nights).filter(([k]) => dates.includes(k))) } }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListHostCardsQueryKey() }); toast({ title: t.maker.saved }); } })}>{t.dash.saveNights}</button>
    </li>
  );
}

function SeriesSection({ series }: { series: CardSeries[] }) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
  const [f, setF] = useState({ title: "", recurrencePattern: "nightly", startDate: "2027-02-08", endDate: "2027-03-09", timezone: tz });
  const create = useCreateCardSeries();
  const qc = useQueryClient();
  const weeklyStartMismatch = f.recurrencePattern === "weekly" && !isFriday(f.startDate);
  return (
    <section className="mt-14" aria-labelledby="series">
      <Kicker>{t.dash.series}</Kicker>
      <h2 id="series" className="font-display text-3xl font-semibold mt-1">{t.dash.series}</h2>
      <p className="text-[hsl(var(--muted-foreground))]">{t.dash.seriesBody}</p>
      <form className="paper-card p-5 mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end" onSubmit={(e) => { e.preventDefault(); create.mutate({ data: f }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListHostCardsQueryKey() }); setF({ ...f, title: "" }); } }); }}>
        <div className="lg:col-span-2"><label className="field-label" htmlFor="s-title">{t.dash.seriesTitle}</label><input id="s-title" className="field" required minLength={2} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} data-testid="input-series-title" /></div>
        <div><label className="field-label" htmlFor="s-pat">{t.dash.pattern}</label><select id="s-pat" className="field" value={f.recurrencePattern} onChange={(e) => setF({ ...f, recurrencePattern: e.target.value })} data-testid="select-series-pattern"><option value="nightly">{t.recurrence.nightly}</option><option value="weekly">{t.recurrence.weekly}</option></select></div>
        <div><label className="field-label" htmlFor="s-start">{t.dash.startDate}</label><input id="s-start" type="date" className="field" required value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} data-testid="input-series-start" /></div>
        <div><label className="field-label" htmlFor="s-end">{t.dash.endDate}</label><input id="s-end" type="date" className="field" required value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} data-testid="input-series-end" /></div>
        {weeklyStartMismatch && <div className="sm:col-span-2 lg:col-span-5 flex flex-wrap items-center gap-3 text-sm" role="alert">
          <span>{t.dash.seriesFridayWarning}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setF({ ...f, startDate: nextFriday(f.startDate) })} data-testid="button-move-series-to-friday">{t.maker.moveToFriday}</button>
        </div>}
        <button className="btn btn-primary sm:col-span-2 lg:col-span-5" disabled={create.isPending || weeklyStartMismatch} data-testid="button-create-series"><Plus size={16} aria-hidden />{t.dash.createSeries}</button>
        {create.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))] sm:col-span-2 lg:col-span-5">{t.common.errorTitle}</p>}
      </form>
      {series.length === 0 ? <p className="mt-4 text-[hsl(var(--muted-foreground))]">{t.dash.noSeries}</p> : <ul className="mt-4 space-y-3">{series.map((s) => <SeriesItem key={s.id} s={s} />)}</ul>}
    </section>
  );
}

function GuideAdmin({ guides }: { guides: FirstTimeGuide[] }) {
  const upd = useUpdateGuideStatus();
  const qc = useQueryClient();
  return (
    <section className="mt-14" aria-labelledby="gadmin">
      <Kicker>{t.dash.admin}</Kicker>
      <h2 id="gadmin" className="font-display text-3xl font-semibold mt-1">{t.dash.guidesAdmin}</h2>
      <p className="text-[hsl(var(--muted-foreground))]">{t.dash.guidesAdminBody}</p>
      <ul className="mt-4 divide-y divide-[hsl(var(--rule))] border-y border-[hsl(var(--rule))]">
        {guides.map((g) => {
          const on = g.status === "approved";
          return (
            <li key={g.slug} className="py-3 flex items-center justify-between gap-4" data-testid={`row-guide-${g.slug}`}>
              <div><p className="font-semibold">{g.title}</p><p className="text-xs text-[hsl(var(--muted-foreground))]">{on ? t.dash.published : t.guides.pending}</p></div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <span>{on ? t.dash.published : t.dash.approve}</span>
                <input type="checkbox" role="switch" aria-checked={on} className="h-5 w-5 accent-[hsl(var(--verdigris))]" checked={on} disabled={upd.isPending} data-testid={`switch-guide-${g.slug}`}
                  onChange={() => upd.mutate({ slug: g.slug, data: { status: on ? "editor_review_pending" : "approved" } }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListHostCardsQueryKey() }); qc.invalidateQueries({ queryKey: getListGuidesQueryKey() }); } })} />
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function IntakeAssist() {
  const [raw, setRaw] = useState("");
  const run = useRunIntakeAssist();
  const [, navigate] = useLocation();
  const use = () => {
    if (!run.data) return;
    const base = emptyForm() as unknown as Record<string, unknown>;
    const merged: Record<string, unknown> = { ...base };
    Object.entries(run.data.proposed).forEach(([k, v]) => {
      if (!(k in base) || v == null) return;
      merged[k] = Array.isArray(v) && k === "languages" ? v.join(", ") : v;
    });
    navigate(R("/create"), { state: { arPrefill: merged } });
  };
  return (
    <section className="mt-14" aria-labelledby="intake">
      <h2 id="intake" className="font-display text-3xl font-semibold">{t.dash.intake}</h2>
      <p className="text-[hsl(var(--muted-foreground))]">{t.dash.intakeBody}</p>
      <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); run.mutate({ data: { rawText: raw } }); }}>
        <label className="sr-only" htmlFor="intake-raw">{t.dash.intake}</label>
        <textarea id="intake-raw" className="field" rows={5} minLength={10} maxLength={6000} required value={raw} onChange={(e) => setRaw(e.target.value)} data-testid="input-intake" />
        <button className="btn btn-ink" disabled={run.isPending} data-testid="button-intake-run">{run.isPending ? t.common.loading : t.dash.intakeRun}</button>
      </form>
      {run.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))] mt-2">{t.common.errorTitle}</p>}
      {run.data && (
        <div className="paper-card p-5 mt-4 reveal">
          <dl className="grid sm:grid-cols-2 gap-x-6">
            {Object.entries(run.data.proposed).map(([k, v]) => (
              <div key={k} className="py-1.5 border-b border-dotted border-[hsl(var(--rule))]"><dt className="text-xs font-mono">{k}</dt><dd>{Array.isArray(v) ? v.join(", ") : String(v ?? "")}</dd></div>
            ))}
          </dl>
          {run.data.unknowns.length > 0 && <p className="text-sm mt-3"><span className="font-semibold">{t.dash.intakeUnknowns}:</span> {run.data.unknowns.join(", ")}</p>}
          <button className="btn btn-primary mt-4" onClick={use} data-testid="button-intake-use">{t.dash.intakeUse}</button>
        </div>
      )}
    </section>
  );
}

export function DashboardPage() {
  const me = useGetCurrentUser();
  const user = me.data?.user;
  const dash = useListHostCards({ query: { enabled: !!user, queryKey: getListHostCardsQueryKey() } });
  const logout = useLogoutHost();
  const qc = useQueryClient();
  const [, navigate] = useLocation();

  if (me.isLoading) return <Shell><Page><CardSkeleton /></Page></Shell>;
  if (!user) return <Shell><Page><EmptyState title={t.dash.signedOut}><Link href={R("/host")} className="btn btn-primary" data-testid="link-signin">{t.host.login}</Link></EmptyState></Page></Shell>;

  const d = dash.data;
  const embed = `<iframe src="${window.location.origin}${R(`/embed/host/${user.hostSlug}`)}" title="${t.dash.embedTitle(user.hostName)}" width="100%" height="520" style="border:0"></iframe>`;
  return (
    <Shell>
      <Page>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <PageHead kicker={t.dash.kicker} title={user.hostName} lede={`${t.host.welcome} ${user.email}`} />
          <div className="flex gap-2">
            <Link href={R("/create")} className="btn btn-primary" data-testid="link-new-card"><Plus size={16} aria-hidden />{t.dash.newCard}</Link>
            {me.data?.isAdmin === true && <Link href={R("/host/suggestions")} className="btn btn-ghost" data-testid="link-review-suggestions"><Inbox size={16} aria-hidden />{t.dash.reviewLink}</Link>}
            <button className="btn btn-ghost" disabled={logout.isPending} data-testid="button-logout"
              onClick={() => logout.mutate(undefined, { onSuccess: () => { qc.setQueryData(getGetCurrentUserQueryKey(), { user: null, isAdmin: false, intakeAssistEnabled: false }); qc.removeQueries({ queryKey: getListHostCardsQueryKey() }); navigate(R("/host")); } })}>
              <LogOut size={16} aria-hidden />{t.host.logout}
            </button>
          </div>
        </div>
        <section aria-labelledby="cards">
          <h2 id="cards" className="font-display text-3xl font-semibold">{t.dash.cards}</h2>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mb-4">{t.dash.counts}</p>
          {dash.isLoading ? <div className="space-y-3"><CardSkeleton /><CardSkeleton /></div> : dash.isError ? <ErrorState onRetry={() => dash.refetch()} /> : !d?.cards.length ? (
            <EmptyState title={t.dash.empty}><Link href={R("/create")} className="btn btn-primary">{t.home.ctaCreate}</Link></EmptyState>
          ) : <ul className="grid lg:grid-cols-2 gap-4">{d.cards.map((c) => <CardRow key={c.id} c={c} admin={user.role === "admin"} />)}</ul>}
        </section>
        {d && <SeriesSection series={d.series} />}
        {d && user.role === "admin" && <GuideAdmin guides={d.guides} />}
        {(d?.intakeAssistEnabled ?? me.data?.intakeAssistEnabled) === true && <IntakeAssist />}
        <section className="mt-14 max-w-3xl" aria-labelledby="embed">
          <h2 id="embed" className="font-display text-3xl font-semibold mb-3">{t.dash.embed}</h2>
          <CopyField label="iframe" value={embed} testId="embed-code" />
          <p className="text-sm mt-2"><a className="link-u" href={`/api/hosts/${user.hostSlug}/ics`} data-testid="link-host-ics">{t.card.addToCalendar} {t.dash.icsFeed}</a></p>
        </section>
      </Page>
    </Shell>
  );
}
