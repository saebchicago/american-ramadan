import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useListHostCards, useUpdateHostCard, getListHostCardsQueryKey, useGetCurrentUser } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R, apiErrorMessage } from "../lib";
import { Shell, Page, PageHead, WelcomeCardView, ErrorState, CardSkeleton, EmptyState } from "../components";
import { CardForm, fromCard, previewCard, toInput, type CardFormState } from "../card-form";
import { useToast } from "@/hooks/use-toast";

export default function EditPage() {
  const { id } = useParams<{ id: string }>();
  const me = useGetCurrentUser();
  const signedIn = !!me.data?.user;
  const list = useListHostCards({ query: { enabled: signedIn, queryKey: getListHostCardsQueryKey() } });
  const card = list.data?.cards.find((c) => c.id === id);
  const [form, setForm] = useState<CardFormState | null>(null);
  const initFor = useRef<string | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [startsTouched, setStartsTouched] = useState(false);
  const update = useUpdateHostCard();
  const qc = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    if (card && initFor.current !== card.id) { initFor.current = card.id; setForm(fromCard(card)); setAttempted(false); setStartsTouched(false); }
  }, [card]);

  let body;
  if (me.isLoading || list.isLoading) body = <CardSkeleton />;
  else if (!signedIn) body = <EmptyState title={t.dash.signedOut}><Link href={R("/host")} className="btn btn-primary">{t.host.login}</Link></EmptyState>;
  else if (list.isError) body = <ErrorState onRetry={() => list.refetch()} />;
  else if (!card || !form) body = <EmptyState title={t.common.notFoundTitle} body={t.common.notFoundBody}><Link href={R("/host/dashboard")} className="btn btn-outline">{t.dash.kicker}</Link></EmptyState>;
  else
    body = (
      <div className="grid lg:grid-cols-2 gap-8 items-start">
        <form onInvalidCapture={() => setAttempted(true)} onSubmit={(e) => { e.preventDefault(); setAttempted(true); update.mutate({ id: card.id, data: toInput(form) }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListHostCardsQueryKey() }); toast({ title: t.maker.saved }); } }); }}>
          <CardForm key={card.id} value={form} onChange={setForm} attempted={attempted} onTouch={(key) => { if (key === "startsAt") setStartsTouched(true); }} />
          {!form.startsAt && (attempted || startsTouched) && (
            <div role="alert" className="text-sm text-[hsl(var(--destructive))] mt-3" data-testid="form-error-summary">
              {t.maker.eventDateError}
            </div>
          )}
          {update.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))] mt-3">{apiErrorMessage(update.error, t.common.errorTitle)}</p>}
          <div className="flex gap-3 mt-6">
            <button className="btn btn-primary flex-1" disabled={update.isPending} data-testid="button-save-changes">{update.isPending ? t.common.loading : t.maker.saveChanges}</button>
            <Link href={R("/host/dashboard")} className="btn btn-outline">{t.common.back}</Link>
          </div>
        </form>
        <aside className="lg:sticky lg:top-24"><p className="kicker mb-3">{t.maker.preview}</p><WelcomeCardView card={{ ...previewCard(form), trustStatus: card.trustStatus, confirmedAt: card.confirmedAt, isDemo: card.isDemo }} /></aside>
      </div>
    );

  return <Shell><Page><PageHead kicker={t.dash.kicker} title={t.maker.editTitle} />{body}</Page></Shell>;
}
