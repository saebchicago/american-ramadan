import { useEffect, useRef, useState, type FormEvent, type ReactNode, type ReactEventHandler } from "react";
import { Link, useLocation, useParams } from "wouter";
import { CalendarPlus, ChevronDown, Copy, Download, ExternalLink, Flag, Printer, QrCode, Bookmark, BookmarkCheck, Send, UserPlus } from "lucide-react";
import {
  useGetCard, getGetCardQueryKey, useRecordCardEvent, useCreateInvite, useCreatePlaceRequest, useListGuides, getListGuidesQueryKey,
  useGetIftarTime, getGetIftarTimeQueryKey, useListNearbyCauses, getListNearbyCausesQueryKey, useListMapCauses, type WelcomeCard,
  useSubmitBelongingResponse,
} from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R, useJsonLd, usePlan, newIdempotencyKey, apiErrorMessage, cardLocalDate } from "../lib";
import { Shell, Page, WelcomeCardView, ErrorState, CardSkeleton, EmptyState, CopyField, cardStatusLabel } from "../components";
import { NearYouInHistory } from "./history";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { buildWhatsAppMessage } from "../share-message";
import { fromCard, type CardFormState } from "../card-form";

function RequestDialog({ card, open, onOpenChange }: { card: WelcomeCard; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [size, setSize] = useState("1");
  const [note, setNote] = useState("");
  const [ack, setAck] = useState(false);
  const key = useRef(newIdempotencyKey());
  const req = useCreatePlaceRequest();
  const plan = usePlan();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    req.mutate({ id: card.id, data: { idempotencyKey: key.current, guestName: name.trim(), contactValue: contact.trim(), partySize: Math.min(10, Math.max(1, Number(size) || 1)), note: note.trim() || null, purposeAcknowledged: ack } }, {
      onSuccess: (r) => plan.upsert(card, { request: { receiptToken: r.receiptToken, cardId: r.cardId, status: r.status, submittedAt: r.createdAt } }),
    });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[hsl(var(--ivory))] max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{t.card.requestPlace}</DialogTitle>
          <DialogDescription>{t.card.requestBody}</DialogDescription>
        </DialogHeader>
        {req.isSuccess ? (
          <div role="status" className="space-y-4">
            <p className="font-medium text-[hsl(var(--verdigris))]">{t.card.requestSent}</p>
            <Link href={R("/plan")} className="btn btn-ink w-full" data-testid="link-go-plan">{t.nav.plan}</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div><label className="field-label" htmlFor="rq-name">{t.card.guestName}</label><input id="rq-name" type="text" autoComplete="name" className="field" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} data-testid="input-guest-name" /></div>
            <div><label className="field-label" htmlFor="rq-contact">{t.card.contact}</label><input id="rq-contact" type="text" inputMode="text" autoComplete="off" className="field" required minLength={3} maxLength={120} value={contact} onChange={(e) => setContact(e.target.value)} data-testid="input-guest-contact" /></div>
            <div><label className="field-label" htmlFor="rq-size">{t.card.partySize}</label><input id="rq-size" type="number" inputMode="numeric" autoComplete="off" min={1} max={10} className="field" value={size} onChange={(e) => setSize(e.target.value)} data-testid="input-party-size" /></div>
            <div><label className="field-label" htmlFor="rq-note">{t.card.note} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label><textarea id="rq-note" className="field" maxLength={280} rows={2} value={note} onChange={(e) => setNote(e.target.value)} data-testid="input-request-note" /></div>
            <label className="flex gap-3 items-start text-sm"><input type="checkbox" className="h-5 w-5 mt-0.5 accent-[hsl(var(--madder))]" required checked={ack} onChange={(e) => setAck(e.target.checked)} data-testid="checkbox-purpose" />{t.card.purpose}</label>
            {req.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{apiErrorMessage(req.error, t.common.errorTitle)}</p>}
            <button className="btn btn-primary w-full" disabled={!ack || req.isPending} data-testid="button-submit-request">{req.isPending ? t.common.loading : t.card.submitRequest}</button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

type GuestActionFeedback = "" | "calendar" | "bring";

function BringSomeone({
  card,
  onCreated,
  feedback,
}: {
  card: WelcomeCard;
  onCreated: () => void;
  feedback: GuestActionFeedback;
}) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [guide, setGuide] = useState("");
  const guides = useListGuides({ query: { queryKey: getListGuidesQueryKey() } });
  const approved = (guides.data ?? []).filter((g) => g.status === "approved");
  const invite = useCreateInvite();
  return (
    <section className="paper-card p-5 sm:p-6" aria-labelledby="bring">
      <h2 id="bring" className="font-display text-2xl font-semibold flex items-center gap-2"><UserPlus size={20} className="text-[hsl(var(--madder))]" aria-hidden />{t.card.bringTitle}</h2>
      <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">{t.card.bringBody}</p>
      <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); invite.mutate({ id: card.id, data: { senderFirstName: name.trim(), note: note.trim() || null, guideSlug: guide || null } }, { onSuccess: onCreated }); }}>
        <div><label className="field-label" htmlFor="inv-name">{t.card.senderName}</label><input id="inv-name" type="text" autoComplete="given-name" className="field" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} data-testid="input-sender-name" /></div>
        <div><label className="field-label" htmlFor="inv-note">{t.card.inviteNote} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label><textarea id="inv-note" rows={2} maxLength={280} className="field" value={note} onChange={(e) => setNote(e.target.value)} data-testid="input-invite-note" /></div>
        <div><label className="field-label" htmlFor="inv-guide">{t.card.guide} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label>
          <select id="inv-guide" className="field" value={guide} onChange={(e) => setGuide(e.target.value)} data-testid="select-invite-guide">
            <option value="">{t.card.guideAuto}</option>
            {approved.map((g) => <option key={g.slug} value={g.slug}>{g.title}</option>)}
          </select></div>
        {invite.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{t.common.errorTitle}</p>}
        <button className="btn btn-ink w-full" disabled={invite.isPending} data-testid="button-make-invite"><Send size={16} aria-hidden />{invite.isPending ? t.common.loading : t.card.makeInvite}</button>
        <p role="status" aria-live="polite" className="text-sm" data-testid="status-bring-feedback">
          {feedback === "bring" ? t.card.inviteLinkReady : ""}
        </p>
      </form>
      {invite.data && <div className="mt-4 reveal"><CopyField label={t.card.inviteReady} value={`${window.location.origin}${invite.data.sharePath.startsWith("/") ? "" : "/"}${invite.data.sharePath}`} testId="invite-link" /></div>}
    </section>
  );
}

function Causes({ card, enabled }: { card: WelcomeCard; enabled: boolean }) {
  const params = { lat: card.lat ?? undefined, lon: card.lon ?? undefined, city: card.city ?? undefined };
  const { data, isError, isLoading, refetch } = useListNearbyCauses(params, { query: { enabled, queryKey: getListNearbyCausesQueryKey(params) } });
  if (!enabled) return null;
  if (isError) return <p role="alert" className="text-sm text-[hsl(var(--muted-foreground))]">{t.card.causesError} <button type="button" className="link-u !inline-flex !min-h-11 items-center" onClick={() => refetch()}>{t.common.retry}</button></p>;
  if (isLoading || !data) return <p role="status" className="text-sm text-[hsl(var(--muted-foreground))]">{t.common.loading}</p>;
  if (!data.configured) return null;
  if (data.causes.length === 0) return <p className="text-sm text-[hsl(var(--muted-foreground))]">{t.card.causesEmpty}</p>;
  return (
    <section aria-label={t.card.causesTitle}>
      <p className="text-sm text-[hsl(var(--muted-foreground))] mt-2">{t.card.causesBody}</p>
      <ul className="mt-4 grid sm:grid-cols-2 gap-3">
        {data.causes.filter((c) => /^https?:\/\//i.test(c.url)).map((c) => (
          <li key={c.id} className="paper-card p-4"><a href={c.url} target="_blank" rel="noopener" className="font-semibold link-u inline-flex gap-1 items-center" data-testid={`link-cause-${c.id}`}>{c.title}<ExternalLink size={13} aria-hidden /></a>
            {c.summary && <p className="text-sm mt-1 text-[hsl(var(--muted-foreground))]">{c.summary}</p>}{c.location && <p className="kicker mt-2">{c.location}</p>}</li>
        ))}
      </ul>
      <p className="text-xs mt-3 text-[hsl(var(--muted-foreground))]">{data.attribution}</p>
    </section>
  );
}

// Hidden entirely unless the LaunchGood integration is configured (same check the map uses; no upstream call without lat/lon).
function CausesSection({ card, open, onToggle }: { card: WelcomeCard; open: boolean; onToggle: ReactEventHandler<HTMLDetailsElement> }) {
  const cfg = useListMapCauses();
  if (cfg.data?.configured !== true) return null;
  return (
    <DetailSection title={t.card.causesNear} testId="section-card-causes" onToggle={onToggle}>
      <Causes card={card} enabled={open} />
    </DetailSection>
  );
}

function DetailSection({
  title,
  children,
  testId,
  note,
  onToggle,
}: {
  title: string;
  children: ReactNode;
  testId: string;
  note?: string;
  onToggle?: ReactEventHandler<HTMLDetailsElement>;
}) {
  return (
    <details className="paper-card group" data-testid={testId} onToggle={onToggle}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-3 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="font-semibold">{title}</span>
        {note && <span className="text-xs text-[hsl(var(--muted-foreground))]">{note}</span>}
        <ChevronDown size={17} className="ms-auto shrink-0 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="border-t border-[hsl(var(--rule))] px-4 py-4 sm:px-5">
        {children}
      </div>
    </details>
  );
}

function GettingThere({ card }: { card: WelcomeCard }) {
  return (
    <div className="space-y-3">
      {card.parkingTransitNote && <p className="text-sm">{card.parkingTransitNote}</p>}
      {!card.parkingTransitNote && card.venueType === "private_home" && <p className="text-sm">{t.card.askHostArrival}</p>}
      {!card.parkingTransitNote && card.venueType !== "private_home" && <p className="text-sm text-[hsl(var(--muted-foreground))]">{t.card.noParkingDetails}</p>}
      {!card.isDemo && card.venueType === "public_venue" && card.publicAddress?.trim() && (
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(card.publicAddress)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
            data-testid="link-directions"
          >
            {t.card.directionsGoogle}
          </a>
          <a
            href={`https://maps.apple.com/?daddr=${encodeURIComponent(card.publicAddress)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
            data-testid="link-apple-maps"
          >
            Apple Maps
          </a>
        </div>
      )}
    </div>
  );
}

function HalalSourcing({ card }: { card: WelcomeCard }) {
  return (
    <div className="space-y-1" data-testid="text-halal-sourcing">
      <p className="text-sm">{t.card.foodLine(card.foodSource && card.foodSource !== "not_stated" ? card.foodSource.replaceAll("_", " ") : t.card.notStated)}</p>
      {card.foodVendorName && <p className="text-sm">{t.card.vendorLine(card.foodVendorName)}</p>}
      <p className="text-sm">{t.card.halalLine(card.foodCertifier?.trim() || t.card.notStated)}</p>
      <p className="flex flex-wrap gap-x-3 text-xs pt-1">
        <span>{t.card.halalLookup}</span>
        <a className="link-u" href="https://zabihah.com" target="_blank" rel="noopener noreferrer">Zabihah.com</a>
        <a className="link-u" href="https://hmsusa.org" target="_blank" rel="noopener noreferrer">HMS directory (hmsusa.org)</a>
      </p>
    </div>
  );
}

function ReportDialog({ card, open, onOpenChange }: { card: WelcomeCard; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [reason, setReason] = useState("inaccurate");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg("");
    try {
      const res = await fetch(`/api/cards/${card.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, note: note.trim() || undefined }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || t.common.errorTitle);
      }
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : t.common.errorTitle);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[hsl(var(--ivory))] max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{t.card.reportTitle}</DialogTitle>
          <DialogDescription>{t.card.reportBody}</DialogDescription>
        </DialogHeader>
        {status === "done" ? (
          <div role="status" className="space-y-4">
            <p className="text-sm text-[hsl(var(--verdigris))] font-medium">{t.card.reportDone}</p>
            <button type="button" className="btn btn-outline w-full" onClick={() => onOpenChange(false)}>{t.common.close}</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="field-label" htmlFor="rp-reason">{t.card.reportReason}</label>
              <select id="rp-reason" className="field" value={reason} onChange={(e) => setReason(e.target.value)} data-testid="select-report-reason">
                {Object.entries(t.card.reportReasons).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="rp-note">{t.card.reportNote} <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">{t.common.optional}</span></label>
              <textarea id="rp-note" className="field" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} data-testid="input-report-note" />
            </div>
            {status === "error" && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{errorMsg}</p>}
            <button className="btn btn-ink w-full" disabled={status === "submitting"} data-testid="button-submit-report">
              {status === "submitting" ? t.common.loading : t.card.reportSubmit}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

const DEVICE_HASH_KEY = "american-ramadan.belonging-device-hash.v1";
const respondedKey = (cardId: string) => `american-ramadan.belonging-responded.${cardId}.v1`;

async function getDeviceTokenHash(): Promise<string> {
  const stored = localStorage.getItem(DEVICE_HASH_KEY);
  if (stored && /^[a-f0-9]{64}$/.test(stored)) return stored;
  const randomBytes = crypto.getRandomValues(new Uint8Array(32));
  const digest = await crypto.subtle.digest("SHA-256", randomBytes);
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  localStorage.setItem(DEVICE_HASH_KEY, hash);
  return hash;
}

function BelongingCheck({ card }: { card: WelcomeCard }) {
  const [now, setNow] = useState(Date.now());
  const [answers, setAnswers] = useState<[number | null, number | null]>([null, null]);
  const [responded, setResponded] = useState(() => localStorage.getItem(respondedKey(card.id)) === "yes");
  const [error, setError] = useState("");
  const submitResponse = useSubmitBelongingResponse();
  const endTime = card.endsAt ? new Date(card.endsAt).getTime() : new Date(card.startsAt).getTime() + 3 * 60 * 60 * 1000;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  if (card.isDemo || now < endTime) return null;
  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (answers.some((answer) => answer == null)) return;
    setError("");
    try {
      const deviceTokenHash = await getDeviceTokenHash();
      await submitResponse.mutateAsync({
        id: card.id,
        data: {
          deviceTokenHash,
          answerWelcome: answers[0]!,
          answerBelonging: answers[1]!,
        },
      });
      localStorage.setItem(respondedKey(card.id), "yes");
      setResponded(true);
    } catch (caught) {
      const status = (caught as { status?: number }).status;
      if (status === 409) {
        localStorage.setItem(respondedKey(card.id), "yes");
        setResponded(true);
      } else {
        setError(t.card.belongingError);
      }
    }
  };

  return (
    <section className="paper-card p-5 sm:p-6 mt-8" aria-labelledby="belonging-title" data-testid={`section-belonging-${card.id}`}>
      <h2 id="belonging-title" className="font-display text-2xl font-semibold">{t.card.belongingTitle}</h2>
      {responded ? <p className="text-sm mt-3" role="status">{t.card.belongingThanks}</p> : (
        <form className="mt-4 space-y-5" onSubmit={onSubmit}>
          {[
            t.card.belongingQ1,
            t.card.belongingQ2,
          ].map((question, questionIndex) => (
            <fieldset key={question} className="space-y-2">
              <legend className="font-medium">{question}</legend>
              <div className="flex flex-wrap gap-3">
                {[1, 2, 3, 4, 5].map((score) => (
                  <label key={score} className="inline-flex items-center gap-1.5 text-sm">
                    <input
                      type="radio"
                      name={`belonging-${card.id}-${questionIndex}`}
                      value={score}
                      checked={answers[questionIndex] === score}
                      onChange={() => setAnswers((previous) => {
                        const next: [number | null, number | null] = [...previous];
                        next[questionIndex] = score;
                        return next;
                      })}
                      data-testid={`input-belonging-${questionIndex + 1}-${score}`}
                    />
                    {score}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <button className="btn btn-primary" disabled={submitResponse.isPending || answers.some((answer) => answer == null)} data-testid="button-submit-belonging">
            {submitResponse.isPending ? t.common.loading : t.card.belongingSend}
          </button>
          {error && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{error}</p>}
          <p className="text-xs text-[hsl(var(--muted-foreground))]">{t.card.belongingSource}</p>
        </form>
      )}
    </section>
  );
}

export default function CardPage() {
  const { slug } = useParams<{ slug: string }>();
  const [justPublished] = useState(() => {
    const state = window.history.state as { arJustPublished?: boolean } | null;
    return !!state?.arJustPublished;
  });
  const q = useGetCard(slug, { query: { enabled: !!slug, queryKey: getGetCardQueryKey(slug) } });
  const card = q.data;
  useJsonLd(card);
  const ev = useRecordCardEvent();
  const evRef = useRef(ev.mutate);
  evRef.current = ev.mutate;
  const viewed = useRef<string | null>(null);
  useEffect(() => {
    if (card && viewed.current !== card.id) { viewed.current = card.id; evRef.current({ id: card.id, data: { eventType: "view" } }); }
  }, [card]);
  const plan = usePlan();
  const { toast } = useToast();
  const [reqOpen, setReqOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [bringOpen, setBringOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<GuestActionFeedback>("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [causesOpen, setCausesOpen] = useState(false);
  const needIftar = !!card && !card.iftarTime && card.lat != null && card.lon != null;
  const iftarParams = { lat: card?.lat ?? 0, lon: card?.lon ?? 0, date: cardLocalDate(card?.startsAt, card?.timezone), timezone: card?.timezone };
  const iftar = useGetIftarTime(iftarParams, { query: { enabled: needIftar, queryKey: getGetIftarTimeQueryKey(iftarParams) } });

  if (q.isLoading) return <Shell><Page><CardSkeleton /></Page></Shell>;
  if (q.isError && (q.error as { status?: number })?.status !== 404) return <Shell><Page><ErrorState asHeading onRetry={() => q.refetch()} /></Page></Shell>;
  if (!card) return <Shell><Page><EmptyState asHeading title={t.card.notFound} body={t.common.notFoundBody}><Link href={R("/find")} className="btn btn-primary">{t.nav.find}</Link></EmptyState></Page></Shell>;

  const full = { ...card, iftarTime: card.iftarTime ?? iftar.data ?? null };
  const saved = plan.get(card.slug)?.savedAt;
  const record = (eventType: "share" | "calendar_add" | "invite_created") => evRef.current({ id: card.id, data: { eventType } });
  const link = `${window.location.origin}${R(`/c/${card.slug}`)}`;
  // A past program is a record, not an invitation: no attendance actions, no feedback.
  const past = card.trustStatus === "previous_ramadan" || card.trustStatus === "cancelled_expired";
  const whatsappText = buildWhatsAppMessage(card, link, t.card.who, card.trustStatus === "host_confirmed" ? undefined : cardStatusLabel(card));
  const copyCardLink = async () => {
    setActionFeedback("");
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
      } else {
        throw new Error("Clipboard unavailable");
      }
    } catch {
      const input = document.createElement("textarea");
      input.value = link;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand("copy");
      input.remove();
      if (!copied) {
        toast({ title: t.common.errorTitle, variant: "destructive" });
        return;
      }
    }
    toast({ title: t.common.copied });
    record("share");
  };

  return (
    <Shell>
      <Page>
        <div className="max-w-4xl min-w-0 mx-auto">
          {justPublished && (
            <div className="mb-5">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold" data-testid="heading-card-ready">{t.card.readyTitle}</h1>
              {!card.isDemo && card.trustStatus !== "host_confirmed" && <p className="mt-2 text-sm" data-testid="text-ready-confirm">{t.card.readyConfirm}</p>}
            </div>
          )}
          <div className={justPublished ? "ready-card-in" : "reveal"}>
            <WelcomeCardView card={full} compact titleAs="h1" />
          </div>

          {(card.trustStatus === "public_source" || card.trustStatus === "previous_ramadan") && <ConfirmThisCard card={card} />}
          <section className="paper-card p-4 sm:p-5 mt-5 reveal reveal-1" aria-labelledby="share-actions">
            <h2 id="share-actions" className="font-display text-xl font-semibold">{past ? t.card.shareRecordTitle : t.card.shareTitle}</h2>
            {past ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline" onClick={copyCardLink} data-testid="button-copy-card-link">
                  <Copy size={16} aria-hidden />{t.card.copyLinkShort}
                </button>
                <button type="button" onClick={() => setReportOpen(true)} className="btn btn-ghost inline-flex items-center gap-1" data-testid="button-report-card">
                  <Flag size={13} aria-hidden />{t.card.reportCard}
                </button>
              </div>
            ) : (<>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <a className="btn btn-primary w-full" href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`} target="_blank" rel="noopener noreferrer" onClick={() => { setActionFeedback(""); record("share"); }} data-testid="link-open-whatsapp">
                <Send size={16} aria-hidden />{t.card.sendWhatsApp}
              </a>
              <button type="button" className="btn btn-outline w-full" onClick={copyCardLink} data-testid="button-copy-card-link">
                <Copy size={16} aria-hidden />{t.card.copyLinkShort}
              </button>
              <div>
                <a href={`/api/cards/${card.slug}/ics`} className="btn btn-outline w-full" onClick={() => { setActionFeedback("calendar"); record("calendar_add"); }} data-testid="link-ics">
                  <CalendarPlus size={17} aria-hidden />{t.card.addToCalendar}
                </a>
                <p role="status" aria-live="polite" className="text-sm mt-1" data-testid="status-calendar-add">
                  {actionFeedback === "calendar" ? t.card.calendarReady : ""}
                </p>
              </div>
            </div>
            <details className="mt-3 group" data-testid="details-more-ways-to-share">
              <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
                {t.card.moreWays}
                <ChevronDown size={17} className="ms-auto shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="mt-2 flex flex-wrap gap-2">
                {[{ f: "social", label: t.card.portraitImage }, { f: "og", label: t.card.landscapeImage }].map((image) => (
                  <a
                    key={image.f}
                    href={`/api/cards/${card.slug}/image?format=${image.f}`}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline min-h-11"
                    onClick={() => record("share")}
                    data-testid={`link-image-${image.f}`}
                  >
                    <Download size={16} aria-hidden />{image.label}
                  </a>
                ))}
                <Link href={R(`/c/${card.slug}/flyer`)} className="btn btn-outline min-h-11" data-testid="link-flyer">
                  <Printer size={16} aria-hidden />{t.card.flyer}
                </Link>
                <Link href={R(`/c/${card.slug}/door-sign`)} className="btn btn-outline min-h-11" data-testid="link-door-sign">
                  <QrCode size={16} aria-hidden />{t.card.doorSign}
                </Link>
              </div>
            </details>
            {justPublished && (
              <div className="mt-4 space-y-2 text-sm" data-testid="text-card-ready-next">
                <p>{t.card.nextHappens}</p>
                <p>{t.card.nextChange}</p>
                <p><Link href={R(`/host/cards/${card.id}/edit`)} className="link-u">{t.card.nextSave}</Link></p>
                <p className="text-[hsl(var(--muted-foreground))]">{t.card.nextThanks}</p>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[hsl(var(--rule))] pt-3 text-sm">
              <button className="inline-flex items-center gap-1.5 link-u" aria-pressed={!!saved} data-testid="button-save-plan"
                onClick={() => { setActionFeedback(""); saved ? plan.unsave(card.slug) : plan.upsert(card, { savedAt: new Date().toISOString() }); }}>
                {saved ? <BookmarkCheck size={15} aria-hidden /> : <Bookmark size={15} aria-hidden />}{saved ? t.card.savedToPlan : t.card.saveToPlan}
              </button>
              <button type="button" className="link-u" aria-expanded={bringOpen} onClick={() => { setActionFeedback(""); setBringOpen((open) => !open); }} data-testid="button-toggle-bring-someone">
                {t.card.bringTitle}
              </button>
              {card.requestsEnabled && <button className="link-u" onClick={() => { setActionFeedback(""); setReqOpen(true); }} data-testid="button-request-place">{t.card.requestPlace}</button>}
              <button type="button" onClick={() => { setActionFeedback(""); setReportOpen(true); }} className="inline-flex items-center gap-1 link-u" data-testid="button-report-card">
                <Flag size={13} aria-hidden />{t.card.reportCard}
              </button>
            </div>
            </>)}
          </section>

          {bringOpen && <div className="mt-3"><BringSomeone card={card} feedback={actionFeedback} onCreated={() => setActionFeedback("bring")} /></div>}

          <div className="mt-5 space-y-2">
            <DetailSection title={t.card.gettingThere} testId="section-card-getting-there">
              <GettingThere card={card} />
            </DetailSection>
            <DetailSection title={t.card.halalTitle} testId="section-card-halal">
              <HalalSourcing card={card} />
            </DetailSection>
            <DetailSection title={t.card.historyTitle} testId="section-card-history" onToggle={(event) => setHistoryOpen(event.currentTarget.open)}>
              <NearYouInHistory lat={card.lat} lon={card.lon} enabled={historyOpen} embedded />
            </DetailSection>
            <CausesSection card={card} open={causesOpen} onToggle={(event) => setCausesOpen(event.currentTarget.open)} />
          </div>
        </div>
        {!past && <BelongingCheck card={card} />}
      </Page>
      {card.requestsEnabled && <RequestDialog card={card} open={reqOpen} onOpenChange={setReqOpen} />}
      <ReportDialog card={card} open={reportOpen} onOpenChange={setReportOpen} />
    </Shell>
  );
}

// Organizers of a public-record card can turn it into their own Welcome Card in one step.
function ConfirmThisCard({ card }: { card: WelcomeCard }) {
  const [, navigate] = useLocation();
  const past = card.trustStatus === "previous_ramadan";
  const start = () => {
    const prefill: Partial<CardFormState> = {
      ...fromCard(card),
      // Reusing last Ramadan's program keeps who, what and where. Details that change each year start blank.
      ...(past
        ? {
            startsAt: "", endsAt: "",
            registrationType: "unknown", registrationUrl: "", costType: "unknown", costNote: "",
            capacityStatus: "", helpNeeded: "", childrenPolicy: "unknown",
            foodDietaryNote: "", foodSource: "", foodVendorName: "", foodCertifier: "",
            whoIsWelcome: [], requestsEnabled: false,
          }
        : {}),
    };
    navigate(R("/create"), { state: { arPrefill: prefill } });
  };
  return (
    <section className="mt-5 rounded border border-dashed border-[hsl(var(--rule))] p-4 sm:p-5" aria-labelledby="confirm-card" data-testid="section-confirm-card">
      <h2 id="confirm-card" className="font-display text-lg font-semibold">{t.card.confirmTitle}</h2>
      <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">{past ? t.card.confirmBodyPast : t.card.confirmBody}</p>
      <button type="button" className="btn btn-outline mt-3" onClick={start} data-testid="button-confirm-card">{t.card.confirmCta}</button>
    </section>
  );
}
