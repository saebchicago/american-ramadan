// Pure locale logic (no DOM, no React) so it can be unit tested with node:test.
import { en, type Strings } from "./en.ts";
import { ar } from "./locales/ar.ts";
import { es } from "./locales/es.ts";
import { ur } from "./locales/ur.ts";
import type { DeepPartial, LocaleMeta, LocalePack } from "./locales/types.ts";
import { SUPPLEMENT } from "./locales/supplement.ts";

export const DEFAULT_LOCALE = "en";
export const STORAGE_KEY = "ramadan-map-lang";

export const EN_META: LocaleMeta = {
  locale: "en",
  label: "English",
  dir: "ltr",
  status: "approved",
  reviewedBy: null,
  reviewedAt: null,
};

/** Each pack with its draft supplement (strings added after the pack was written). */
function withSupplement(pack: LocalePack): LocalePack {
  const extra = SUPPLEMENT[pack.meta.locale];
  return extra ? { ...pack, strings: deepMerge(pack.strings as Strings, extra) } : pack;
}

export const PACKS: Record<string, LocalePack> = { ar: withSupplement(ar), es: withSupplement(es), ur: withSupplement(ur) };

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Deep merge `over` onto `base`. Missing, undefined, or empty-string keys fall back to base. Arrays replace. */
export function deepMerge<T>(base: T, over: DeepPartial<T> | undefined): T {
  if (over === undefined || over === null) return base;
  if (!isPlainObject(base) || !isPlainObject(over)) {
    return (typeof over === "string" && over === "" ? base : over) as T;
  }
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(over)) {
    const v = (over as Record<string, unknown>)[key];
    if (v === undefined) continue;
    out[key] = key in base ? deepMerge((base as Record<string, unknown>)[key], v as never) : v;
  }
  return out as T;
}

export function packMeta(code: string, packs: Record<string, LocalePack> = PACKS): LocaleMeta | null {
  if (code === DEFAULT_LOCALE) return EN_META;
  return packs[code]?.meta ?? null;
}

/** English plus packs whose status is approved. Pending packs are never listed. */
export function publicLocales(packs: Record<string, LocalePack> = PACKS): LocaleMeta[] {
  return [EN_META, ...Object.values(packs).map((p) => p.meta).filter((m) => m.status === "approved")];
}

/** Only approved packs may be saved as the visitor's language. Pending packs apply only while ?lang=xx is in the URL. */
export function isPersistable(code: string, packs: Record<string, LocalePack> = PACKS): boolean {
  return packMeta(code, packs)?.status === "approved";
}

function normalize(code: string | null | undefined): string | null {
  if (!code) return null;
  return code.trim().toLowerCase().split(/[-_]/)[0] || null;
}

/** Order: ?lang=xx, then saved choice, then English. Unknown codes are ignored, and a saved pending pack is ignored. */
export function resolveLocale(
  input: { search?: string; stored?: string | null },
  packs: Record<string, LocalePack> = PACKS,
): { locale: string; fromQuery: boolean } {
  const known = (c: string | null) => c !== null && packMeta(c, packs) !== null;
  let q: string | null = null;
  try {
    q = normalize(new URLSearchParams(input.search ?? "").get("lang"));
  } catch {
    q = null;
  }
  if (known(q)) return { locale: q as string, fromQuery: true };
  const s = normalize(input.stored);
  if (known(s) && isPersistable(s as string, packs)) return { locale: s as string, fromQuery: false };
  return { locale: DEFAULT_LOCALE, fromQuery: false };
}

export function buildStrings(locale: string, packs: Record<string, LocalePack> = PACKS): Strings {
  const pack = locale === DEFAULT_LOCALE ? undefined : packs[locale];
  if (!pack) return en;
  const merged = deepMerge<Strings>(en, pack.strings);
  return { ...merged, meta: { locale: pack.meta.locale, dir: pack.meta.dir } };
}

export function intlLocaleFor(locale: string): string {
  return locale === DEFAULT_LOCALE ? "en-US" : locale;
}
