import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "wouter";
import { CalendarPlus, Download, ExternalLink, Flag, Printer, QrCode, Bookmark, BookmarkCheck, Send, UserPlus, MessageCircle } from "lucide-react";
import {
  useGetCard, getGetCardQueryKey, useRecordCardEvent, useCreateInvite, useCreatePlaceRequest, useListGuides, getListGuidesQueryKey,
  useGetIftarTime, getGetIftarTimeQueryKey, useListNearbyCauses, getListNearbyCausesQueryKey, type WelcomeCard,
  useSubmitBelongingResponse,
} from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R, useJsonLd, usePlan, newIdempotencyKey, apiErrorMessage, cardLocalDate } from "../lib";
import { Shell, Page, WelcomeCardView, ErrorState, CardSkeleton, EmptyState, CopyField, Kicker, HelpNow } from "../components";
import { NearYouInHistory } from "./history";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { buildWhatsAppMessage } from "../share-message";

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
            <div><label className="field-label" htmlFor="rq-name">{t.card.guestName}</label><input id="rq-name" className="field" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} data-testid="input-guest-name" /></div>
            <div><label className="field-label" htmlFor="rq-contact">{t.card.contact}</label><input id="rq-contact" className="field" required minLength={3} maxLength={120} value={contact} onChange={(e) => setContact(e.target.value)} data-testid="input-guest-contact" /></div>
            <div><label className="field-label" htmlFor="rq-size">{t.card.partySize}</label><input id="rq-size" type="number" min={1} max={10} className="field" value={size} onChange={(e) => setSize(e.target.value)} data-testid="input-party-size" /></div>
            <div><label className="field-label" htmlFor="rq-note">{t.card.note}</label><textarea id="rq-note" className="field" maxLength={280} rows={2} value={note} onChange={(e) => setNote(e.target.value)} data-testid="input-request-note" /></div>
            <label className="flex gap-3 items-start text-sm"><input type="checkbox" className="h-5 w-5 mt-0.5 accent-[hsl(var(--madder))]" required checked={ack} onChange={(e) => setAck(e.target.checked)} data-testid="checkbox-purpose" />{t.card.purpose}</label>
            {req.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{apiErrorMessage(req.error, t.common.errorTitle)}</p>}
            <button className="btn btn-primary w-full" disabled={!ack || req.isPending} data-testid="button-submit-request">{req.isPending ? t.common.loading : t.card.submitRequest}</button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function BringSomeone({ card, onCreated }: { card: WelcomeCard; onCreated: () => void }) {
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
        <div><label className="field-label" htmlFor="inv-name">{t.card.senderName}</label><input id="inv-name" className="field" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} data-testid="input-sender-name" /></div>
        <div><label className="field-label" htmlFor="inv-note">{t.card.inviteNote}</label><textarea id="inv-note" rows={2} maxLength={280} className="field" value={note} onChange={(e) => setNote(e.target.value)} data-testid="input-invite-note" /></div>
        <div><label className="field-label" htmlFor="inv-guide">{t.card.guide}</label>
          <select id="inv-guide" className="field" value={guide} onChange={(e) => setGuide(e.target.value)} data-testid="select-invite-guide">
            <option value="">{t.card.guideAuto}</option>
            {approved.map((g) => <option key={g.slug} value={g.slug}>{g.title}</option>)}
          </select></div>
        {invite.isError && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{t.common.errorTitle}</p>}
        <button className="btn btn-ink w-full" disabled={invite.isPending} data-testid="button-make-invite"><Send size={16} aria-hidden />{invite.isPending ? t.common.loading : t.card.makeInvite}</button>
      </form>
      {invite.data && <div className="mt-4 reveal"><CopyField label={t.card.inviteReady} value={`${window.location.origin}${invite.data.sharePath.startsWith("/") ? "" : "/"}${invite.data.sharePath}`} testId="invite-link" /></div>}
    </section>
  );
}

function Causes({ card }: { card: WelcomeCard }) {
  const params = { lat: card.lat ?? undefined, lon: card.lon ?? undefined, city: card.city ?? undefined };
  const { data } = useListNearbyCauses(params, { query: { queryKey: getListNearbyCausesQueryKey(params) } });
  if (!data?.configured || data.causes.length === 0) return null;
  return (
    <section className="mt-12" aria-labelledby="causes">
      <Kicker>{t.card.causesTitle}</Kicker>
      <p className="text-sm text-[hsl(var(--muted-foreground))] mt-2">{t.card.causesBody}</p>
      <ul className="mt-4 grid sm:grid-cols-2 gap-3">
        {data.causes.map((c) => (
          <li key={c.id} className="paper-card p-4"><a href={c.url} target="_blank" rel="noopener" className="font-semibold link-u inline-flex gap-1 items-center" data-testid={`link-cause-${c.id}`}>{c.title}<ExternalLink size={13} aria-hidden /></a>
            {c.summary && <p className="text-sm mt-1 text-[hsl(var(--muted-foreground))]">{c.summary}</p>}{c.location && <p className="kicker mt-2">{c.location}</p>}</li>
        ))}
      </ul>
      <p className="text-xs mt-3 text-[hsl(var(--muted-foreground))]">{data.attribution}</p>
    </section>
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
              <label className="field-label" htmlFor="rp-note">{t.card.reportNote}</label>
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
        setError("Your response could not be saved. Please try again.");
      }
    }
  };

  return (
    <section className="paper-card p-5 sm:p-6 mt-8" aria-labelledby="belonging-title" data-testid={`section-belonging-${card.id}`}>
      <h2 id="belonging-title" className="font-display text-2xl font-semibold">Belonging check</h2>
      {responded ? <p className="text-sm mt-3" role="status">Thank you for sharing your feedback.</p> : (
        <form className="mt-4 space-y-5" onSubmit={onSubmit}>
          {[
            "People at this gathering welcomed and included me.",
            "When I was with people at this gathering, I felt like I truly belonged.",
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
            {submitResponse.isPending ? t.common.loading : "Submit feedback"}
          </button>
          {error && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{error}</p>}
          <p className="text-xs text-[hsl(var(--muted-foreground))]">Adapted from the Belonging Barometer (American Immigration Council and Over Zero, 2024).</p>
        </form>
      )}
    </section>
  );
}

export default function CardPage() {
  const { slug } = useParams<{ slug: string }>();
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
  const needIftar = !!card && !card.iftarTime && card.lat != null && card.lon != null;
  const iftarParams = { lat: card?.lat ?? 0, lon: card?.lon ?? 0, date: cardLocalDate(card?.startsAt, card?.timezone), timezone: card?.timezone };
  const iftar = useGetIftarTime(iftarParams, { query: { enabled: needIftar, queryKey: getGetIftarTimeQueryKey(iftarParams) } });

  if (q.isLoading) return <Shell><Page><CardSkeleton /></Page></Shell>;
  if (q.isError && (q.error as { status?: number })?.status !== 404) return <Shell><Page><ErrorState onRetry={() => q.refetch()} /></Page></Shell>;
  if (!card) return <Shell><Page><EmptyState title={t.card.notFound} body={t.common.notFoundBody}><Link href={R("/find")} className="btn btn-primary">{t.nav.find}</Link></EmptyState></Page></Shell>;

  const full = { ...card, iftarTime: card.iftarTime ?? iftar.data ?? null };
  const saved = plan.get(card.slug)?.savedAt;
  const record = (eventType: "share" | "calendar_add" | "invite_created") => evRef.current({ id: card.id, data: { eventType } });
  const link = window.location.href;
  const whatsappText = buildWhatsAppMessage(card, link, t.card.who);
  const copyWhatsapp = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(whatsappText);
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      const input = document.createElement("textarea");
      input.value = whatsappText;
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
    toast({ title: "Copied" });
    record("share");
  };

  return (
    <Shell>
      <Page>
        <div className="grid lg:grid-cols-[1.55fr_1fr] gap-8 items-start">
          <div className="reveal"><WelcomeCardView card={full} /><NearYouInHistory lat={card.lat} lon={card.lon} /><Causes card={card} /></div>
          <div className="space-y-5 lg:sticky lg:top-24 reveal reveal-2">
            <section className="paper-card p-5 sm:p-6" aria-labelledby="next">
              <h2 id="next" className="font-display text-2xl font-semibold">{t.card.nextSteps}</h2>
              <div className="mt-4 grid gap-2.5">
                <button className={`btn ${saved ? "btn-outline" : "btn-primary"} w-full`} aria-pressed={!!saved} data-testid="button-save-plan"
                  onClick={() => (saved ? plan.unsave(card.slug) : plan.upsert(card, { savedAt: new Date().toISOString() }))}>
                  {saved ? <BookmarkCheck size={17} aria-hidden /> : <Bookmark size={17} aria-hidden />}{saved ? t.card.savedToPlan : t.card.saveToPlan}
                </button>
                {card.registrationUrl && (
                  <a href={card.registrationUrl} target="_blank" rel="noopener" className="btn btn-outline w-full" data-testid="link-registration"
                    onClick={() => plan.upsert(card, { linkOpenedAt: new Date().toISOString() })}>{t.card.openRegistration}<ExternalLink size={15} aria-hidden /></a>
                )}
                {card.requestsEnabled && <button className="btn btn-ink w-full" onClick={() => setReqOpen(true)} data-testid="button-request-place">{t.card.requestPlace}</button>}
                <a href={`/api/cards/${card.slug}/ics`} className="btn btn-outline w-full" onClick={() => record("calendar_add")} data-testid="link-ics"><CalendarPlus size={17} aria-hidden />{t.card.addToCalendar}</a>
              </div>
              <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                <Link href={R(`/c/${card.slug}/flyer`)} className="btn btn-ghost btn-sm border border-[hsl(var(--rule))]" data-testid="link-flyer"><Printer size={15} aria-hidden />{t.card.flyer}</Link>
                <Link href={R(`/c/${card.slug}/door-sign`)} className="btn btn-ghost btn-sm border border-[hsl(var(--rule))]" data-testid="link-door-sign"><QrCode size={15} aria-hidden />{t.card.doorSign}</Link>
              </div>
              <div className="mt-4" onCopy={() => record("share")}><CopyField label={t.card.copyLink} value={link} testId="card-link" /></div>
              <div className="grid sm:grid-cols-2 gap-2.5 mt-3">
                <button type="button" className="btn btn-outline w-full" onClick={copyWhatsapp} data-testid="button-copy-whatsapp">
                  <MessageCircle size={16} aria-hidden />Copy WhatsApp text
                </button>
                <a className="btn btn-outline w-full" href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`} target="_blank" rel="noopener noreferrer" onClick={() => record("share")} data-testid="link-open-whatsapp">
                  Open in WhatsApp
                </a>
              </div>
            </section>

            <section className="paper-card p-5 sm:p-6" aria-labelledby="share">
              <h2 id="share" className="font-display text-2xl font-semibold">{t.card.shareImage}</h2>
              <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">{t.card.shareImageBody}</p>
              <div className="mt-4 grid grid-cols-[0.8fr_1fr] gap-3 items-start">
                {[{ f: "social", l: t.card.portrait, a: "aspect-[4/5]" }, { f: "og", l: t.card.landscape, a: "aspect-[1200/630]" }].map((x) => (
                  <figure key={x.f}>
                    <a href={`/api/cards/${card.slug}/image?format=${x.f}`} download target="_blank" rel="noopener" onClick={() => record("share")} className={`block ${x.a} rounded overflow-hidden border border-[hsl(var(--rule))] bg-[hsl(var(--muted))] hover:opacity-90 transition-opacity`} data-testid={`link-image-${x.f}`}>
                      <img src={`/api/cards/${card.slug}/image?format=${x.f}`} alt={`${t.card.shareImage}: ${x.l}`} loading="lazy" className="w-full h-full object-cover" />
                    </a>
                    <figcaption className="text-xs mt-1.5 flex items-center gap-1"><Download size={12} aria-hidden />{x.l}</figcaption>
                  </figure>
                ))}
              </div>
            </section>

            <BringSomeone card={card} onCreated={() => record("invite_created")} />

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] underline underline-offset-4"
                data-testid="button-report-card"
              >
                <Flag size={13} aria-hidden />
                {t.card.reportCard}
              </button>
            </div>
          </div>
        </div>
        <BelongingCheck card={card} />
        {card.country === "US" && <div className="mt-10"><HelpNow /></div>}
        <footer className="mt-10 border-t border-[hsl(var(--rule))] pt-5 text-sm text-center text-[hsl(var(--muted-foreground))]">
          Want a conversation after iftar?{" "}
          <a className="link-u" href="https://livingroomconversations.org" target="_blank" rel="noopener noreferrer">Free guides from Living Room Conversations</a>.
        </footer>
      </Page>
      {card.requestsEnabled && <RequestDialog card={card} open={reqOpen} onOpenChange={setReqOpen} />}
      <ReportDialog card={card} open={reportOpen} onOpenChange={setReportOpen} />
    </Shell>
  );
}
