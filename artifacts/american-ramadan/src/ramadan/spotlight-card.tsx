import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { Kicker } from "./components";
import { R } from "./lib";
import { anotherSpotlight, resolveSpotlight, selectSpotlight, type SpotlightItem } from "./spotlight";
import { t } from "@/i18n";

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

function spotlightFromUrl(): string | null {
  try {
    return new URLSearchParams(window.location.search).get("spotlight");
  } catch {
    return null;
  }
}

/** The link to share: this page with only ?spotlight=<id> (and the language, if one is set). */
function shareUrl(id: string): string {
  const here = new URL(window.location.href);
  const url = new URL(here.origin + here.pathname);
  const lang = here.searchParams.get("lang");
  if (lang) url.searchParams.set("lang", lang);
  url.searchParams.set("spotlight", id);
  return url.toString();
}

/**
 * "Today's spotlight": one sourced record, the same for every visitor on a given day.
 * "Show another" is for this visit only. It never changes the daily pick.
 */
export function SpotlightCard({ pool, mapReady, onShowOnMap }: { pool: SpotlightItem[]; mapReady: boolean; onShowOnMap: (item: SpotlightItem) => boolean }) {
  const s = t.map.spotlight;
  const initial = useMemo(() => resolveSpotlight(spotlightFromUrl(), new Date(), pool), [pool]);
  const [picked, setItem] = useState<SpotlightItem | null>(initial.item);
  // If a refetch drops the item on screen (a card was cancelled), fall back to the pick.
  const item = picked && pool.some((i) => i.id === picked.id) ? picked : initial.item;
  const [shared, setShared] = useState(initial.shared);
  const [seen, setSeen] = useState<string[]>(initial.item ? [initial.item.id] : []);
  const [message, setMessageNow] = useState<{ text: string; visible: boolean; url?: string } | null>(null);
  // Clear first so a repeated message is announced again by screen readers.
  const setMessage = (m: { text: string; visible: boolean; url?: string }) => {
    setMessageNow(null);
    window.setTimeout(() => setMessageNow(m), 60);
  };
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  // The home page teaser links here with #spotlight.
  useEffect(() => {
    if (window.location.hash !== "#spotlight") return;
    sectionRef.current?.scrollIntoView({ block: "start" });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  if (!item) return null;

  const showAnother = () => {
    const next = anotherSpotlight(new Date(), pool, seen);
    if (!next) return;
    setItem(next);
    setShared(false);
    setSeen((ids) => (ids.includes(next.id) ? [next.id] : [...ids, next.id]));
    setMessage({ text: s.changed(next.title), visible: false });
  };
  const seeToday = () => {
    const pick = selectSpotlight(new Date(), pool);
    if (!pick) return;
    setItem(pick);
    setShared(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("spotlight");
    window.history.replaceState(null, "", url.toString());
    setMessage({ text: s.changed(pick.title), visible: false });
  };
  const share = async () => {
    const url = shareUrl(item.id);
    try {
      await navigator.clipboard.writeText(url);
      setMessage({ text: s.copied, visible: true });
    } catch {
      setMessage({ text: s.copyFailed, visible: true, url });
    }
  };
  const showOnMap = () => {
    if (onShowOnMap(item)) setMessage({ text: s.shown(item.title), visible: true });
  };

  const onMap = item.lat != null && item.lon != null;
  return (
    <section ref={sectionRef} id="spotlight" aria-labelledby="spotlight-title" className="paper-card mt-3 p-4 scroll-mt-20" data-testid="spotlight-card" data-spotlight-id={item.id}>
      <Kicker>
        {shared ? s.sharedKicker : s.kicker} · {s.kinds[item.kind]}
      </Kicker>
      <h2 id="spotlight-title" ref={headingRef} tabIndex={-1} className="mt-1 text-lg font-semibold leading-snug" data-testid="text-spotlight-title">
        <bdi dir="auto">{item.internalPath && item.kind !== "root" ? <Link href={R(item.internalPath)} className="link-u">{item.title}</Link> : item.title}</bdi>
      </h2>
      <p className="text-sm text-[hsl(var(--muted-foreground))]"><bdi dir="auto">{item.place}</bdi></p>
      <p className="mt-1 text-sm leading-6" data-testid="text-spotlight-line"><bdi dir="auto">{item.line}</bdi></p>
      <p className="mt-1 text-sm">
        {s.source}:{" "}
        {item.sourceUrl ? (
          <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-u" data-testid="link-spotlight-source"><bdi dir="ltr">{hostOf(item.sourceUrl)}</bdi></a>
        ) : (
          <Link href={R(item.internalPath ?? "/find")} className="link-u" data-testid="link-spotlight-source">{s.cardSource}</Link>
        )}
        {item.kind === "root" && (
          <>
            {" · "}
            <Link href={R("/roots")} className="link-u" data-testid="link-spotlight-roots">{s.rootsLink}</Link>
          </>
        )}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {onMap && (
          <button type="button" className="btn btn-ink min-h-11 px-4 text-sm" onClick={showOnMap} disabled={!mapReady} data-testid="button-spotlight-show">
            {s.showOnMap}
          </button>
        )}
        <button type="button" className="btn btn-outline min-h-11 px-4 text-sm" onClick={showAnother} data-testid="button-spotlight-another">
          {s.showAnother}
        </button>
        <button type="button" className="btn btn-outline min-h-11 px-4 text-sm" onClick={share} data-testid="button-spotlight-share">
          {s.share}
        </button>
        {shared && (
          <button type="button" className="link-u !inline-flex !min-h-11 items-center px-1 text-sm" onClick={seeToday} data-testid="button-spotlight-today">
            {s.seeToday}
          </button>
        )}
      </div>
      <p role="status" aria-live="polite" className={message?.visible ? "mt-2 break-words text-sm" : "sr-only"} data-testid="status-spotlight">
        {message?.text ?? ""}
        {message?.url ? <> <bdi dir="ltr">{message.url}</bdi></> : null}
      </p>
      <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">{s.note}</p>
    </section>
  );
}
