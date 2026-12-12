import { useCallback, useEffect, useState } from "react";
import type { WelcomeCard } from "@workspace/api-client-react";
import { t, intlLocale } from "@/i18n";

export const R = (p = "") => `/ramadan${p}`;
export const RAMADAN_DEMO_FROM = "2027-02-19";
export const RAMADAN_DEMO_TO = "2027-02-21";

export function orNYC(v?: string | null): string {
  return v && String(v).trim() ? String(v) : t.common.notYetConfirmed;
}
export function isBlank(v?: string | null) {
  return !v || !String(v).trim();
}
export function humanize(s: string) {
  return s.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}
export function typeLabel(k: string) {
  return t.types[k] ?? humanize(k);
}
export const LEGACY_GATHERING_TYPE_ALIASES: Record<string, string> = {
  iftar: "community_iftar",
  interfaith_iftar: "open_iftar",
  convert_support: "new_muslim_iftar",
  community_meal: "free_meal_distribution",
  jummah: "jumuah_welcome",
  eid: "eid_celebration",
};
export const GATHERING_TYPE_OPTIONS = Object.fromEntries(
  Object.entries(t.types).filter(([id]) => !(id in LEGACY_GATHERING_TYPE_ALIASES)),
);
export const RECURRENCE_OPTIONS = Object.fromEntries(
  Object.entries(t.recurrence).filter(([id]) => id !== "none"),
);
function safeTz(tz?: string) {
  try {
    if (tz) new Intl.DateTimeFormat(intlLocale, { timeZone: tz });
    return tz;
  } catch {
    return undefined;
  }
}
export function fmtDate(iso: string, tz?: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return t.common.notYetConfirmed;
  return new Intl.DateTimeFormat(intlLocale, { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: safeTz(tz) }).format(d);
}
export function fmtShortDate(iso: string, tz?: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale, { weekday: "short", month: "short", day: "numeric", timeZone: safeTz(tz) }).format(d);
}
export function fmtTime(iso?: string | null, tz?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale, { hour: "numeric", minute: "2-digit", timeZone: safeTz(tz), timeZoneName: "short" }).format(d);
}
export function formatClockTime(value?: string | null) {
  const match = value?.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return value ?? "";
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return value;
  const hour12 = hour % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}
export function cardLocalDate(iso?: string | null, timezone?: string) {
  if (!iso) return undefined;
  const date = new Date(iso);
  if (isNaN(date.getTime())) return undefined;
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }
}
export function childrenLabel(v?: string | null) {
  if (v === "children_welcome" || v === "welcome") return t.card.childrenWelcome;
  if (v === "childcare_provided") return t.card.childcareProvided;
  return orNYC(v && v !== "unknown" && v !== "not_specified" ? v : null);
}

export function useJsonLd(card?: WelcomeCard) {
  useEffect(() => {
    if (!card) return;
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = "welcome-card-jsonld";
    el.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Event",
      name: card.title,
      startDate: card.startsAt,
      ...(card.endsAt ? { endDate: card.endsAt } : {}),
      eventStatus: card.trustStatus === "cancelled_expired" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      isAccessibleForFree: card.costType === "free" || card.costType === "donation",
      inLanguage: card.languages,
      location: {
        "@type": "Place",
        name: card.venueName,
        address: { "@type": "PostalAddress", ...(card.venueType === "private_home" ? {} : { streetAddress: card.publicAddress, postalCode: card.postalCode ?? undefined }), addressLocality: card.city ?? undefined, addressRegion: card.region ?? undefined, addressCountry: card.country },
        ...(card.lat != null && card.lon != null ? { geo: { "@type": "GeoCoordinates", latitude: card.lat, longitude: card.lon } } : {}),
      },
      organizer: { "@type": "Organization", name: card.hostOrganization },
      url: window.location.href,
      image: `${window.location.origin}/api/cards/${card.slug}/image?format=og`,
    });
    document.getElementById("welcome-card-jsonld")?.remove();
    document.head.appendChild(el);
    const prevTitle = document.title;
    document.title = `${card.title} | ${t.brand.name}`;
    return () => {
      el.remove();
      document.title = prevTitle;
    };
  }, [card]);
}

/* ---------- Device-only plan storage ---------- */
export type RequestStatus = "submitted" | "confirmed" | "waitlisted" | "cancelled";
export interface PlanItem {
  slug: string;
  title: string;
  hostOrganization: string;
  startsAt: string;
  timezone: string;
  isDemo?: boolean;
  savedAt?: string;
  linkOpenedAt?: string;
  request?: { receiptToken: string; cardId: string; status: RequestStatus; submittedAt: string };
}
const PLAN_KEY = "american-ramadan.plan.v1";
const PLAN_EVENT = "ar-plan-change";

function readPlan(): PlanItem[] {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    return raw ? (JSON.parse(raw) as PlanItem[]) : [];
  } catch {
    return [];
  }
}
function writePlan(items: PlanItem[]) {
  localStorage.setItem(PLAN_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(PLAN_EVENT));
}

export function usePlan() {
  const [items, setItems] = useState<PlanItem[]>(() => readPlan());
  useEffect(() => {
    const sync = () => setItems(readPlan());
    window.addEventListener(PLAN_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PLAN_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const upsert = useCallback((card: Pick<WelcomeCard, "slug" | "title" | "hostOrganization" | "startsAt" | "timezone" | "isDemo">, patch: Partial<PlanItem>) => {
    const all = readPlan();
    const i = all.findIndex((x) => x.slug === card.slug);
    const base: PlanItem = i >= 0 ? all[i] : { slug: card.slug, title: card.title, hostOrganization: card.hostOrganization, startsAt: card.startsAt, timezone: card.timezone, isDemo: card.isDemo };
    const next = { ...base, ...patch };
    if (i >= 0) all[i] = next;
    else all.unshift(next);
    writePlan(all);
  }, []);
  const remove = useCallback((slug: string) => writePlan(readPlan().filter((x) => x.slug !== slug)), []);
  const unsave = useCallback((slug: string) => {
    const all = readPlan().map((x) => (x.slug === slug ? { ...x, savedAt: undefined } : x)).filter((x) => x.savedAt || x.linkOpenedAt || x.request);
    writePlan(all);
  }, []);
  const clear = useCallback(() => writePlan([]), []);
  return { items, upsert, remove, unsave, clear, get: (slug: string) => items.find((x) => x.slug === slug) };
}

/* ---------- Card maker draft ---------- */
export const AR_CARD_DRAFT_KEY = "ar_card_draft";

export function newIdempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k${Date.now()}${Math.random().toString(36).slice(2)}`;
}

export function apiErrorMessage(err: unknown, fallback: string) {
  const e = err as { data?: { error?: string } | null; message?: string } | null;
  return e?.data?.error || fallback;
}
