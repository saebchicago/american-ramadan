import type { ReactNode } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useCreateCard, useGetCurrentUser, getListHostCardsQueryKey } from "@workspace/api-client-react";
import { t, intlLocale } from "@/i18n";
import { R, AR_CARD_DRAFT_KEY, apiErrorMessage } from "../lib";
import { Shell, Page, PageHead, WelcomeCardView, AuthPanel } from "../components";
import { CardForm, emptyForm, previewCard, toInput, isPublishable, requiredStatus, registrationOk, endOk, type CardFormState } from "../card-form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const LEGACY_DRAFT_KEY = "american-ramadan.card-draft.v1";
const DRAFT_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;
type LocalCardDraft = { saved_at: string; fields: Partial<CardFormState> };

function removeLocalDraft(key = AR_CARD_DRAFT_KEY) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* Continue if browser storage is unavailable. */
  }
}

function containsPrivateText(value: string) {
  const emailOrPhone = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}\b|\b\d{10}\b/i;
  const streetAddress = /\b\d{1,6}\s+[\p{L}\d.'-]+(?:\s+[\p{L}\d.'-]+){0,5}\s+(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|court|ct|place|pl|way)\b/iu;
  return emailOrPhone.test(value) || streetAddress.test(value);
}

function safeDraftFields(input: Partial<CardFormState>): Partial<CardFormState> {
  const allowed = new Set(Object.keys(emptyForm()));
  const fields = Object.fromEntries(Object.entries(input).filter(([key]) => allowed.has(key))) as Partial<CardFormState>;
  delete fields.publicAddress;
  delete fields.publicContactChannel;
  delete fields.postalCode;
  delete fields.registrationUrl;
  if (fields.venueType === "private_home") delete fields.venueName;
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === "string" && containsPrivateText(value)) {
      delete (fields as Record<string, unknown>)[key];
    }
  }
  return fields;
}

function loadLocalDraft(): LocalCardDraft | null {
  removeLocalDraft(LEGACY_DRAFT_KEY);
  try {
    const raw = localStorage.getItem(AR_CARD_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalCardDraft>;
    const savedAt = parsed.saved_at ? Date.parse(parsed.saved_at) : Number.NaN;
    if (!Number.isFinite(savedAt) || Date.now() - savedAt > DRAFT_MAX_AGE_MS || savedAt > Date.now() + 60_000) {
      removeLocalDraft();
      return null;
    }
    const sourceFields = parsed.fields && typeof parsed.fields === "object" && !Array.isArray(parsed.fields)
      ? parsed.fields
      : {};
    const draft = { saved_at: parsed.saved_at!, fields: safeDraftFields(sourceFields) };
    const cleaned = JSON.stringify(draft);
    if (cleaned !== raw) {
      try { localStorage.setItem(AR_CARD_DRAFT_KEY, cleaned); } catch { /* Keep the safe values in memory. */ }
    }
    return draft;
  } catch {
    removeLocalDraft();
    return null;
  }
}

function loadIntakePrefill(): Partial<CardFormState> | null {
  const state = window.history.state as { arPrefill?: Partial<CardFormState> } | null;
  return state?.arPrefill ?? null;
}

const NEUTRAL_TEMPLATES: { id: string; patch: Partial<CardFormState> }[] = [
  {
    id: "workplace_open_iftar",
    patch: {
      gatheringType: "workplace_open_iftar",
    },
  },
  {
    id: "school_campus_open_iftar",
    patch: {
      gatheringType: "school_campus_open_iftar",
    },
  },
  {
    id: "civic_interfaith_open_iftar",
    patch: {
      gatheringType: "civic_interfaith_open_iftar",
    },
  },
];

/** Asks before a draft is removed from this device. */
function DiscardDraft({ onConfirm, children }: { onConfirm: () => void; children: ReactNode }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent className="bg-[hsl(var(--ivory))]">
        <AlertDialogHeader>
          <AlertDialogTitle>{t.maker.discardTitle}</AlertDialogTitle>
          <AlertDialogDescription>{t.maker.discardBody}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t.maker.discardKeep}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} data-testid="button-confirm-discard">{t.maker.discardConfirm}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function CreatePage() {
  const previewTrigger = useRef<HTMLButtonElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const editPosition = useRef(0);
  function showPreview() {
    editPosition.current = window.scrollY;
    previewHeading.current?.focus({ preventScroll: true });
    previewHeading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }
  function resumeEditing() {
    previewTrigger.current?.focus({ preventScroll: true });
    window.scrollTo({ top: editPosition.current, behavior: "instant" });
  }
  // A prefill (from flyer intake or "Confirm this card") wins over an older local draft.
  const [prefill] = useState<Partial<CardFormState> | null>(loadIntakePrefill);
  // A prefill never silently replaces a saved draft: ask first.
  const [draftConflict, setDraftConflict] = useState<LocalCardDraft | null>(() => (prefill ? loadLocalDraft() : null));
  const [resumeDraft, setResumeDraft] = useState<LocalCardDraft | null>(() => (prefill ? null : loadLocalDraft()));
  const [form, setForm] = useState<CardFormState>(() => ({
    ...emptyForm(),
    ...(prefill ?? {}),
  }));
  const [savedAt, setSavedAt] = useState<Date | null>(() => resumeDraft ? new Date(resumeDraft.saved_at) : null);
  const [draftReady, setDraftReady] = useState(() => !resumeDraft);
  const [hasEdited, setHasEdited] = useState(false);
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set());
  const [formKey, setFormKey] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingPublish, setPendingPublish] = useState<boolean | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const me = useGetCurrentUser();
  const create = useCreateCard();
  const signedIn = !!me.data?.user;

  useEffect(() => {
    const state = window.history.state as Record<string, unknown> | null;
    if (!state || !("arPrefill" in state)) return;
    const { arPrefill: _prefill, ...rest } = state;
    window.history.replaceState(Object.keys(rest).length ? rest : null, "", window.location.href);
  }, []);

  useEffect(() => {
    if (!draftReady || !hasEdited) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const saved_at = new Date().toISOString();
      const draft = { saved_at, fields: safeDraftFields(form) };
      try {
        localStorage.setItem(AR_CARD_DRAFT_KEY, JSON.stringify(draft));
        setSavedAt(new Date(saved_at));
      } catch {
        /* Keep editing available when browser storage is unavailable. */
      }
    }, 500);
    return () => window.clearTimeout(timer.current);
  }, [form, draftReady, hasEdited]);

  const updateForm = (next: CardFormState) => {
    setForm(next);
    setHasEdited(true);
  };

  const keepExistingDraft = () => {
    if (!draftConflict) return;
    setForm({ ...emptyForm(), ...safeDraftFields(draftConflict.fields) });
    setSavedAt(new Date(draftConflict.saved_at));
    setFormKey((k) => k + 1);
    setDraftConflict(null);
  };

  const startFresh = () => {
    window.clearTimeout(timer.current);
    removeLocalDraft();
    setResumeDraft(null);
    setSavedAt(null);
    setDraftReady(true);
    setHasEdited(false);
    setTouched(new Set());
    setAttempted(false);
    setFormKey((k) => k + 1);
    setForm(emptyForm());
  };

  // Publish stays enabled. With fields missing, it shows each error and moves to the first one.
  const [attempted, setAttempted] = useState(false);
  const showMissing = () => {
    setAttempted(true);
    const missing = [
      ["title", form.title.trim().length >= 2],
      ["hostOrganization", form.hostOrganization.trim().length >= 2],
      ["startsAt", !!form.startsAt],
      ["endsAt", endOk(form)],
      ["venueName", form.venueName.trim().length >= 2],
      ["publicAddress", form.venueType !== "public_venue" || form.publicAddress.trim().length >= 4],
      ["registrationUrl", registrationOk(form)],
    ].find(([, ok]) => !ok)?.[0] as string | undefined;
    const el = document.getElementById(`f-${missing ?? "startsAt"}`);
    el?.scrollIntoView({ block: "center" });
    el?.focus({ preventScroll: true });
  };

  const continueDraft = () => {
    if (!resumeDraft) return;
    setForm({ ...emptyForm(), ...safeDraftFields(resumeDraft.fields) });
    setResumeDraft(null);
    setDraftReady(true);
    setHasEdited(false);
  };

  const clearDraftAfterPublish = () => {
    window.clearTimeout(timer.current);
    removeLocalDraft();
    setResumeDraft(null);
    setSavedAt(null);
    setHasEdited(false);
  };

  const submit = (publish: boolean) => {
    if (!signedIn) { setPendingPublish(publish); setAuthOpen(true); return; }
    create.mutate({ data: { ...toInput(form), publish } }, {
      onSuccess: (card) => {
        if (publish) clearDraftAfterPublish();
        qc.invalidateQueries({ queryKey: getListHostCardsQueryKey() });
        navigate(
          publish ? R(`/c/${card.slug}`) : R("/host/dashboard"),
          publish ? { state: { arJustPublished: true } } : undefined,
        );
      },
    });
  };
  const canPublish = !!isPublishable(form);
  const req = requiredStatus(form);
  const resumeDate = resumeDraft
    ? new Intl.DateTimeFormat(intlLocale, { month: "short", day: "numeric" }).format(new Date(resumeDraft.saved_at))
    : "";

  return (
    <Shell>
      <Page>
        <PageHead kicker={t.maker.kicker} title={t.maker.title} lede={t.maker.lede} compact />
        <AlertDialog open={!!draftConflict}>
          <AlertDialogContent className="bg-[hsl(var(--ivory))]" data-testid="dialog-draft-conflict">
            <AlertDialogHeader>
              <AlertDialogTitle>{t.maker.replaceDraftTitle}</AlertDialogTitle>
              <AlertDialogDescription>{t.maker.replaceDraftBody}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={keepExistingDraft} data-testid="button-keep-existing-draft">{t.maker.replaceDraftKeep}</AlertDialogCancel>
              <AlertDialogAction onClick={() => setDraftConflict(null)} data-testid="button-replace-draft">{t.maker.replaceDraftConfirm}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <div className="grid min-w-0 lg:grid-cols-[1fr_1fr] gap-8 items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between mb-2 text-sm empty:hidden">
              <p role="status" className="flex items-center gap-1.5 text-[hsl(var(--verdigris))]" data-testid="status-draft">
                {(savedAt || resumeDraft) && t.maker.draftSaved}
              </p>
              {(savedAt || resumeDraft || hasEdited) && <DiscardDraft onConfirm={startFresh}><button className="btn btn-ghost btn-sm ms-auto min-h-11" data-testid="button-clear-draft"><Trash2 size={14} aria-hidden />{t.maker.clearDraft}</button></DiscardDraft>}
            </div>
            {resumeDraft && (
              <section className="paper-card p-4 mb-5" aria-label={t.maker.draftLabel} data-testid="banner-resume-draft">
                <p className="font-medium">{t.maker.continueFrom(resumeDate)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary" onClick={continueDraft} data-testid="button-continue-draft">{t.maker.continueDraft}</button>
                  <DiscardDraft onConfirm={startFresh}><button type="button" className="btn btn-outline" data-testid="button-start-fresh">{t.maker.startOver}</button></DiscardDraft>
                </div>
              </section>
            )}
            <div className="paper-card p-4 mb-5" data-testid="section-templates">
              <p className="kicker">{t.maker.templateTitle}</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">{t.maker.templateHint}</p>
              <div className="-mx-4 mt-3 flex flex-wrap gap-2 px-4 sm:mx-0 sm:px-0">
                {NEUTRAL_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`btn btn-sm !min-h-11 !whitespace-normal ${form.gatheringType === tpl.id ? "btn-primary" : "btn-outline"}`}
                    onClick={() => updateForm({ ...form, ...tpl.patch })}
                    data-testid={`button-template-${tpl.id}`}
                  >
                    {t.maker.templates[tpl.id]}
                  </button>
                ))}
              </div>
            </div>
            <CardForm key={formKey} value={form} onChange={updateForm} attempted={attempted} onTouch={(k) => setTouched((prev) => (prev.has(k) ? prev : new Set(prev).add(k)))} />
            {form.whoIsWelcome.some((value) => value === "everyone" || value === "all_faiths") && (
              <p className="text-sm mt-4 text-[hsl(var(--muted-foreground))]">
                {t.maker.interfaithRegister}{" "}
                <a className="link-u" href="https://uscmo.org/national-interfaith-ramadan-iftar/" target="_blank" rel="noopener noreferrer">{t.maker.interfaithLink}</a>.
              </p>
            )}
            <div className="sticky bottom-0 mt-6 -mx-4 px-4 py-1.5 bg-[hsl(var(--paper))]/95 backdrop-blur border-t border-[hsl(var(--rule))] sm:static sm:mx-0 sm:px-0 sm:bg-transparent sm:border-0">
              {!canPublish && (
                hasEdited || attempted ? (
                  <div role="alert" className="text-sm text-[hsl(var(--destructive))] mb-2" data-testid="form-error-summary">
                    {attempted && <p>{t.maker.required}</p>}
                    {!form.startsAt && touched.has("startsAt") && <p>{t.maker.eventDateError}</p>}
                  </div>
                ) : (
                  <p className="text-sm text-[hsl(var(--muted-foreground))] mb-2" data-testid="form-error-summary">{t.maker.requiredHint}</p>
                )
              )}
              <div className="flex items-center justify-between gap-2 mb-2">
                <p role="status" className="text-sm font-medium" data-testid="status-required-count">{t.maker.requiredCount(req.done, req.total)}</p>
                <button type="button" ref={previewTrigger} onClick={showPreview} className="link-u text-sm min-h-11 shrink-0 lg:hidden" data-testid="jump-preview">{t.maker.preview}</button>
              </div>
              {create.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))] mb-3">{apiErrorMessage(create.error, t.maker.errorPublish)}</p>}
              <div className="flex flex-col sm:flex-row gap-3">
                <button className="btn btn-primary flex-1" disabled={create.isPending} onClick={() => (canPublish ? submit(true) : showMissing())} data-testid="button-publish">
                  {create.isPending ? t.common.loading : signedIn ? t.maker.publish : t.maker.signInToPublish}
                </button>
                {signedIn && <button className="btn btn-outline min-h-11" disabled={!canPublish || create.isPending} onClick={() => submit(false)} data-testid="button-save-draft">{t.maker.saveDraftServer}</button>}
              </div>
            </div>
          </div>
          <aside className="min-w-0 lg:sticky lg:top-24" aria-label={t.maker.preview}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="kicker scroll-mt-28" ref={previewHeading} tabIndex={-1}>{t.maker.preview}</h2>
              <button type="button" className="link-u min-h-11 text-sm lg:hidden" onClick={resumeEditing} data-testid="return-edit">{t.maker.backToForm}</button>
            </div>
            <div
              className="lg:max-h-[calc(100dvh-8rem)] lg:overflow-auto rounded"
              role="region"
              aria-label={t.maker.preview}
              tabIndex={0}
            >
              <WelcomeCardView card={previewCard(form)} preview />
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
                  if (p) clearDraftAfterPublish();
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
