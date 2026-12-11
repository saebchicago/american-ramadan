import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCurrentUser, useListAdminPinSuggestions, getListAdminPinSuggestionsQueryKey, useUpdateAdminPinSuggestion,
  type AdminPinSuggestion, type AdminPinSuggestionStatus,
} from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R, fmtShortDate } from "../lib";
import { Shell, Page, PageHead, ErrorState, EmptyState, CardSkeleton } from "../components";

const STATUSES: AdminPinSuggestionStatus[] = ["pending", "kept", "dropped"];

function safeHref(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function Row({ s, onSet, busy }: { s: AdminPinSuggestion; onSet: (id: string, status: AdminPinSuggestionStatus) => void; busy: boolean }) {
  const where = [s.city, s.region, s.country].filter(Boolean).join(", ");
  const href = safeHref(s.sourceUrl);
  return (
    <li className="card-surface p-4 space-y-2" data-testid={`suggestion-${s.id}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">{s.place}</h2>
        <span className="text-sm text-[hsl(var(--muted-foreground))]">{fmtShortDate(s.createdAt)}</span>
      </div>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">{[where, s.year].filter(Boolean).join(" · ")}</p>
      <p>{s.summary}</p>
      <blockquote className="border-s-2 ps-3 italic">{s.quote}</blockquote>
      <p className="text-sm break-words">
        {href ? <a className="link-u" href={href} target="_blank" rel="noopener noreferrer">{t.review.source}: {s.sourceUrl}</a> : <span>{s.sourceUrl}</span>}
      </p>
      {s.contactEmail && <p className="text-sm break-words">{s.contactEmail}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        {s.status !== "kept" && <button className="btn btn-primary" disabled={busy} onClick={() => onSet(s.id, "kept")} data-testid="button-keep">{t.review.keep}</button>}
        {s.status !== "dropped" && <button className="btn btn-ghost" disabled={busy} onClick={() => onSet(s.id, "dropped")} data-testid="button-drop">{t.review.drop}</button>}
        {s.status !== "pending" && <button className="btn btn-ghost" disabled={busy} onClick={() => onSet(s.id, "pending")} data-testid="button-pending">{t.review.back}</button>}
      </div>
    </li>
  );
}

export default function SuggestionsPage() {
  const me = useGetCurrentUser();
  const isAdmin = me.data?.isAdmin === true;
  const [status, setStatus] = useState<AdminPinSuggestionStatus>("pending");
  const [failed, setFailed] = useState(false);
  const qc = useQueryClient();
  const params = { status };
  const list = useListAdminPinSuggestions(params, { query: { enabled: isAdmin, queryKey: getListAdminPinSuggestionsQueryKey(params) } });
  const update = useUpdateAdminPinSuggestion();

  if (me.isLoading) return <Shell><Page><CardSkeleton /></Page></Shell>;
  if (!isAdmin) {
    return (
      <Shell>
        <Page>
          <EmptyState title={t.review.notReviewer}>
            {!me.data?.user && <Link href={R("/host")} className="btn btn-primary">{t.review.signIn}</Link>}
          </EmptyState>
        </Page>
      </Shell>
    );
  }

  const set = (id: string, next: AdminPinSuggestionStatus) => {
    setFailed(false);
    update.mutate({ id, data: { status: next } }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/admin/pin-suggestions"] }),
      onError: () => setFailed(true),
    });
  };
  const items = list.data?.items ?? [];

  return (
    <Shell>
      <Page>
        <PageHead kicker={t.review.kicker} title={t.review.title} />
        <div role="tablist" className="flex gap-2 mb-6">
          {STATUSES.map((s) => (
            <button key={s} role="tab" aria-selected={status === s} className={`btn ${status === s ? "btn-primary" : "btn-ghost"}`} onClick={() => setStatus(s)} data-testid={`tab-${s}`}>
              {t.review.tabs[s]}
            </button>
          ))}
        </div>
        {failed && <p role="alert" className="text-sm mb-3">{t.review.failed}</p>}
        {list.isLoading ? <CardSkeleton /> : list.isError ? <ErrorState onRetry={() => list.refetch()} /> : !items.length ? (
          <EmptyState title={t.review.empty} />
        ) : (
          <ul className="space-y-4">{items.map((s) => <Row key={s.id} s={s} onSet={set} busy={update.isPending} />)}</ul>
        )}
      </Page>
    </Shell>
  );
}
