// Run with: pnpm --filter @workspace/american-ramadan run test
// Guards the pin data and the counts quoted in page copy.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { TRADITIONS } from "./traditions.ts";
import { MILESTONES } from "./milestones.ts";
import { isHeritageMapPlace } from "./place-filters.ts";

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
