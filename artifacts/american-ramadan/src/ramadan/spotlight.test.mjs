// Run with: pnpm --filter @workspace/american-ramadan run test
import assert from "node:assert/strict";
import test from "node:test";
import { TRADITIONS } from "./traditions.ts";
import { MILESTONES } from "./milestones.ts";
import { ROOTS } from "./roots.ts";
import {
  GATHERING_DAY_SHARE, PROGRAM_DAY_SHARE, SLOTS_PER_DAY, SPOTLIGHT_EXCLUDE_IDS, SPOTLIGHT_RULES, SPOTLIGHT_SKIP, activeRule, anotherSpotlight, buildSpotlightPool, dateKey, ramadanDay,
  resolveSpotlight, selectSpotlight, slotFor, themeOfDay,
} from "./spotlight.ts";

const NOW = new Date("2026-12-12T17:00:00Z");
const card = (over) => ({
  slug: "x", title: "Community iftar", hostOrganization: "Host", venueName: "Hall", city: "Detroit", startsAt: "2027-02-12T23:00:00Z",
  lat: 42.33, lon: -83.05, status: "published", isDemo: false, trustStatus: "host_confirmed", publicSourceUrl: null, ...over,
});
const POOL = buildSpotlightPool({ customs: TRADITIONS, moments: MILESTONES, roots: ROOTS, now: NOW });

test("the pick for a fixed date is the same on every run and for every visitor", () => {
  const a = selectSpotlight(new Date("2026-12-12T05:30:00Z"), POOL);
  const b = selectSpotlight(new Date("2026-12-12T23:59:00Z"), POOL);
  const again = selectSpotlight(new Date("2026-12-12T05:30:00Z"), buildSpotlightPool({ customs: [...TRADITIONS].reverse(), moments: MILESTONES, roots: ROOTS, now: NOW }));
  assert.ok(a);
  assert.equal(a.id, b.id);
  assert.equal(a.id, again.id);
});

test("the day rolls over at midnight in Detroit, not UTC", () => {
  assert.equal(dateKey(new Date("2026-12-13T04:59:00Z")), "2026-12-12");
  assert.equal(dateKey(new Date("2026-12-13T05:00:00Z")), "2026-12-13");
});

test("picks vary from day to day", () => {
  const ids = new Set();
  for (let d = 0; d < 30; d++) ids.add(selectSpotlight(new Date(Date.UTC(2026, 11, 12 + d, 17)), POOL).id);
  assert.ok(ids.size >= 25, `only ${ids.size} distinct picks in 30 days`);
});

test("one slot a day by default; three 8-hour slots when configured", () => {
  assert.equal(SLOTS_PER_DAY, 1);
  assert.equal(GATHERING_DAY_SHARE, 0.25);
  assert.equal(PROGRAM_DAY_SHARE, 0.1);
  assert.equal(slotFor(new Date("2026-12-12T20:00:00Z")), 0);
  assert.deepEqual(["2026-12-12T06:00:00Z", "2026-12-12T14:00:00Z", "2026-12-12T22:00:00Z"].map((t) => slotFor(new Date(t), 3)), [0, 1, 2]);
});

test("every pool item has a source, a place on the map and nothing from the skip list", () => {
  assert.ok(POOL.length > 900);
  assert.equal(dateKey(new Date("2027-03-14T06:59:00Z")), "2027-03-14", "spring forward");
  assert.equal(dateKey(new Date("2026-11-01T04:30:00Z")), "2026-11-01", "fall back");
  for (const i of POOL) {
    assert.ok(/^https:\/\//.test(i.sourceUrl) || i.internalPath, i.id);
    assert.ok(i.kind === "root" ? i.internalPath === "/roots" : Number.isFinite(i.lat) && Number.isFinite(i.lon), i.id);
    assert.equal(SPOTLIGHT_SKIP.test(i.text), false, i.id);
  }
});

test("the pool leaves out OSM listings, samples, cancelled, past and unsourced items", () => {
  const cards = [
    card({ slug: "ok-confirmed" }),
    card({ slug: "ok-program", trustStatus: "previous_ramadan", publicSourceUrl: "https://example.org/a", startsAt: "2026-02-20T23:00:00Z" }),
    card({ slug: "osm", trustStatus: "listed_osm_unconfirmed" }),
    card({ slug: "sample", trustStatus: "sample" }),
    card({ slug: "demo", isDemo: true }),
    card({ slug: "cancelled", status: "cancelled" }),
    card({ slug: "expired", trustStatus: "cancelled_expired" }),
    card({ slug: "past-confirmed", startsAt: "2026-03-01T23:00:00Z" }),
    card({ slug: "program-no-source", trustStatus: "previous_ramadan", publicSourceUrl: null }),
    card({ slug: "announcement", trustStatus: "public_source", publicSourceUrl: "https://example.org/b" }),
    card({ slug: "no-place", lat: null }),
  ];
  const pool = buildSpotlightPool({
    customs: [{ id: "c1", name: "A", line: "B", place: "P", lat: 1, lon: 1, readUrl: "https://example.org/c" }, { id: "c2", name: "A", line: "B", place: "P", lat: 1, lon: 1, readUrl: "" }],
    moments: [{ id: "m1", title: "A", caption: "B", place: "P", lat: 1, lon: 1 }],
    cards,
    now: NOW,
  });
  assert.deepEqual(pool.map((i) => i.id), ["c1", "card-ok-confirmed", "card-ok-program"]);
});

test("gatherings get about one day in four, programs one in ten, and neither moves the other days", () => {
  const cards = [card({ slug: "ok-confirmed" }), card({ slug: "ok-program", trustStatus: "previous_ramadan", publicSourceUrl: "https://example.org/a", startsAt: "2026-02-20T23:00:00Z" })];
  const withCards = buildSpotlightPool({ customs: TRADITIONS, moments: MILESTONES, roots: ROOTS, cards, now: NOW });
  const days = { card: 0, program: 0 };
  for (let d = 0; d < 400; d++) {
    const date = new Date(NOW.getTime() + d * 86_400_000);
    const a = selectSpotlight(date, withCards);
    if (a.kind === "card" || a.kind === "program") days[a.kind]++;
    else assert.equal(a.id, selectSpotlight(date, POOL).id);
  }
  assert.ok(days.card > 70 && days.card < 130, `${days.card} gathering days of 400`);
  assert.ok(days.program > 15 && days.program < 55, `${days.program} program days of 400`);
});

test("a shared ?spotlight=<id> link resolves; an unknown id falls back to today's pick", () => {
  const today = selectSpotlight(NOW, POOL);
  const other = POOL.find((i) => i.id !== today.id);
  assert.deepEqual(resolveSpotlight(other.id, NOW, POOL), { item: other, shared: true });
  assert.deepEqual(resolveSpotlight("no-such-pin", NOW, POOL), { item: today, shared: false });
  assert.deepEqual(resolveSpotlight(null, NOW, POOL), { item: today, shared: false });
});

test("Show another never repeats within a session and never changes the daily pick", () => {
  const today = selectSpotlight(NOW, POOL);
  const seen = [today.id];
  for (let n = 0; n < 12; n++) {
    const next = anotherSpotlight(NOW, POOL, seen);
    assert.equal(seen.includes(next.id), false);
    seen.push(next.id);
  }
  assert.equal(selectSpotlight(NOW, POOL).id, today.id);
});

test("calendar rules follow the projected start of Ramadan", () => {
  assert.equal(ramadanDay("2027-02-08"), 1);
  assert.equal(ramadanDay("2027-02-07"), 0);
  const rule = (key) => activeRule(key)?.name ?? null;
  assert.match(rule("2026-12-12"), /^Ahead of Ramadan/);
  assert.match(rule("2027-01-20"), /^Before Ramadan/);
  assert.equal(rule("2027-02-10"), null);
  assert.match(rule("2027-02-20"), /^Days 14 and 15/);
  assert.match(rule("2027-02-22"), /^Days 14 and 15/);
  assert.equal(rule("2027-02-23"), null);
  assert.match(rule("2027-02-27"), /^Last ten nights/);
  assert.match(rule("2027-03-07"), /^Last ten nights/, "day 28 is still a fasting day");
  assert.match(rule("2027-03-08"), /^Eve of Eid/);
  assert.match(rule("2027-03-09"), /^Eid al-Fitr/);
  assert.equal(rule("2027-03-14"), null);
  assert.equal(SPOTLIGHT_RULES.length, 6);
});

test("the calendar rules shift what gets picked", () => {
  const count = (when, re, n = 300) => {
    let hits = 0;
    for (let slot = 0; slot < n; slot++) if (re.test(selectSpotlight(new Date(when), POOL, slot).text)) hits++;
    return hits / n;
  };
  const eid = /\beid\b(?! al-adha)|aidilfitri|hari raya|bajram|lebaran/;
  const favor = (name) => SPOTLIGHT_RULES.find((r) => r.name.startsWith(name)).favor;
  assert.ok(count("2027-03-10T17:00:00Z", eid) > 0.8, "Eid days favor Eid");
  for (const fasting of ["2027-02-12", "2027-02-21", "2027-03-02", "2027-03-07"]) assert.equal(count(`${fasting}T17:00:00Z`, eid), 0, `Eid items wait on ${fasting}`);
  assert.ok(count("2027-02-21T17:00:00Z", favor("Days 14 and 15")) > 0.7);
  assert.ok(count("2027-03-02T17:00:00Z", favor("Last ten nights")) > 0.6);
  assert.ok(count("2027-03-08T17:00:00Z", favor("Eve of Eid")) > 0.6);
  assert.ok(count("2027-01-25T17:00:00Z", favor("Before Ramadan")) > 0.4);
  assert.ok(count("2026-12-20T17:00:00Z", favor("Ahead of Ramadan")) > 0.15);
});

test("the skip list keeps benign records and drops the ones it is for", () => {
  const ids = new Set(POOL.map((i) => i.id));
  for (const keep of ["haq-al-laila-uae", "iftar-cannon-tripoli-lebanon", "ramadan-cannon-amman", "sidi-bou-said-post-iftar-cafes-tunis", "penzberg-first-live-eid-broadcast-2015", "bilali-muhammad-sapelo", "fanous-cairo"]) assert.ok(ids.has(keep), `${keep} should be in the pool`);
  for (const drop of ["male-revolt-salvador-1835", "rikers-island-mayor-iftar-2026", "quincy-icne-mosque-fire-ramadan-1990", "murfreesboro-mosque-opens-ramadan-2012", "conquest-of-mecca-kaaba-ramadan-8-ah", "al-sadiq-mosque-chicago", "trafalgar-square-open-iftar-prayer-debate-2026"]) assert.equal(ids.has(drop), false, `${drop} should be skipped`);
  for (const id of SPOTLIGHT_EXCLUDE_IDS) assert.ok(TRADITIONS.some((x) => x.id === id) || MILESTONES.some((x) => x.id === id), `${id} is not a record`);
});

test("theme of the day is stable for a date and is one of the given themes", () => {
  const keys = ["cannons", "lanterns", "markets", "sweets"];
  const a = themeOfDay(NOW, keys);
  assert.ok(keys.includes(a));
  assert.equal(themeOfDay(NOW, [...keys].reverse()), a);
  assert.equal(themeOfDay(NOW, []), null);
});
