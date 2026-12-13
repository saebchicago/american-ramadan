// Run with: pnpm --filter @workspace/american-ramadan run test
// Guards the pin data and the counts quoted in page copy.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { TRADITIONS } from "./traditions.ts";
import { MILESTONES } from "./milestones.ts";
import { isHeritageMapPlace } from "./place-filters.ts";
import { STORIES } from "./stories.ts";
import { tabularRamadanStart } from "./tabular-calendar.ts";

const ALL = [...TRADITIONS, ...MILESTONES];
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("pin ids are unique across customs and moments", () => {
  const seen = new Set();
  const dups = ALL.map((p) => p.id).filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
  assert.deepEqual(dups, []);
});

test("every pin cites an https source", () => {
  const bad = ALL.filter((p) => !/^https:\/\//.test(p.sourceUrl ?? p.readUrl ?? "")).map((p) => p.id);
  assert.deepEqual(bad, []);
});

test("coordinates are valid and never 0,0", () => {
  const bad = ALL.filter((p) => !Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180 || (p.lat === 0 && p.lon === 0)).map((p) => p.id);
  assert.deepEqual(bad, []);
});

test("pin text has no em or en dashes", () => {
  const bad = ALL.filter((p) => /[–—]/.test(JSON.stringify(p))).map((p) => p.id);
  assert.deepEqual(bad, []);
});

test("counts quoted in copy match the data", () => {
  const customs = TRADITIONS.length;
  const moments = MILESTONES.length;
  const interfaith = MILESTONES.filter((m) => m.interfaith).length;
  const en = read("../i18n/en.ts");
  const stat = read("./pages/static.tsx");
  assert.match(en, new RegExp(`Field Guide: ${customs} customs and ${moments} moments`));
  assert.match(stat, new RegExp(`"${customs} place-specific customs and ${moments} moments, ${interfaith} of them across faiths`));
});

test("further source links are https and from allowed sources", () => {
  const urls = ALL.flatMap((p) => (p.alsoUrls ?? []).map((u) => [p.id, u]));
  assert.deepEqual(urls.filter(([, u]) => !/^https:\/\//.test(u) || /alislam\.org|ahmadiyya/i.test(u)), []);
});

test("the evidence profile on Methods matches the data", () => {
  const all = [...TRADITIONS, ...MILESTONES];
  const pct = (n, d) => Math.round((100 * n) / d);
  const stat = read("./pages/static.tsx");
  const wiki = all.filter((r) => /wikipedia\.org/.test(r.readUrl ?? r.sourceUrl)).length;
  const area = all.filter((r) => r.approximate).length;
  const recent = MILESTONES.filter((m) => m.year >= 2001).length;
  assert.ok(stat.includes(`holds ${all.length.toLocaleString("en-US")} records: ${TRADITIONS.length} customs and ${MILESTONES.length} moments`));
  assert.ok(stat.includes(`${pct(area, all.length)}% of records are placed at a city or area point`));
  assert.ok(stat.includes(`${pct(wiki, all.length)}% rest on a Wikipedia article`));
  assert.ok(stat.includes(`${pct(recent, MILESTONES.length)}% of moments date from 2001 or later`));
});

test("heritage map keeps designated sites and excludes ordinary parks and institutions", () => {
  assert.equal(isHeritageMapPlace({ id: "wikidata:Q1", kind: "park" }), false);
  assert.equal(isHeritageMapPlace({ id: "wikidata:Q2", kind: "school" }), false);
  assert.equal(isHeritageMapPlace({ id: "wikidata:Q3", kind: "islamic_center" }), false);
  assert.equal(isHeritageMapPlace({ id: "wikidata:Q4", kind: "community_centre" }), false);
  assert.equal(isHeritageMapPlace({ id: "wikidata:Q5", kind: "park", designation: "Historic district" }), true);
  assert.equal(isHeritageMapPlace({ id: "nrhp:123", kind: "park" }), true);
  assert.equal(isHeritageMapPlace({ id: "wikidata:Q6", kind: "museum" }), true);
  assert.equal(isHeritageMapPlace({ id: "wikidata:Q7", kind: "monument" }), true);
});

test("pin text states facts directly, never 'Wikipedia says'", () => {
  const visible = (p) => [p.name, p.title, p.line, p.depth, p.caption, p.whyItMatters].filter(Boolean).join(" ");
  const bad = ALL.filter((p) => /wikipedia/i.test(visible(p))).map((p) => p.id);
  assert.deepEqual(bad, []);
});

test("judges page claims about nearby gatherings match the map code", () => {
  const stat = read("./pages/static.tsx");
  const map = read("./pages/map.tsx");
  assert.match(stat, /up to three real gatherings within 100 miles/);
  assert.match(map, /\.filter\(\(n\) => n\.miles <= 100\)/);
  assert.match(map, /\.slice\(0, 3\);\n    const recs/);
});

test("no custom lists the same link twice", () => {
  // The Field Guide and map popups skip the read-more link when it equals the reference link.
  const atlas = read("./pages/atlas.tsx");
  assert.match(atlas, /tr\.scholarUrl === tr\.readUrl \? \[\]/);
});

test("judges page lines on the spotlight, the Causes layer and email codes match the code", () => {
  const judges = read("./pages/static.tsx");
  const map = read("./pages/map.tsx");
  const spotlight = read("./spotlight.ts");
  const login = read("../../../api-server/src/lib/login.ts");
  // Today's spotlight: one a day, same for everyone, midnight Eastern.
  assert.match(judges, /One sourced record a day above the map, the same for every visitor\. It changes at midnight Eastern Time\./);
  assert.match(spotlight, /SLOTS_PER_DAY: 1 \| 3 = 1;/);
  assert.match(spotlight, /SPOTLIGHT_TIME_ZONE = "America\/Detroit"/);
  assert.match(map, /<SpotlightCard pool=\{spotlightPool\}/);
  // Causes layer: offered only when the server reports LaunchGood as configured; link-outs only.
  assert.match(judges, /When LaunchGood access is configured, the map shows a Causes layer that links to LaunchGood campaigns\. Ramadan Map takes no payments\./);
  assert.match(map, /key === "causes" \? causesConfigured/);
  for (const pkg of ["../../package.json", "../../../api-server/package.json"]) assert.doesNotMatch(read(pkg), /stripe|paypal|braintree/i);
  // Email codes: 6 digits, 10 minutes.
  assert.match(judges, /6-digit code sent by email, good for 10 minutes, when email delivery is set up/);
  assert.match(login, /CODE_TTL_MS = 10 \* 60 \* 1000/);
  assert.match(login, /padStart\(6, "0"\)|\\d\{6\}/);
});

test("reading paths point only at existing records, without repeats", () => {
  const ids = new Set(ALL.map((p) => p.id));
  for (const [key, list] of Object.entries(STORIES)) {
    assert.deepEqual(list.filter((id) => !ids.has(id)), [], `${key} has unknown ids`);
    assert.equal(new Set(list).size, list.length, `${key} repeats an id`);
    assert.ok(list.length >= 4, `${key} is too thin to be a path`);
  }
});

test("held records stay out of the guide and all six reading paths", () => {
  const held = read("../../../../research_notes/held-records.jsonl").trim().split("\n").map(line => JSON.parse(line).id);
  const publicIds = new Set([...ALL.map(entry => entry.id), ...Object.values(STORIES).flat()]);
  assert.equal(new Set(held).size, held.length);
  assert.deepEqual(held.filter(id => publicIds.has(id)), []);
  const audit = read("../../../../research_notes/unchecked-sources.md");
  const ids = [...audit.matchAll(/^\| ([a-z0-9-]+) \|/gm)].map(match => match[1]);
  assert.equal(new Set(ids).size, 185);
  assert.deepEqual(ids.filter(id => !publicIds.has(id)).sort(), held.sort());
  assert.ok(read("./pages/static.tsx").includes(`kept ${185 - held.length} after comparing them with the reporting and set aside ${held.length}`));
});

test("all Field Guide records appear within the dot map and have a readable placement category", () => {
  for (const record of ALL) {
    assert.ok(record.lat >= -50 && record.lat <= 72, record.id);
    assert.equal(typeof record.approximate, "boolean", record.id);
  }
  for (const moment of MILESTONES) assert.ok(Number.isInteger(moment.year), moment.id);
});

test("the calendar chart's two modeled 2030 starts agree with its caption", () => {
  const dates = Array.from({ length: 46 }, (_, i) => tabularRamadanStart(1415 + i));
  assert.deepEqual(dates.filter((d) => d.getUTCFullYear() === 2030).map((d) => d.getUTCMonth()), [0, 11]);
  assert.equal(tabularRamadanStart(1448).toISOString().slice(0, 10), "2027-02-08");
});
