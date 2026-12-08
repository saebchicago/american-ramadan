import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Trash2 } from "lucide-react";
import { useCreateCard, useGetCurrentUser, getListHostCardsQueryKey } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R, DRAFT_KEY, apiErrorMessage } from "../lib";
import { Shell, Page, PageHead, WelcomeCardView, AuthPanel, LargerTextToggle } from "../components";
import { CardForm, emptyForm, previewCard, toInput, isPublishable, type CardFormState } from "../card-form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

function loadDraft(): CardFormState {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return { ...emptyForm(), ...(JSON.parse(raw) as Partial<CardFormState>) };
  } catch { /* ignore */ }
  return emptyForm();
}

const NEUTRAL_TEMPLATES: { id: string; label: string; patch: Partial<CardFormState> }[] = [
  {
    id: "workplace_open_iftar",
    label: "Open iftar at work",
    patch: {
      gatheringType: "workplace_open_iftar",
      whoIsWelcome: ["everyone", "all_faiths", "newcomers"],
      costType: "free",
      registrationType: "none",
      languages: "English",
    },
  },
  {
    id: "school_campus_open_iftar",
    label: "Open iftar at school or campus",
    patch: {
      gatheringType: "school_campus_open_iftar",
      whoIsWelcome: ["everyone", "students", "all_faiths", "newcomers"],
      costType: "free",
      registrationType: "none",
      languages: "English",
    },
  },
  {
    id: "civic_interfaith_open_iftar",
    label: "Civic or interfaith open iftar",
    patch: {
      gatheringType: "civic_interfaith_open_iftar",
      whoIsWelcome: ["everyone", "all_faiths", "families", "newcomers"],
      costType: "free",
      registrationType: "none",
      languages: "English",
    },
  },
];

export default function CreatePage() {
  const [form, setForm] = useState<CardFormState>(loadDraft);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingPublish, setPendingPublish] = useState<boolean | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const me = useGetCurrentUser();
  const create = useCreateCard();
  const signedIn = !!me.data?.user;

  useEffect(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      setSavedAt(new Date());
    }, 400);
    return () => window.clearTimeout(timer.current);
  }, [form]);

  const submit = (publish: boolean) => {
    if (!signedIn) { setPendingPublish(publish); setAuthOpen(true); return; }
    create.mutate({ data: { ...toInput(form), publish } }, {
      onSuccess: (card) => {
        localStorage.removeItem(DRAFT_KEY);
        qc.invalidateQueries({ queryKey: getListHostCardsQueryKey() });
        navigate(
          publish ? R(`/c/${card.slug}`) : R("/host/dashboard"),
          publish ? { state: { arJustPublished: true } } : undefined,
        );
      },
    });
  };
  const canPublish = !!isPublishable(form);

  return (
    <Shell>
      <Page>
        <div className="flex justify-end mb-3">
          <LargerTextToggle />
        </div>
        <PageHead kicker={t.maker.kicker} title={t.maker.title} lede={t.maker.lede} />
        <div className="grid min-w-0 lg:grid-cols-[1fr_1fr] gap-8 items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between mb-4 text-sm">
              <p role="status" className="flex items-center gap-1.5 text-[hsl(var(--verdigris))]" data-testid="status-draft">
                {savedAt && <><Check size={15} aria-hidden />{t.maker.draftSaved}</>}
              </p>
              <button className="btn btn-ghost btn-sm" onClick={() => { localStorage.removeItem(DRAFT_KEY); setForm(emptyForm()); }} data-testid="button-clear-draft"><Trash2 size={14} aria-hidden />{t.maker.clearDraft}</button>
            </div>
            <div className="paper-card p-4 mb-5" data-testid="section-templates">
              <p className="kicker">Optional neutral templates</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Pre-fills gathering type and welcome structure only. Never fills in dates, venues, or facts.</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {NEUTRAL_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`btn btn-sm ${form.gatheringType === tpl.id ? "btn-primary" : "btn-outline"}`}
                    onClick={() => setForm((prev) => ({ ...prev, ...tpl.patch }))}
                    data-testid={`button-template-${tpl.id}`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
            <CardForm value={form} onChange={setForm} />
            {form.whoIsWelcome.some((value) => value === "everyone" || value === "all_faiths") && (
              <p className="text-sm mt-4 text-[hsl(var(--muted-foreground))]">
                Hosting an interfaith iftar? Also register it with{" "}
                <a className="link-u" href="https://uscmo.org/national-interfaith-ramadan-iftar/" target="_blank" rel="noopener noreferrer">USCMO&apos;s national listing</a>.
              </p>
            )}
            <div className="sticky bottom-0 mt-6 -mx-4 px-4 py-4 bg-[hsl(var(--paper))]/95 backdrop-blur border-t border-[hsl(var(--rule))] sm:static sm:mx-0 sm:px-0 sm:bg-transparent sm:border-0">
              {!canPublish && (
                <div role="alert" className="text-sm text-[hsl(var(--destructive))] mb-3" data-testid="form-error-summary">
                  <p>{t.maker.required}</p>
                  {!form.startsAt && <p>{t.maker.eventDateError}</p>}
                </div>
              )}
              {create.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))] mb-3">{apiErrorMessage(create.error, t.maker.errorPublish)}</p>}
              <div className="flex flex-col sm:flex-row gap-3">
                <button className="btn btn-primary flex-1" disabled={!canPublish || create.isPending} onClick={() => submit(true)} data-testid="button-publish">
                  {create.isPending ? t.common.loading : signedIn ? t.maker.publish : t.maker.signInToPublish}
                </button>
                {signedIn && <button className="btn btn-outline" disabled={!canPublish || create.isPending} onClick={() => submit(false)} data-testid="button-save-draft">{t.maker.saveDraftServer}</button>}
              </div>
            </div>
          </div>
          <aside className="min-w-0 lg:sticky lg:top-24" aria-label={t.maker.preview}>
            <p className="kicker mb-3">{t.maker.preview}</p>
            <div
              className="lg:max-h-[calc(100dvh-8rem)] lg:overflow-auto rounded"
              role="region"
              aria-label={t.maker.preview}
              tabIndex={0}
            >
              <WelcomeCardView card={previewCard(form)} />
            </div>
          </aside>
        </div>
      </Page>
      <Dialog open={authOpen} onOpenChange={setAuthOpen}>
        <DialogContent className="bg-[hsl(var(--ivory))] max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{t.maker.signInToPublish}</DialogTitle>
            <DialogDescription>{t.maker.signInBody}</DialogDescription>
          </DialogHeader>
          <AuthPanel onDone={() => {
            setAuthOpen(false);
            const p = pendingPublish;
            setTimeout(() => {
              if (p !== null) create.mutate({ data: { ...toInput(form), publish: p } }, {
                onSuccess: (card) => {
                  localStorage.removeItem(DRAFT_KEY);
                  navigate(
                    p ? R(`/c/${card.slug}`) : R("/host/dashboard"),
                    p ? { state: { arJustPublished: true } } : undefined,
                  );
                },
              });
            }, 50);
          }} />
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
