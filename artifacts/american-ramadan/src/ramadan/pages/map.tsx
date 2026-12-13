import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { useListCards, getListCardsQueryKey, listMapCauses, type ListCardsParams, type MapCause, type WelcomeCard } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R, fmtShortDate, fmtTime, typeLabel } from "../lib";
import { isHeritageMapPlace } from "../place-filters";
import { Shell, Page, PageHead } from "../components";
import { SuggestPinDialog } from "../suggest-pin";
import { MILESTONES, type Milestone } from "../milestones";
import { reducedMotion } from "@/lib/display";
import { TRADITIONS, type Tradition } from "../traditions";
import { COUNTRIES, JERUSALEM } from "../atlasMeta";
import { ROOTS } from "../roots";
import { buildSpotlightPool, themeOfDay, type SpotlightItem } from "../spotlight";
import { SpotlightCard } from "../spotlight-card";
import { useIsMobile } from "@/hooks/use-mobile";
import { ATLAS_PINS, THEMES, countryPinCount, milesBetween, nearbyPins, pinsWithTheme, sameThemeElsewhere, themesOf, type ThemeKey } from "../related";
import { groupByGrid } from "../map-clusters";
import { capturePopupSelection, popupFocusForGroup, positionForRecord, shouldClearPopupSelection, type PopupSelection } from "../map-selection";

// Leaflet is vendored in public/vendor/leaflet (BSD-2-Clause) and loaded only on this page,
// so a map failure can never break Find or the cards. Tiles: OpenStreetMap, with attribution.
type LeafletApi = any; // eslint-disable-line @typescript-eslint/no-explicit-any
declare global {
  interface Window {
    L?: LeafletApi;
  }
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
let leafletPromise: Promise<LeafletApi> | null = null;
function loadLeaflet(): Promise<LeafletApi> {
  if (window.L) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `${BASE}/vendor/leaflet/leaflet.css`;
    document.head.appendChild(css);
    const script = document.createElement("script");
    script.src = `${BASE}/vendor/leaflet/leaflet.js`;
    script.async = true;
    script.onload = () => (window.L ? resolve(window.L) : reject(new Error("Leaflet did not load")));
    script.onerror = () => {
      leafletPromise = null;
      reject(new Error("Leaflet did not load"));
    };
    document.head.appendChild(script);
  });
  return leafletPromise;
}

// Lantern colors, chosen to read on the night basemap: coral for gatherings you can attend, gold for
// customs, jade for history, moonlight for last Ramadan. Shapes differ too, so color is never the only cue.
const COLORS = { upcoming: "#ff6a4d", past: "#a9bdd6", history: "#4fd1b5", traditions: "#f5b83d", causes: "#b993f5", mosques: "#5db0ff", heritage: "#f284bd" } as const;
// Interfaith history pins get a gold ring instead of the white one.
const RING = "#ffe08a";
const THEME_KEYS = Object.keys(THEMES) as ThemeKey[];
// Distinct from the gold ring that marks across-faiths pins.
const SPOTLIGHT_RING = "#b3261e";
// Pins shrink at world zoom so dense regions read as a field of points, then grow as you zoom in.
// Touch target: every pin answers taps within 22px of its center (44px across) without changing its drawn size.
const HIT_RADIUS = 22;
const zoomScale = (z: number) => (z <= 2 ? 0.5 : z <= 4 ? 0.65 : z <= 6 ? 0.85 : 1);

function themeFromUrl(): ThemeKey | null {
  const key = new URLSearchParams(window.location.search).get("theme");
  return key && (THEME_KEYS as string[]).includes(key) ? (key as ThemeKey) : null;
}

// Region views: south-west and north-east corners. Shareable as /map?region=<key>.
const REGIONS = {
  "north-america": [[14, -130], [60, -52]],
  "uk-europe": [[35, -11], [61, 30]],
  "middle-east-north-africa": [[12, -18], [42, 62]],
  "south-southeast-asia": [[-11, 60], [36, 141]],
  africa: [[-35, -18], [15, 52]],
  "australia-nz": [[-47, 112], [-10, 179]],
  world: [[-50, -160], [72, 165]],
} as const;
type RegionKey = keyof typeof REGIONS;

const MERGED_PINS: Record<string, string> = {
  "tashkent-ramadan-caroling-children": "ramazon-songs-tashkent",
  "mildura-turkish-mosque-free-iftar": "mildura-turkish-mosque-iftar",
};

function pinFromUrl(): string | null {
  const raw = new URLSearchParams(window.location.search).get("pin");
  // Two duplicate records were merged; keep their shared links working.
  const id = raw && Object.hasOwn(MERGED_PINS, raw) ? MERGED_PINS[raw]! : raw;
  return id && /^[a-z0-9-]{1,120}$/.test(id) ? id : null;
}

function regionFromUrl(): RegionKey | null {
  const key = new URLSearchParams(window.location.search).get("region");
  return key && Object.prototype.hasOwnProperty.call(REGIONS, key) ? (key as RegionKey) : null;
}
type LayerKey = keyof typeof COLORS;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

function cardPopup(c: WelcomeCard, layer: LayerKey): string {
  const when = `${fmtShortDate(c.startsAt, c.timezone)} ${fmtTime(c.startsAt, c.timezone)}`;
  const label = layer === "upcoming" ? t.map.upcomingLabel : t.map.pastLabel;
  return `<div class="map-popup" dir="auto"><p class="map-popup-kicker">${escapeHtml(label)} · ${escapeHtml(typeLabel(c.gatheringType))}</p>
    <p class="map-popup-title">${escapeHtml(c.title)}</p>
    <p>${escapeHtml(when)}<br/>${escapeHtml(c.venueName)}${c.city ? `, ${escapeHtml(c.city)}` : ""}</p>
    <a href="${BASE}${R(`/c/${c.slug}`)}" data-internal="1">${escapeHtml(t.map.openCard)}</a></div>`;
}

function causePopup(c: MapCause & { attribution?: string }): string {
  const kicker = [t.map.causesKicker, c.location, c.approximate ? t.map.cityLevel : null].filter(Boolean).join(" · ");
  return `<div class="map-popup" dir="auto"><p class="map-popup-kicker">${escapeHtml(kicker)}</p>
    <p class="map-popup-title">${escapeHtml(c.title)}</p>
    ${c.tagline ? `<p>${escapeHtml(c.tagline)}</p>` : ""}
    ${c.attribution ? `<p style="font-size:12px">${escapeHtml(c.attribution)}</p>` : ""}
    ${httpUrlOrNull(c.url) ? `<p><a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.map.viewOnLaunchGood)}</a></p>` : ""}</div>`;
}

type MosquePlace = { osmId: string; name: string; lat: number; lon: number; address?: string | null; city?: string | null; region?: string | null; trustLabel: string; attribution: string };
type HeritagePlace = { id: string; name: string; lat: number; lon: number; kind: string; designation?: string | null; inception?: string | null; source_name: string; source_url: string; license?: string; attribution?: string };

function httpUrlOrNull(url: string): string | null {
  return /^https?:\/\//i.test(url) ? url : null;
}

function mosquePopup(p: MosquePlace): string {
  const where = p.address?.trim() ?? "";
  return `<div class="map-popup" dir="auto"><p class="map-popup-kicker">${escapeHtml(t.map.mosquesKicker)}</p>
    <p class="map-popup-title">${escapeHtml(p.name)}</p>
    ${where ? `<p>${escapeHtml(where)}</p>` : ""}
    <p>${escapeHtml(p.trustLabel)}</p>
    <p style="font-size:12px">${escapeHtml(p.attribution)}</p></div>`;
}

function heritagePopup(p: HeritagePlace): string {
  const kicker = [p.kind.replace(/_/g, " "), p.designation].filter(Boolean).join(" · ");
  const year = p.inception ? (/^\d{4}/.exec(p.inception)?.[0] ?? p.inception) : null;
  const href = httpUrlOrNull(p.source_url);
  const credit = [p.attribution, p.license].filter(Boolean).join(", ");
  return `<div class="map-popup" dir="auto"><p class="map-popup-kicker">${escapeHtml(kicker)}</p>
    <p class="map-popup-title">${escapeHtml(p.name)}</p>
    ${year ? `<p>${escapeHtml(t.map.heritageInception(year))}</p>` : ""}
    <p>${href ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.map.source)}: ${escapeHtml(p.source_name)}</a>` : escapeHtml(p.source_name)}</p>
    ${credit ? `<p style="font-size:12px">${escapeHtml(credit)}</p>` : ""}</div>`;
}

// Diamond for places of worship, triangle for heritage places, so layers differ by shape as well as color.
function shapeIcon(L: LeafletApi, shape: "diamond" | "triangle", color: string): LeafletApi {
  const points = shape === "diamond" ? "10,1 19,10 10,19 1,10" : "10,2 19,18 1,18";
  return L.divIcon({
    className: "map-layer-pin",
    html: `<span style="display:flex;width:44px;height:44px;align-items:center;justify-content:center"><svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true" style="filter:drop-shadow(0 0 1px rgba(0,0,0,.6))"><polygon points="${points}" fill="${color}" stroke="#fff" stroke-width="2"/></svg></span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -11],
  });
}

const VIEW_KEY = "ramadan-map-view";
const PIN_PRIORITY: LayerKey[] = ["upcoming", "traditions", "history", "past"];
const PIN_Z: Record<LayerKey, number> = { upcoming: 1000, traditions: 300, history: 100, past: 0, causes: 0, mosques: 0, heritage: 0 };
// Drawn size in px of each core layer. Upcoming gatherings are the largest, history the smallest.
const PIN_SIZE: Record<"upcoming" | "traditions" | "history" | "past", number> = { upcoming: 22, traditions: 16, history: 12, past: 14 };

// Core layers differ by shape as well as color: upcoming is a filled circle with a ring, customs a hexagon,
// history an outlined circle, last Ramadan a plain small circle. The legend uses the same markup.
function pinShapeSvg(layer: "upcoming" | "traditions" | "history" | "past", opts: { interfaith?: boolean; size: number; scale?: string }): string {
  const c = COLORS[layer];
  let body: string;
  if (layer === "upcoming") body = `<circle cx="10" cy="10" r="9" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="10" cy="10" r="6" fill="${c}" stroke="#fff7e8" stroke-width="1.5"/>`;
  else if (layer === "traditions") body = `<polygon points="10,1 18,5.5 18,14.5 10,19 2,14.5 2,5.5" fill="${c}" stroke="#fff" stroke-width="2"/>`;
  else if (layer === "history") body = `${opts.interfaith ? `<circle cx="10" cy="10" r="9" fill="none" stroke="${RING}" stroke-width="2"/>` : ""}<circle cx="10" cy="10" r="6" fill="#0f1b2d" stroke="${c}" stroke-width="3"/>`;
  else body = `<circle cx="10" cy="10" r="7" fill="${c}" fill-opacity=".75" stroke="#fff" stroke-width="1.5"/>`;
  return `<svg width="${opts.size}" height="${opts.size}" viewBox="0 0 20 20" aria-hidden="true" focusable="false" style="display:block;color:${c};${opts.scale ? `transform:scale(${opts.scale});` : ""}">${body}</svg>`;
}

// A divIcon whose wrapper is the touch target: at least 28px across (32px for gatherings), whatever the drawn size.
function pinIcon(L: LeafletApi, layer: LayerKey, o: { count: number; interfaith: boolean; grow: boolean; cluster?: boolean }): LeafletApi {
  if (o.cluster && o.count > 1) {
    // Zoomed out, several records share one light. Its size grows slowly with the count.
    const c = COLORS[layer];
    const d = Math.min(36, Math.round(11 + 3.6 * Math.log2(o.count)));
    const box = Math.max(28, d + 8);
    const label = d >= 22 ? `<span aria-hidden="true" style="font:700 ${d >= 30 ? 12 : 10.5}px/1 system-ui,sans-serif;color:#0b1320">${o.count}</span>` : "";
    return L.divIcon({
      className: "map-pin-icon map-pin-cluster",
      html: `<span style="display:flex;width:${box}px;height:${box}px;align-items:center;justify-content:center;cursor:pointer"><span class="map-glow${o.grow ? " map-glow-on" : ""}" style="display:flex;align-items:center;justify-content:center;width:${d}px;height:${d}px;border-radius:50%;background:${c};color:${c}">${label}</span></span>`,
      iconSize: [box, box],
      iconAnchor: [box / 2, box / 2],
      popupAnchor: [0, -d / 2],
    });
  }
  const core = (PIN_PRIORITY as string[]).includes(layer) ? (layer as "upcoming" | "traditions" | "history" | "past") : "past";
  const size = PIN_SIZE[core];
  const box = core === "upcoming" ? 32 : 28;
  const scale = `calc(var(--pin-scale,1) * ${o.grow ? 1.3 : 1})`;
  const badge = o.count > 1 ? `<span aria-hidden="true" style="position:absolute;top:1px;right:0;min-width:15px;height:15px;padding:0 3px;box-sizing:border-box;border-radius:8px;border:1px solid #fff;background:#1d1d1d;color:#fff;font:700 10px/13px system-ui,sans-serif;text-align:center">${o.count}</span>` : "";
  return L.divIcon({
    className: "map-pin-icon",
    html: `<span style="position:relative;display:flex;width:${box}px;height:${box}px;align-items:center;justify-content:center;cursor:pointer">${pinShapeSvg(core, { interfaith: o.interfaith, size, scale })}${badge}</span>`,
    iconSize: [box, box],
    iconAnchor: [box / 2, box / 2],
    popupAnchor: [0, -box / 2 + 4],
  });
}

// One popup for every record that shares a point: each record is a closed section with its title and type,
// opening to the same content a single pin shows. The focused record (from a link) starts open.
function groupPopup(list: { id: string; layer: LayerKey; title: string; html: () => string }[], focusId?: string): string {
  const labels: Record<LayerKey, string> = { upcoming: t.map.layerUpcoming, past: t.map.layerPast, history: t.map.layerHistory, traditions: t.map.layerTraditions, causes: t.map.layerCauses, mosques: t.map.layerMosques, heritage: t.map.layerHeritage };
  return `<div class="map-popup" dir="auto"><p class="map-popup-kicker">${escapeHtml(t.map.storiesHere(list.length))}</p>${list
    .map(
      (r) =>
        `<details class="map-popup-more" data-record="${escapeHtml(r.id)}"${r.id === focusId ? " open" : ""}><summary>${escapeHtml(r.title)} <span style="font-weight:400">(${escapeHtml(labels[r.layer])})</span></summary>${r.html()}</details>`,
    )
    .join("")}</div>`;
}

/** Open a pin's popup, expanding the given record when several share the marker. */
function openPin(mk: LeafletApi | undefined, id: string): void {
  if (!mk) return;
  const render = mk.options.renderPopup as ((focusId?: string) => string) | undefined;
  if (render) mk.setPopupContent(render(id));
  mk.openPopup();
}

function expandedRecordIdFromPopup(marker: LeafletApi): string | null {
  return marker
    .getPopup?.()
    ?.getElement?.()
    ?.querySelector('details[data-record][open]')
    ?.getAttribute("data-record") ?? null;
}

type ViewportNote = "zoom" | "empty" | "error" | null;
type ViewportLayerConfig<T> = {
  minZoom?: number;
  cacheKey: (map: LeafletApi) => string;
  fetchItems: (map: LeafletApi) => Promise<T[]>;
  id: (item: T) => string;
  title: (item: T) => string;
  icon: (L: LeafletApi) => LeafletApi;
  popup: (item: T) => string;
  latLng: (item: T) => [number, number];
};

// Loads one optional layer for the current viewport, debounced on moveend, cached per rounded center.
// Nothing is requested until `enabled`. Failures and empty results show a note, never an error.
function useViewportLayer<T>(
  enabled: boolean,
  ready: boolean,
  mapRef: { current: LeafletApi },
  groupRef: { current: LeafletApi },
  cfg: ViewportLayerConfig<T>,
): { count: number; note: ViewportNote } {
  const [count, setCount] = useState(0);
  const [note, setNote] = useState<ViewportNote>(null);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const markersRef = useRef<Map<string, LeafletApi>>(new Map());
  const cacheRef = useRef<Map<string, T[]>>(new Map());

  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    if (!enabled) {
      setNote(null);
      return;
    }
    if (!ready || !L || !map) return;
    groupRef.current ??= L.layerGroup();
    const group = groupRef.current;
    const markers = markersRef.current;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let seq = 0;
    const apply = (items: T[]) => {
      const c = cfgRef.current;
      const next = new Map<string, T>(items.map((x) => [c.id(x), x]));
      markers.forEach((mk, id) => {
        if (!next.has(id) && !mk.isPopupOpen()) {
          group.removeLayer(mk);
          markers.delete(id);
        }
      });
      next.forEach((item, id) => {
        if (markers.has(id)) return;
        const name = c.title(item);
        const mk = L.marker(c.latLng(item), { title: name, alt: name, icon: c.icon(L) }).bindPopup(c.popup(item), { maxWidth: 280 });
        group.addLayer(mk);
        markers.set(id, mk);
      });
      setCount(markers.size);
      setNote(items.length ? null : "empty");
    };
    const load = () => {
      const c = cfgRef.current;
      const mine = ++seq;
      if (c.minZoom !== undefined && map.getZoom() < c.minZoom) {
        markers.forEach((mk, id) => {
          if (!mk.isPopupOpen()) {
            group.removeLayer(mk);
            markers.delete(id);
          }
        });
        setCount(markers.size);
        setNote("zoom");
        return;
      }
      const key = c.cacheKey(map);
      const hit = cacheRef.current.get(key);
      if (hit) {
        apply(hit);
        return;
      }
      c.fetchItems(map)
        .then((items) => {
          if (cancelled || mine !== seq) return;
          cacheRef.current.set(key, items);
          apply(items);
        })
        .catch(() => {
          if (cancelled || mine !== seq) return;
          setNote("error");
        });
    };
    const onMove = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 700);
    };
    map.on("moveend", onMove);
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      map.off("moveend", onMove);
    };
  }, [enabled, ready, mapRef, groupRef]);

  return { count, note };
}

const roundedCenter = (map: LeafletApi) => {
  const c = map.getCenter();
  return `${c.lat.toFixed(2)},${c.lng.toFixed(2)}`;
};

// Heritage queries use a fixed 10 km radius, so they only make sense when zoomed in to roughly that scale.
const HERITAGE_MIN_ZOOM = 11;
const MOSQUE_MAX_MILES = 100;
const MOSQUE_MIN_ZOOM = 8;

async function fetchMosques(map: LeafletApi): Promise<MosquePlace[]> {
  const c = map.getCenter();
  const miles = Math.min(MOSQUE_MAX_MILES, Math.max(5, Math.round(radiusKmFor(map) * 0.621)));
  const res = await fetch(`/api/osm-places?near=${c.lat.toFixed(4)},${c.lng.toFixed(4)}&radius=${miles}&limit=200&religion=muslim`);
  if (!res.ok) throw new Error("osm-places failed");
  const body = (await res.json()) as { places?: (Omit<MosquePlace, "attribution"> & { lat: number; lon: number })[]; attribution?: string };
  return (body.places ?? [])
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
    .map((p) => ({ ...p, attribution: body.attribution ?? "" }));
}

async function fetchHeritage(map: LeafletApi): Promise<HeritagePlace[]> {
  const c = map.getCenter();
  const res = await fetch(`/api/nearby?lat=${c.lat.toFixed(4)}&lon=${c.lng.toFixed(4)}&radius_km=10`);
  if (!res.ok) throw new Error("nearby failed");
  const body = (await res.json()) as { groups?: { historic_register?: NearbyApiItem[]; wikidata_places?: NearbyApiItem[] } };
  const items = [...(body.groups?.historic_register ?? []), ...(body.groups?.wikidata_places ?? [])];
  return items.filter((i): i is HeritagePlace =>
    typeof i.lat === "number" &&
    typeof i.lon === "number" &&
    Number.isFinite(i.lat) &&
    Number.isFinite(i.lon) &&
    isHeritageMapPlace(i),
  );
}
type NearbyApiItem = Omit<HeritagePlace, "lat" | "lon"> & { lat?: number | null; lon?: number | null };

// Fetch radius follows the visible area: center to the north-east corner, clamped to 25 to 500 km.
function radiusKmFor(map: LeafletApi): number {
  const km = map.distance(map.getCenter(), map.getBounds().getNorthEast()) / 1000;
  return Math.min(500, Math.max(25, Math.round(km)));
}

type Nearby = { card: WelcomeCard; miles: number; upcoming: boolean };

// Distances are never exact. Gatherings are real venues, so a rounded "about N mi" is fine for them,
// but it is dropped when the starting point is an approximate historical or cultural location.
function aboutMiles(miles: number): string {
  return t.map.aboutMiles(Math.max(5, Math.round(miles / 5) * 5));
}

function nearbyHtml(nearby: Nearby[], approximateOrigin: boolean): string {
  return nearby.length
    ? `<p class="map-popup-kicker" style="margin-top:8px">${escapeHtml(t.map.nearHere)}</p><ul>${nearby
        .map(
          (n) =>
            `<li><a href="${BASE}${R(`/c/${n.card.slug}`)}" data-internal="1">${escapeHtml(n.card.title)}</a> <span>(${escapeHtml(
              n.upcoming ? t.map.upcomingShort : t.map.pastShort,
            )}${approximateOrigin ? "" : `, ${aboutMiles(n.miles)}`})</span></li>`,
        )
        .join("")}</ul>`
    : "";
}

const PIN_BY_ID = new Map(ATLAS_PINS.map((p) => [p.id, p]));

function pinLink(id: string, label: string): string {
  return `<a href="${BASE}${R("/map")}?pin=${encodeURIComponent(id)}" data-pin="${escapeHtml(id)}">${escapeHtml(label)}</a>`;
}

// Links each pin to its neighbors, to the same custom or theme in other places, and to its country in the Atlas.
// Connections depend only on the static pin data, so each pin's HTML is built once and cached.
const connectionsCache = new Map<string, string>();

function connectionsHtml(id: string): string {
  const cached = connectionsCache.get(id);
  if (cached !== undefined) return cached;
  const html = buildConnectionsHtml(id);
  connectionsCache.set(id, html);
  return html;
}

function buildConnectionsHtml(id: string): string {
  const self = PIN_BY_ID.get(id);
  if (!self) return "";
  const parts: string[] = [];
  const near = nearbyPins(id, 3);
  if (near.length)
    parts.push(
      `<p class="map-popup-kicker" style="margin-top:8px">${escapeHtml(t.map.alsoNearby)}</p><ul>${near
        .map((n) => `<li>${pinLink(n.pin.id, n.pin.title)}</li>`)
        .join("")}</ul>`,
    );
  for (const key of themesOf(self).slice(0, 2)) {
    const others = sameThemeElsewhere(id, key, 3);
    if (!others.length) continue;
    const label = t.map.themes[key];
    parts.push(
      `<p class="map-popup-kicker" style="margin-top:8px">${escapeHtml(t.map.sameThemeElsewhere(label))}</p><ul>${others
        .map((o) => `<li>${pinLink(o.id, o.place)}</li>`)
        .join("")}</ul><p><a href="${BASE}${R("/field-guide")}?theme=${key}" data-internal="1">${escapeHtml(t.map.seeAllTheme(pinsWithTheme(key).length))}</a></p>`,
    );
  }
  const country = self.country ? COUNTRIES[self.country]?.name : JERUSALEM.name;
  const n = countryPinCount(self.country);
  if (country && n > 1)
    parts.push(
      `<p style="margin-top:8px"><a href="${BASE}${R("/field-guide")}?country=${encodeURIComponent(self.country ?? "JER")}" data-internal="1">${escapeHtml(
        t.map.moreFromCountry(country, n),
      )}</a></p>`,
    );
  return parts.join("");
}

function milestonePopup(m: Milestone, nearby: Nearby[]): string {
  const near = nearbyHtml(nearby, !!m.approximate);
  return `<div class="map-popup" dir="auto"><p class="map-popup-kicker">${m.interfaith ? `${escapeHtml(t.map.interfaith)} · ` : ""}${m.year} · ${escapeHtml(m.place)}${m.approximate ? ` · ${escapeHtml(t.map.approximate)}` : ""}</p>
    <p class="map-popup-title">${escapeHtml(m.title)}</p>
    <p>${escapeHtml(m.caption)}</p>
    <details class="map-popup-more"><summary>${escapeHtml(t.map.goDeeper)}</summary>${m.whyItMatters ? `<p><em>${escapeHtml(m.whyItMatters)}</em></p>` : ""}
    <p><a href="${escapeHtml(m.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.map.source)}: ${escapeHtml(m.sourceTitle)}</a></p>${alsoHtml(m.alsoUrls)}</details>${connectionsHtml(m.id)}${near}</div>`;
}

// Further pages a record draws on, shown only for http(s) links.
function alsoHtml(urls?: string[]): string {
  return (urls ?? [])
    .filter((url) => /^https?:\/\//.test(url))
    .map((url) => `<p><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.map.alsoFrom)}: ${escapeHtml(hostOf(url))}</a></p>`)
    .join("");
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function traditionPopup(tr: Tradition, nearby: Nearby[]): string {
  const scholar = tr.scholarUrl
    ? `<p><a href="${escapeHtml(tr.scholarUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.map.reference)}: ${escapeHtml(tr.scholarCitation ?? hostOf(tr.scholarUrl))}</a></p>`
    : "";
  const kicker = [tr.beforeRamadan ? t.map.beforeRamadan : null, tr.place, tr.approximate ? t.map.approximate : null].filter(Boolean).join(" · ");
  return `<div class="map-popup" dir="auto"><p class="map-popup-kicker">${escapeHtml(kicker)}</p>
    <p class="map-popup-title">${escapeHtml(tr.name)}</p>
    <p>${escapeHtml(tr.line)}</p>
    <details class="map-popup-more"><summary>${escapeHtml(t.map.goDeeper)}</summary><p>${escapeHtml(tr.depth)}</p>${scholar}
    ${tr.scholarUrl === tr.readUrl ? "" : `<p><a href="${escapeHtml(tr.readUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.map.readMore)}: ${escapeHtml(hostOf(tr.readUrl))}</a></p>`}${alsoHtml(tr.alsoUrls)}</details>${connectionsHtml(tr.id)}${nearbyHtml(nearby, !!tr.approximate)}</div>`;
}

export default function MapPage() {
  const upcomingParams = useMemo<ListCardsParams>(() => ({}), []);
  const pastParams = useMemo<ListCardsParams>(() => ({ trust_status: "previous_ramadan" }), []);
  const upcomingQ = useListCards(upcomingParams, { query: { queryKey: getListCardsQueryKey(upcomingParams) } });
  const pastQ = useListCards(pastParams, { query: { queryKey: getListCardsQueryKey(pastParams) } });

  const now = Date.now();
  const upcoming = useMemo(
    () => (upcomingQ.data?.cards ?? []).filter(
        (c) =>
          !c.isDemo &&
          c.status !== "cancelled" &&
          c.trustStatus !== "cancelled_expired" &&
          c.lat != null &&
          c.lon != null &&
          new Date(c.startsAt).getTime() >= now,
      ),
    [upcomingQ.data, now],
  );
  const past = useMemo(() => (pastQ.data?.cards ?? []).filter((c) => c.lat != null && c.lon != null), [pastQ.data]);

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [show, setShow] = useState<Record<LayerKey, boolean>>({ upcoming: true, past: false, history: true, traditions: true, causes: false, mosques: false, heritage: false });
  const [causesConfigured, setCausesConfigured] = useState(false);
  const [causeResult, setCauseResult] = useState<number | "error" | null>(null);
  const causesGroupRef = useRef<LeafletApi>(null);
  const causeMarkersRef = useRef<Map<string, LeafletApi>>(new Map());
  const [theme, setTheme] = useState<ThemeKey | null>(() => themeFromUrl());
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [tileState, setTileState] = useState<"loading" | "loaded" | "error">("loading");
  const [zoom, setZoom] = useState(4);
  const mapEl = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletApi>(null);
  const mosquesGroupRef = useRef<LeafletApi>(null);
  const heritageGroupRef = useRef<LeafletApi>(null);
  const layersRef = useRef<Partial<Record<LayerKey | "pins", LeafletApi>>>({});
  const fittedRef = useRef(false);
  const [region, setRegion] = useState<RegionKey | null>(() => regionFromUrl());
  const [pin] = useState<string | null>(() => pinFromUrl());
  const pinRef = useRef({ viewed: false, done: false });
  const markersRef = useRef<Map<string, LeafletApi>>(new Map());
  const allMarkersRef = useRef<LeafletApi[]>([]);
  const pendingPinRef = useRef<string | null>(null);
  const pinRecordsRef = useRef<Map<string, { id: string; lat: number; lon: number }>>(new Map());
  const selectedPopupRef = useRef<PopupSelection | null>(null);
  const rebuildingPinsRef = useRef(false);
  const dataSettled = !upcomingQ.isLoading && !pastQ.isLoading;

  // Today's spotlight: built once gathering data has settled, so the pick does not flicker.
  const spotlightPool = useMemo(
    () => (dataSettled ? buildSpotlightPool({ customs: TRADITIONS, moments: MILESTONES, roots: ROOTS, cards: [...(upcomingQ.data?.cards ?? []), ...(pastQ.data?.cards ?? [])] }) : []),
    [dataSettled, upcomingQ.data, pastQ.data],
  );
  // On phones the theme and region rows stay folded so the map is closer to the top.
  const [moreOpen, setMoreOpen] = useState(false);
  const isMobile = useIsMobile();
  const themeToday = useMemo(() => themeOfDay(new Date(), THEME_KEYS), []);
  const ringRef = useRef<{ ring: LeafletApi; layer: LayerKey } | null>(null);
  const flightRef = useRef<(() => void) | null>(null);
  const clearRing = () => {
    if (ringRef.current && mapRef.current) mapRef.current.removeLayer(ringRef.current.ring);
    ringRef.current = null;
  };
  /** Move the map to a spotlight item and ring its pin. Fly and pulse are off under Reduce motion. */
  const showOnMap = (item: SpotlightItem): boolean => {
    const L = window.L;
    const map = mapRef.current;
    if (!L || !map || item.lat == null || item.lon == null) return false;
    const layer: LayerKey = item.kind === "custom" ? "traditions" : item.kind === "moment" ? "history" : item.kind === "card" ? "upcoming" : "past";
    const mk = markersRef.current.get(item.id);
    const itemPosition = positionForRecord(item.id, [{ id: item.id, lat: item.lat, lon: item.lon }]);
    if (!itemPosition) return false;
    const latlng = L.latLng(itemPosition[0], itemPosition[1]);
    selectedPopupRef.current = capturePopupSelection(true, item.id, item.id, selectedPopupRef.current);
    clearRing();
    if (flightRef.current) map.off("moveend", flightRef.current);
    flightRef.current = null;
    ringRef.current = { ring: L.circleMarker(latlng, { radius: 20, color: SPOTLIGHT_RING, weight: 4, fill: false, interactive: false, className: "spotlight-ring" }).addTo(map), layer };
    if (!show[layer]) {
      // The layer is off: turn it on and open the pin once its markers rebuild.
      pendingPinRef.current = item.id;
      setShow((s) => ({ ...s, [layer]: true }));
    } else {
      const zoom = Math.max(map.getZoom(), 9);
      // Honor the system preference too, in case the Display setting was never applied.
      const still = reducedMotion() || (!document.documentElement.hasAttribute("data-motion") && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      if (still) {
        map.setView(latlng, zoom, { animate: false });
        openPin(mk, item.id);
      } else {
        // Look the marker up again when the flight ends: markers rebuild when data or layers change.
        const landed = () => {
          flightRef.current = null;
          openPin(markersRef.current.get(item.id), item.id);
        };
        flightRef.current = landed;
        map.once("moveend", landed);
        map.flyTo(latlng, zoom, { duration: 1.2 });
      }
    }
    mapEl.current?.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
    return true;
  };

  // The ring goes away when its layer is turned off.
  useEffect(() => {
    if (ringRef.current && !show[ringRef.current.layer]) clearRing();
  }, [show]);

  const pickTheme = (key: ThemeKey | null) => {
    setTheme(key);
    const url = new URL(window.location.href);
    if (key) url.searchParams.set("theme", key);
    else url.searchParams.delete("theme");
    window.history.replaceState(null, "", url.toString());
  };

  const goToRegion = (key: RegionKey) => {
    setRegion(key);
    const url = new URL(window.location.href);
    url.searchParams.set("region", key);
    window.history.replaceState(null, "", url.toString());
    if (window.L && mapRef.current) mapRef.current.fitBounds(REGIONS[key], { padding: [16, 16] });
  };

  useEffect(() => {
    let cancelled = false;
    let resizeHandler: (() => void) | undefined;
    let escHandler: ((e: KeyboardEvent) => void) | undefined;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapEl.current || mapRef.current) return;
        // Keep an opened popup clear of the zoom control (top left) and the sticky header above the map.
        L.Popup.mergeOptions({ autoPanPaddingTopLeft: L.point(16, 80), autoPanPaddingBottomRight: L.point(16, 16) });
        const map = L.map(mapEl.current, { worldCopyJump: true, scrollWheelZoom: false, ...(reducedMotion() ? { zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false, inertia: false } : {}) }).setView([24, 10], 2);
        if (reducedMotion()) {
          // Leaflet pans and flies with its own animation unless told otherwise.
          const setView = map.setView.bind(map);
          map.setView = (c: unknown, z: unknown, o: object) => setView(c, z, { ...o, animate: false });
        }
        const tileLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 18,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        });
        let tileHadError = false;
        tileLayer.on("loading", () => {
          tileHadError = false;
          if (!cancelled) setTileState("loading");
        });
        tileLayer.on("tileerror", () => {
          tileHadError = true;
          if (!cancelled) setTileState("error");
        });
        tileLayer.on("load", () => {
          if (!cancelled) setTileState(tileHadError ? "error" : "loaded");
        });
        tileLayer.addTo(map);
        const onZoomEnd = () => setZoom(map.getZoom());
        map.on("zoomend", onZoomEnd);
        // Pin size follows zoom through one CSS variable, so no marker is redrawn on zoom.
        const applyScale = () => map.getContainer().style.setProperty("--pin-scale", String(zoomScale(map.getZoom())));
        applyScale();
        map.on("zoomend", applyScale);
        // Keep the view when coming back from a Welcome Card.
        map.on("moveend", () => {
          try {
            const c = map.getCenter();
            sessionStorage.setItem(VIEW_KEY, JSON.stringify([c.lat, c.lng, map.getZoom()]));
          } catch {
            /* storage can be unavailable */
          }
        });
        if (!pinFromUrl() && !regionFromUrl()) {
          try {
            const saved = JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? "null") as unknown;
            if (Array.isArray(saved) && saved.length === 3 && saved.every((n) => typeof n === "number" && Number.isFinite(n))) {
              map.setView([saved[0], saved[1]], saved[2], { animate: false });
              fittedRef.current = true;
            }
          } catch {
            /* ignore a bad saved view */
          }
        }
        // Pins are 10px dots, so a tap that lands near one opens the nearest. Taps on a dot itself
        // keep their own handler. If two pins are about equally near, zoom in so they separate.
        map.on("click", (e: { originalEvent?: MouseEvent; containerPoint: { distanceTo: (p: unknown) => number }; latlng: unknown }) => {
          const target = e.originalEvent?.target as Element | null;
          if (target?.closest?.(".map-pin, .leaflet-marker-icon, .leaflet-popup, .leaflet-control")) return;
          const near: { mk: LeafletApi; d: number }[] = [];
          allMarkersRef.current.forEach((mk) => {
            if (!map.hasLayer(mk) || (mk.options.opacity ?? 1) < 0.5) return;
            const d = e.containerPoint.distanceTo(map.latLngToContainerPoint(mk.getLatLng()));
            if (d <= HIT_RADIUS) near.push({ mk, d });
          });
          if (!near.length) return;
          near.sort((a, b) => a.d - b.d);
          if (near.length > 1 && near[1]!.d - near[0]!.d < 8 && map.getZoom() < map.getMaxZoom()) {
            map.setView(e.latlng, Math.min(map.getZoom() + 2, map.getMaxZoom()));
            return;
          }
          near[0]!.mk.openPopup();
        });
        mapRef.current = map;
        // Escape closes an open pin, for keyboard users.
        escHandler = (e: KeyboardEvent) => { if (e.key === "Escape") map.closePopup(); };
        document.addEventListener("keydown", escHandler);
        setZoom(map.getZoom());
        resizeHandler = () => map.invalidateSize({ pan: false });
        window.addEventListener("resize", resizeHandler);
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
      if (resizeHandler) window.removeEventListener("resize", resizeHandler);
      if (escHandler) document.removeEventListener("keydown", escHandler);
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Ask once whether LaunchGood is configured (no upstream call without lat/lon); the toggle stays hidden otherwise.
  useEffect(() => {
    let cancelled = false;
    listMapCauses()
      .then((r) => {
        if (cancelled || r.configured !== true) return;
        setCausesConfigured(true);
        // LaunchGood causes are visible from the start only when the service is configured.
        setShow((s) => ({ ...s, causes: true }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // While the layer is on, load campaigns for the current view, debounced on moveend.
  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    if (status !== "ready" || !L || !map || !causesConfigured || !show.causes) return;
    causesGroupRef.current ??= L.layerGroup();
    const group = causesGroupRef.current;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let seq = 0;
    const load = () => {
      const mine = ++seq;
      setCauseResult(null);
      const c = map.getCenter();
      listMapCauses({ lat: c.lat, lon: c.lng, distanceKm: radiusKmFor(map) })
        .then((r) => {
          if (cancelled || mine !== seq) return;
          const next = new Map<string, MapCause & { attribution?: string }>(
            r.campaigns.map((x) => [x.id, { ...x, attribution: r.attribution }]),
          );
          causeMarkersRef.current.forEach((mk, id) => {
            if (!next.has(id) && !mk.isPopupOpen()) {
              group.removeLayer(mk);
              causeMarkersRef.current.delete(id);
            }
          });
          next.forEach((cause, id) => {
            if (causeMarkersRef.current.has(id)) return;
            const mk = L.marker([cause.lat, cause.lon], {
              title: cause.title,
              alt: cause.title,
              icon: L.divIcon({ className: "map-cause-pin", html: `<span style="display:flex;width:44px;height:44px;align-items:center;justify-content:center"><span style="display:block;width:14px;height:14px;background:${COLORS.causes};border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35)"></span></span>`, iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -9] }),
            }).bindPopup(causePopup(cause), { maxWidth: 280 });
            group.addLayer(mk);
            causeMarkersRef.current.set(id, mk);
          });
          // A zero result can also mean the provider was unavailable.
          setCauseResult(causeMarkersRef.current.size);
        })
        .catch(() => {
          if (cancelled || mine !== seq) return;
          group.clearLayers();
          causeMarkersRef.current.clear();
          setCauseResult("error");
        });
    };
    const onMove = () => {
      ++seq; // Ignore the previous view while the new request is debounced.
      setCauseResult(null);
      clearTimeout(timer);
      timer = setTimeout(load, 700);
    };
    map.on("moveend", onMove);
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      map.off("moveend", onMove);
    };
  }, [status, causesConfigured, show.causes]);

  const mosques = useViewportLayer<MosquePlace>(show.mosques, status === "ready", mapRef, mosquesGroupRef, {
    minZoom: MOSQUE_MIN_ZOOM,
    cacheKey: (map) => `${roundedCenter(map)}|${radiusKmFor(map)}`,
    fetchItems: fetchMosques,
    id: (p) => p.osmId,
    title: (p) => p.name,
    icon: (L) => shapeIcon(L, "diamond", COLORS.mosques),
    popup: mosquePopup,
    latLng: (p) => [p.lat, p.lon],
  });
  const heritage = useViewportLayer<HeritagePlace>(show.heritage, status === "ready", mapRef, heritageGroupRef, {
    minZoom: HERITAGE_MIN_ZOOM,
    cacheKey: roundedCenter,
    fetchItems: fetchHeritage,
    id: (p) => p.id,
    title: (p) => p.name,
    icon: (L) => shapeIcon(L, "triangle", COLORS.heritage),
    popup: heritagePopup,
    latLng: (p) => [p.lat, p.lon],
  });

  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    if (status !== "ready" || !L || !map) return;
    const openMarker = [...new Set(markersRef.current.values())].find((marker) => marker.isPopupOpen());
    if (openMarker) {
      const previous = selectedPopupRef.current;
      const recordIds = openMarker.options.recordIds as string[] | undefined;
      selectedPopupRef.current = capturePopupSelection(
        true,
        previous?.recordId ?? recordIds?.[0] ?? null,
        expandedRecordIdFromPopup(openMarker),
        previous,
      );
    }
    rebuildingPinsRef.current = true;
    Object.values(layersRef.current).forEach((layer) => layer && map.removeLayer(layer));
    rebuildingPinsRef.current = false;
    // Every record that is on a visible layer, one entry each. Records that share a displayed
    // coordinate are grouped into one marker below, so nothing is drawn on top of anything else.
    type Rec = { id: string; layer: LayerKey; lat: number; lon: number; title: string; interfaith: boolean; match: boolean; html: () => string };
    const themeMatch = (id: string) => {
      if (!theme) return true;
      const pinned = PIN_BY_ID.get(id);
      return pinned ? themesOf(pinned).includes(theme) : false;
    };
    // Up to three gatherings within 100 miles, upcoming first, for history and tradition pins.
    const nearbyTo = (lat: number, lon: number): Nearby[] =>
      [...upcoming.map((c) => ({ card: c, upcoming: true })), ...past.map((c) => ({ card: c, upcoming: false }))]
        .map((n) => ({ ...n, miles: milesBetween(lat, lon, n.card.lat as number, n.card.lon as number) }))
        .filter((n) => n.miles <= 100)
        .sort((a, b) => Number(b.upcoming) - Number(a.upcoming) || a.miles - b.miles)
        .slice(0, 3);
    const recs: Rec[] = [];
    if (show.upcoming)
      upcoming.forEach((c) => recs.push({ id: `card-${c.slug}`, layer: "upcoming", lat: c.lat as number, lon: c.lon as number, title: c.title, interfaith: false, match: !theme, html: () => cardPopup(c, "upcoming") }));
    if (show.traditions)
      TRADITIONS.forEach((tr) => recs.push({ id: tr.id, layer: "traditions", lat: tr.lat, lon: tr.lon, title: tr.name, interfaith: false, match: themeMatch(tr.id), html: () => traditionPopup(tr, nearbyTo(tr.lat, tr.lon)) }));
    if (show.history)
      MILESTONES.forEach((m) => recs.push({ id: m.id, layer: "history", lat: m.lat, lon: m.lon, title: m.title, interfaith: !!m.interfaith, match: themeMatch(m.id), html: () => milestonePopup(m, nearbyTo(m.lat, m.lon)) }));
    if (show.past)
      past.forEach((c) => recs.push({ id: `card-${c.slug}`, layer: "past", lat: c.lat as number, lon: c.lon as number, title: c.title, interfaith: false, match: !theme, html: () => cardPopup(c, "past") }));

    const byPoint = new Map<string, Rec[]>();
    recs.forEach((r) => {
      const key = `${r.lat.toFixed(5)},${r.lon.toFixed(5)}`;
      const list = byPoint.get(key);
      if (list) list.push(r);
      else byPoint.set(key, [r]);
    });
    const pinsGroup = L.layerGroup();
    const pinMarkers = new Map<string, LeafletApi>();
    const uniqueMarkers: LeafletApi[] = [];
    // Zoomed out, records share a light only when they fall in the same small screen cell, so the
    // world view stays a field of separate points. Zoomed in, only identical coordinates share a pin.
    const clustered = zoom <= 6;
    const visibleGroups = clustered
      ? groupByGrid(
          recs,
          (record) => {
            const point = map.latLngToContainerPoint([record.lat, record.lon]);
            return [point.x, point.y];
          },
          zoom <= 3 ? 34 : 38,
        )
      : [...byPoint.values()];
    visibleGroups.forEach((list) => {
      list.sort((a, b) => PIN_PRIORITY.indexOf(a.layer) - PIN_PRIORITY.indexOf(b.layer));
      const lead = list[0]!;
      const match = list.some((r) => r.match);
      const interfaith = list.some((r) => r.interfaith);
      const label = list.length > 1 ? t.map.storiesHere(list.length) : lead.title;
      const render = (focusId?: string) => (list.length === 1 ? lead.html() : groupPopup(list, focusId));
      const markerPosition = list.length > 1 && zoom <= 6
        ? (() => {
            const projected = list.map((record) => map.latLngToContainerPoint([record.lat, record.lon]));
            const x = projected.reduce((sum, point) => sum + point.x, 0) / projected.length;
            const y = projected.reduce((sum, point) => sum + point.y, 0) / projected.length;
            const center = map.containerPointToLatLng([x, y]);
            return [center.lat, center.lng];
          })()
        : [lead.lat, lead.lon];
      const mk = L.marker(markerPosition, {
        icon: pinIcon(L, lead.layer, { count: list.length, interfaith, grow: !!theme && match, cluster: clustered }),
        title: label,
        keyboard: true,
        opacity: match ? 1 : 0.15,
        zIndexOffset: (theme && match ? 500 : 0) + PIN_Z[lead.layer],
        riseOnHover: true,
      });
      mk.options.recordIds = list.map((record) => record.id);
      mk.bindPopup(render(), { maxWidth: 300, maxHeight: 420 });
      mk.options.renderPopup = render;
      // Content is rebuilt for a specific record when opened from a link, so reset it when closed.
      mk.on("popupclose", () => {
        if (shouldClearPopupSelection(rebuildingPinsRef.current)) selectedPopupRef.current = null;
        mk.setPopupContent(render());
      });
      mk.on("popupopen", () => {
        const popup = mk.getPopup?.()?.getElement?.();
        const updateSelection = () => {
          const expandedId = expandedRecordIdFromPopup(mk);
          const previous = selectedPopupRef.current;
          selectedPopupRef.current = capturePopupSelection(
            true,
            previous?.recordId ?? lead.id,
            expandedId,
            previous,
          );
        };
        updateSelection();
        popup?.querySelectorAll("details[data-record]").forEach((detail: HTMLDetailsElement) => {
          detail.addEventListener("toggle", updateSelection);
        });
      });
      mk.on("add", () => {
        const el = (mk as unknown as { getElement?: () => HTMLElement | undefined }).getElement?.();
        if (!el) return;
        el.setAttribute("role", "button");
        el.setAttribute("aria-label", list.length > 1 ? `${label}: ${list.map((r) => r.title).join(", ")}` : label);
      });
      mk.bindTooltip(escapeHtml(label), { direction: "top", offset: [0, -10], className: "map-tip" });
      list.forEach((r) => pinMarkers.set(r.id, mk));
      uniqueMarkers.push(mk);
      pinsGroup.addLayer(mk);
    });
    // The causes group is created once and kept across rebuilds so its markers survive.
    causesGroupRef.current ??= L.layerGroup();
    mosquesGroupRef.current ??= L.layerGroup();
    heritageGroupRef.current ??= L.layerGroup();
    const groups: Partial<Record<LayerKey | "pins", LeafletApi>> = {
      pins: pinsGroup,
      causes: causesGroupRef.current,
      mosques: mosquesGroupRef.current,
      heritage: heritageGroupRef.current,
    };
    pinsGroup.addTo(map);
    (["causes", "mosques", "heritage"] as const).forEach((key) => {
      if (show[key]) groups[key]?.addTo(map);
    });
    layersRef.current = groups;
    markersRef.current = pinMarkers;
    allMarkersRef.current = uniqueMarkers;
    pinRecordsRef.current = new Map(recs.map((record) => [
      record.id,
      { id: record.id, lat: record.lat, lon: record.lon },
    ]));
    // A connection link to a pin on a hidden layer turns the layer on; open it once markers rebuild.
    if (pendingPinRef.current) {
      const id = pendingPinRef.current;
      const pending = pinMarkers.get(id);
      pendingPinRef.current = null;
      if (pending) {
        selectedPopupRef.current = capturePopupSelection(true, id, id, selectedPopupRef.current);
        const atlasPin = PIN_BY_ID.get(id);
        const position = positionForRecord(
          id,
          recs,
          atlasPin ? [atlasPin.lat, atlasPin.lon] : null,
        );
        if (position) map.setView(position, Math.max(map.getZoom(), 9));
        openPin(pending, id);
      }
    }
    // A ?pin=<id> link from the Atlas opens that pin's popup. Markers rebuild when gathering data
    // arrives, which closes popups, so reopen it on each rebuild until both queries settle.
    // The view is set only once.
    const pinned = pin && !pinRef.current.done ? pinMarkers.get(pin) : undefined;
    if (pinned && pin) {
      if (!pinRef.current.viewed) {
        const atlasPin = PIN_BY_ID.get(pin);
        const position = positionForRecord(
          pin,
          recs,
          atlasPin ? [atlasPin.lat, atlasPin.lon] : null,
        );
        if (position) map.setView(position, 9);
        pinRef.current.viewed = true;
        fittedRef.current = true;
      }
      selectedPopupRef.current = capturePopupSelection(true, pin, pin, selectedPopupRef.current);
      openPin(pinned, pin);
      if (dataSettled) pinRef.current.done = true;
    }
    const selected = selectedPopupRef.current;
    if (selected) {
      const marker = pinMarkers.get(selected.recordId);
      if (!marker) {
        selectedPopupRef.current = null;
      } else {
        const recordIds = marker.options.recordIds as string[];
        const focusId = popupFocusForGroup(selected, recordIds);
        const render = marker.options.renderPopup as ((focusId?: string) => string) | undefined;
        if (render) marker.setPopupContent(render(focusId));
        marker.openPopup();
      }
    }
    // Frame the pins once, preferring upcoming gatherings so the first view shows what you can attend.
    if (!fittedRef.current && region) {
      map.fitBounds(REGIONS[region], { padding: [16, 16] });
      fittedRef.current = true;
    }
    if (!fittedRef.current) {
      const phoneView = window.matchMedia("(max-width: 639px)").matches;
      const phoneUpcoming = phoneView ? upcoming.filter((c) => c.countryCode === "US") : [];
      const focusCards = phoneUpcoming.length ? phoneUpcoming : upcoming.length ? upcoming : past;
      const points: [number, number][] = focusCards.map((c) => [c.lat as number, c.lon as number]);
      if (points.length) {
        map.fitBounds(L.latLngBounds(points), { padding: [24, 24], maxZoom: phoneView ? 7 : 10 });
        fittedRef.current = true;
      }
    }
  }, [status, upcoming, past, show, dataSettled, theme, zoom, isMobile]);

  const counts: Record<LayerKey, number> = { upcoming: upcoming.length, past: past.length, history: MILESTONES.length, traditions: TRADITIONS.length, causes: typeof causeResult === "number" ? causeResult : 0, mosques: mosques.count, heritage: heritage.count };
  const layerLabels: Record<LayerKey, string> = { upcoming: t.map.layerUpcoming, past: t.map.layerPast, history: t.map.layerHistory, traditions: t.map.layerTraditions, causes: t.map.layerCauses, mosques: t.map.layerMosques, heritage: t.map.layerHeritage };

  // Phones get the map first and the spotlight right after it.
  const spotlight = spotlightPool.length > 0 && <SpotlightCard pool={spotlightPool} mapReady={status === "ready"} onShowOnMap={showOnMap} />;
  return (
    <Shell>
      <Page>
        <PageHead kicker={t.map.kicker} title={t.map.title} lede={t.map.lede} compact />
        <fieldset className="flex min-w-0 max-w-full flex-nowrap items-center gap-2 overflow-x-auto p-1 scroll-fade-end [&>*]:shrink-0 [contain:paint] sm:flex-wrap sm:overflow-visible" aria-label={t.map.layersLabel}>
          {(Object.keys(COLORS) as LayerKey[])
            .filter((key) => (key === "causes" ? causesConfigured : key === "mosques" || key === "heritage" ? true : counts[key] > 0 || key === "upcoming" || key === "past"))
            .map((key) => (
              <label
                key={key}
                className={`chip cursor-pointer min-h-11 px-3 transition-colors ${show[key] ? "bg-[hsl(var(--ink))] text-[hsl(var(--ivory))] border-transparent" : "border-[hsl(var(--rule))]"}`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={show[key]}
                  onChange={(e) => setShow((s) => ({ ...s, [key]: e.target.checked }))}
                  data-testid={`checkbox-map-layer-${key}`}
                />
                {key === "upcoming" || key === "traditions" || key === "history" || key === "past" ? (
                  <span aria-hidden className="map-legend-shape me-2 inline-flex" data-testid={`legend-shape-${key}`} dangerouslySetInnerHTML={{ __html: pinShapeSvg(key, { size: 18 }) }} />
                ) : (
                  <span aria-hidden className={`inline-block h-3 w-3 me-2 ${key === "heritage" ? "" : "border-2 border-white"} ${key === "mosques" ? "rotate-45" : key === "causes" || key === "heritage" ? "" : "rounded-full"}`} style={{ background: COLORS[key], ...(key === "heritage" ? { clipPath: "polygon(50% 0, 100% 100%, 0 100%)" } : {}) }} />
                )}
                {layerLabels[key]}{key === "causes" || ((key === "mosques" || key === "heritage") && !(show[key] && counts[key] > 0)) ? "" : ` (${counts[key]})`}
              </label>
            ))}
          <span className="flex items-center gap-2 px-1 text-sm text-[hsl(var(--muted-foreground))]">
            <span aria-hidden className="map-legend-shape inline-flex" dangerouslySetInnerHTML={{ __html: pinShapeSvg("history", { size: 18, interfaith: true }) }} />
            {t.map.ringLegend}
          </span>
          {causesConfigured && show.causes && (
            <span className="flex items-center gap-2 px-1 text-sm text-[hsl(var(--muted-foreground))]" role="status" data-testid="legend-map-causes">
              <span aria-hidden className="inline-block h-3 w-3 border-2 border-white" style={{ background: COLORS.causes, boxShadow: "0 0 0 1px rgba(0,0,0,.35)" }} />
              {t.map.causesLegend}
              {causeResult === 0 ? ` ${t.map.causesEmpty}` : causeResult === "error" ? ` ${t.map.layerError}` : ""}
            </span>
          )}
          {show.mosques && (
            <span className="flex items-center gap-2 px-1 text-sm text-[hsl(var(--muted-foreground))]" role="status" data-testid="legend-map-mosques">
              <span aria-hidden className="inline-block h-3 w-3 rotate-45 border-2 border-white" style={{ background: COLORS.mosques, boxShadow: "0 0 0 1px rgba(0,0,0,.35)" }} />
              {t.map.mosquesLegend}
              {mosques.note === "zoom" ? ` ${t.map.mosquesZoomHint}` : mosques.note === "empty" ? ` ${t.map.layerEmpty}` : mosques.note === "error" ? ` ${t.map.layerError}` : ""}
            </span>
          )}
          {show.heritage && (
            <span className="flex items-center gap-2 px-1 text-sm text-[hsl(var(--muted-foreground))]" role="status" data-testid="legend-map-heritage">
              <span aria-hidden className="inline-block h-3 w-3 border-2 border-white" style={{ background: COLORS.heritage, clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }} />
              {t.map.heritageLegend}
              {heritage.note === "zoom" ? ` ${t.map.heritageZoomHint}` : heritage.note === "empty" ? ` ${t.map.layerEmpty}` : heritage.note === "error" ? ` ${t.map.layerError}` : ""}
            </span>
          )}
          <button type="button" className="link-u !inline-flex !min-h-11 items-center px-1 text-sm" onClick={() => setSuggestOpen(true)} data-testid="button-suggest-pin">
            {t.map.suggest.button}
          </button>
        </fieldset>
        {(upcomingQ.isError || pastQ.isError) && (
          <p role="status" className="mt-2 flex flex-wrap items-center gap-x-3 text-sm text-[hsl(var(--muted-foreground))]" data-testid="note-map-gatherings-error">
            {t.map.gatheringsError}
            <button type="button" className="link-u !inline-flex !min-h-11 items-center" onClick={() => { if (upcomingQ.isError) void upcomingQ.refetch(); if (pastQ.isError) void pastQ.refetch(); }} data-testid="button-map-gatherings-retry">{t.common.retry}</button>
          </p>
        )}
        <SuggestPinDialog open={suggestOpen} onOpenChange={setSuggestOpen} />
        {status === "ready" && tileState !== "loaded" && (
          <p role="status" aria-live="polite" className="mt-2 text-sm text-[hsl(var(--muted-foreground))]" data-testid="map-tiles-status">
            {tileState === "loading" ? t.map.tilesLoading : t.map.tilesError}
          </p>
        )}
        <a href="#after-map" className="sr-only focus:not-sr-only focus:inline-block focus:mt-3 btn btn-outline" data-testid="link-skip-map">{t.map.skipMap}</a>
        <div
          ref={mapEl}
          dir="ltr"
          className="map-canvas map-night relative z-0 isolate mt-3 h-[72vh] min-h-[360px] rounded-lg"
          style={isMobile ? { height: "min(64dvh, 560px)" } : undefined}
          role="region"
          aria-label={t.map.mapLabel}
          data-testid="map-canvas"
          onClick={(e) => {
            const target = e.target as HTMLElement;
            const pinLinkEl = target.closest("a[data-pin]") as HTMLAnchorElement | null;
            if (pinLinkEl) {
              e.preventDefault();
              const id = pinLinkEl.getAttribute("data-pin") ?? "";
              const kind = PIN_BY_ID.get(id)?.kind;
              const mk = markersRef.current.get(id);
              const atlasPin = PIN_BY_ID.get(id);
              selectedPopupRef.current = capturePopupSelection(true, id, id, selectedPopupRef.current);
              const url = new URL(window.location.href);
              url.searchParams.set("pin", id);
              window.history.replaceState(null, "", url.toString());
              if (kind && !show[kind]) {
                pendingPinRef.current = id;
                setShow((s) => ({ ...s, [kind]: true }));
              } else if (mk && mapRef.current) {
                const position = positionForRecord(
                  id,
                  pinRecordsRef.current.values(),
                  atlasPin ? [atlasPin.lat, atlasPin.lon] : null,
                );
                if (position) mapRef.current.setView(position, Math.max(mapRef.current.getZoom(), 9));
                openPin(mk, id);
              }
              return;
            }
            const link = target.closest("a[data-internal]") as HTMLAnchorElement | null;
            if (link) {
              e.preventDefault();
              window.history.pushState(null, "", link.getAttribute("href") ?? "");
              window.dispatchEvent(new PopStateEvent("popstate"));
            }
          }}
        />
        {status === "error" && <p role="alert" className="mt-3 text-sm">{t.map.loadError}</p>}
        <button type="button" className="flex min-h-11 items-center text-sm underline underline-offset-[3px] sm:hidden" aria-expanded={moreOpen} aria-controls="map-more-filters" onClick={() => setMoreOpen((v) => !v)} data-testid="button-map-more-filters">
          {t.map.moreFilters}{theme ? `: ${t.map.themes[theme]}` : ""}
        </button>
        <div id="map-more-filters" className={moreOpen ? "" : "hidden sm:block"}>
        <nav className="mt-1 -mx-4 flex flex-nowrap items-center gap-x-1 overflow-x-auto px-4 text-sm sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0 scroll-fade-end" aria-label={t.map.themeLabel} data-testid="map-themes">
          <span className="text-[hsl(var(--muted-foreground))]">{t.map.themeLabel}:</span>
          <button type="button" className={`link-u !inline-flex !min-h-11 items-center px-2 ${theme === null ? "font-semibold" : ""}`} aria-pressed={theme === null} onClick={() => pickTheme(null)} data-testid="button-map-theme-all">
            {t.map.themeAll}
          </button>
          {THEME_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className={`link-u !inline-flex !min-h-11 items-center px-2 ${theme === key ? "font-semibold" : ""}`}
              aria-pressed={theme === key}
              onClick={() => pickTheme(theme === key ? null : key)}
              data-testid={`button-map-theme-${key}`}
            >
              {t.map.themes[key]} ({pinsWithTheme(key).length})
              {themeToday === key && <span className="chip ms-2 !py-0 !text-[.68rem]" data-testid="badge-theme-today">{t.map.spotlight.themeToday}</span>}
            </button>
          ))}
        </nav>
        <nav className="-mx-4 flex flex-nowrap items-center gap-x-1 overflow-x-auto px-4 text-sm sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0 scroll-fade-end" aria-label={t.map.regionsLabel}>
          <span className="text-[hsl(var(--muted-foreground))]">{t.map.regionsLabel}:</span>
          {(Object.keys(REGIONS) as RegionKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`link-u !inline-flex !min-h-11 items-center px-2 ${region === key ? "font-semibold" : ""}`}
              aria-pressed={region === key}
              onClick={() => goToRegion(key)}
              data-testid={`button-map-region-${key}`}
            >
              {t.map.regions[key]}
            </button>
          ))}
        </nav>
        </div>
        {!isMobile && spotlight}
        {isMobile && spotlight}
        <p id="after-map" tabIndex={-1} className="mt-3 text-sm text-[hsl(var(--muted-foreground))]">
          {t.map.note}{" "}
          <Link href={R("/find")} className="link-u" data-testid="link-map-to-find">{t.map.listLink}</Link>{" · "}
          <Link href={R("/roots")} className="link-u" data-testid="link-map-to-roots">{t.roots.navLabel}</Link>{" · "}
          <Link href={R("/create")} className="link-u" data-testid="link-map-to-create">{t.map.hostLink}</Link>
        </p>
      </Page>
    </Shell>
  );
}
