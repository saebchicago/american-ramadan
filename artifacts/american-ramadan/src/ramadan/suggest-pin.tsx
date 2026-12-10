import { useState, type FormEvent } from "react";
import { t } from "@/i18n";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const EMPTY = { place: "", city: "", region: "", country: "", year: "", summary: "", sourceUrl: "", quote: "", contactEmail: "" };

export function SuggestPinDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const s = t.map.suggest;
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleOpenChange = (o: boolean) => {
    onOpenChange(o);
    if (!o && status === "done") {
      setForm(EMPTY);
      setStatus("idle");
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg("");
    try {
      const year = form.year.trim();
      const res = await fetch("/api/pin-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, year: year ? Number(year) : undefined }),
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

  const opt = <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">({s.optional})</span>;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="bg-[hsl(var(--ivory))] max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{s.title}</DialogTitle>
          <DialogDescription>{s.body}</DialogDescription>
        </DialogHeader>
        {status === "done" ? (
          <div className="space-y-4">
            <p className="text-sm text-[hsl(var(--verdigris))] font-medium" role="status" data-testid="text-suggest-done">{s.done}</p>
            <button type="button" className="btn btn-outline w-full" onClick={() => handleOpenChange(false)}>{t.common.close}</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="field-label" htmlFor="sp-place">{s.place}</label>
              <input id="sp-place" className="field" required maxLength={200} value={form.place} onChange={set("place")} data-testid="input-suggest-place" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label" htmlFor="sp-city">{s.city} {opt}</label>
                <input id="sp-city" className="field" maxLength={120} value={form.city} onChange={set("city")} />
              </div>
              <div>
                <label className="field-label" htmlFor="sp-region">{s.region} {opt}</label>
                <input id="sp-region" className="field" maxLength={120} value={form.region} onChange={set("region")} />
              </div>
              <div>
                <label className="field-label" htmlFor="sp-country">{s.country} {opt}</label>
                <input id="sp-country" className="field" maxLength={120} value={form.country} onChange={set("country")} />
              </div>
              <div>
                <label className="field-label" htmlFor="sp-year">{s.year} {opt}</label>
                <input id="sp-year" className="field" type="number" inputMode="numeric" min={1} max={2100} value={form.year} onChange={set("year")} />
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="sp-summary">{s.summary}</label>
              <textarea id="sp-summary" className="field" rows={3} required maxLength={500} value={form.summary} onChange={set("summary")} data-testid="input-suggest-summary" />
            </div>
            <div>
              <label className="field-label" htmlFor="sp-url">{s.sourceUrl}</label>
              <input id="sp-url" className="field" type="url" required maxLength={2000} placeholder="https://" value={form.sourceUrl} onChange={set("sourceUrl")} data-testid="input-suggest-url" />
            </div>
            <div>
              <label className="field-label" htmlFor="sp-quote">{s.quote}</label>
              <textarea id="sp-quote" className="field" rows={3} required maxLength={400} value={form.quote} onChange={set("quote")} data-testid="input-suggest-quote" />
            </div>
            <div>
              <label className="field-label" htmlFor="sp-email">{s.contactEmail} {opt}</label>
              <input id="sp-email" className="field" type="email" maxLength={200} autoComplete="email" value={form.contactEmail} onChange={set("contactEmail")} />
            </div>
            {status === "error" && <p className="text-sm text-[hsl(var(--destructive))]" role="alert">{errorMsg}</p>}
            <button className="btn btn-ink w-full" disabled={status === "submitting"} data-testid="button-submit-suggest">
              {status === "submitting" ? t.common.loading : s.submit}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
