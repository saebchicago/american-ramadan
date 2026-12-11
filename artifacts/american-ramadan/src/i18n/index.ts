import { isPersistable, buildStrings, intlLocaleFor, packMeta, publicLocales, resolveLocale, EN_META, DEFAULT_LOCALE, STORAGE_KEY } from "./registry.ts";

// The locale is chosen once, at module load, before React renders:
// ?lang=xx (also saved), then the saved choice, then English. Switching reloads
// the page, so module-scope uses of `t` always match the active language.
function boot() {
  if (typeof window === "undefined") return { locale: DEFAULT_LOCALE, fromQuery: false };
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    stored = null;
  }
  const chosen = resolveLocale({ search: window.location.search, stored });
  if (chosen.fromQuery && isPersistable(chosen.locale)) {
    try {
      window.localStorage.setItem(STORAGE_KEY, chosen.locale);
    } catch {
      /* private mode: the ?lang value still applies to this page load */
    }
  }
  return chosen;
}

const chosen = boot();

export const activeLocale: string = chosen.locale;
export const activeMeta = packMeta(activeLocale) ?? EN_META;
export const t = buildStrings(activeLocale);
/** Locale tag for Intl formatters (date, time, number). */
export const intlLocale = intlLocaleFor(activeLocale);
/** True when the active pack has not been through native-speaker review. */
export const isDraftLocale = activeMeta.status === "review_pending";

if (typeof document !== "undefined") {
  document.documentElement.lang = activeMeta.locale;
  document.documentElement.dir = activeMeta.dir;
}

/** Locales the public switcher may list: English plus approved packs. */
export const switcherLocales = publicLocales();

/** Save the choice and reload so every `t` use is rebuilt. Drops ?lang from the URL. */
export function switchLocale(code: string) {
  if (typeof window === "undefined") return;
  if (isPersistable(code)) {
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* ignore */
    }
  }
  const url = new URL(window.location.href);
  url.searchParams.delete("lang");
  window.location.assign(url.toString());
}

export type { Strings } from "./en.ts";
