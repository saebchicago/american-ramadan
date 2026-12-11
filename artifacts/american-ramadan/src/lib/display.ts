import { useSyncExternalStore } from "react";

// Display settings: saved in localStorage, applied as data attributes on <html>.
// index.html runs the same logic inline before first paint; keep the two in step.
export const DISPLAY_KEY = "ar_display";
const LEGACY_TEXT_KEY = "ar_text_size";

export type TextSize = "default" | "large" | "larger";
export type Display = {
  text: TextSize;
  contrast: boolean;
  motion: boolean; // true = reduce motion
  links: boolean;
  spacing: boolean;
};

const mq = (q: string) => {
  try {
    return window.matchMedia(q).matches;
  } catch {
    return false;
  }
};

export function systemDefaults(): Display {
  return {
    text: "default",
    contrast: mq("(prefers-contrast: more)"),
    motion: mq("(prefers-reduced-motion: reduce)"),
    links: false,
    spacing: false,
  };
}

export function readDisplay(): Display {
  const d = systemDefaults();
  try {
    const raw = localStorage.getItem(DISPLAY_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<Display>;
      if (s.text === "large" || s.text === "larger" || s.text === "default") d.text = s.text;
      if (typeof s.contrast === "boolean") d.contrast = s.contrast;
      if (typeof s.motion === "boolean") d.motion = s.motion;
      if (typeof s.links === "boolean") d.links = s.links;
      if (typeof s.spacing === "boolean") d.spacing = s.spacing;
    } else if (localStorage.getItem(LEGACY_TEXT_KEY) === "large") {
      d.text = "large";
    }
  } catch {
    /* Storage unavailable or malformed: fall back to system defaults. */
  }
  return d;
}

export function applyDisplay(d: Display) {
  const el = document.documentElement;
  const set = (name: string, value: string | null) => (value === null ? el.removeAttribute(name) : el.setAttribute(name, value));
  set("data-text", d.text === "default" ? null : d.text);
  set("data-contrast", d.contrast ? "more" : null);
  set("data-motion", d.motion ? "reduce" : "full");
  set("data-links", d.links ? "underline" : null);
  set("data-spacing", d.spacing ? "relaxed" : null);
}

let current: Display | null = null;
const listeners = new Set<() => void>();

function snapshot(): Display {
  return (current ??= readDisplay());
}

export function setDisplay(next: Display) {
  current = next;
  applyDisplay(next);
  try {
    localStorage.setItem(DISPLAY_KEY, JSON.stringify(next));
    localStorage.removeItem(LEGACY_TEXT_KEY);
  } catch {
    /* The setting still applies for this visit. */
  }
  listeners.forEach((l) => l());
}

export function resetDisplay() {
  try {
    localStorage.removeItem(DISPLAY_KEY);
    localStorage.removeItem(LEGACY_TEXT_KEY);
  } catch {
    /* ignore */
  }
  current = systemDefaults();
  applyDisplay(current);
  listeners.forEach((l) => l());
}

export function useDisplay() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    snapshot,
    snapshot,
  );
}

export const reducedMotion = () => document.documentElement.getAttribute("data-motion") === "reduce";
