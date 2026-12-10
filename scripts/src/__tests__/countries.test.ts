import test from "node:test";
import assert from "node:assert/strict";
import {
  COUNTRIES,
  getCommunityCenters,
  getCountry,
  getHistoryCenters,
  hasFlag,
  listCountryCodes,
  nearestAnchorTimezone,
  parseCountryArg,
} from "../lib/countries";
import { buildCommunityQuery, buildHistoryQuery, geofabrikCountryUrl } from "../lib/place-queries";

const REQUIRED = ["US", "CA", "GB", "AU", "DE", "FR", "NL", "IT", "FI", "NZ"];

test("country list covers the launch countries with the expected Wikidata QIDs", () => {
  assert.deepEqual(
    REQUIRED.filter((c) => !listCountryCodes().includes(c)),
    [],
  );
  const qids: Record<string, string> = {
    US: "Q30",
    CA: "Q16",
    GB: "Q145",
    AU: "Q408",
    DE: "Q183",
    FR: "Q142",
    NL: "Q55",
    IT: "Q38",
    FI: "Q33",
    NZ: "Q664",
  };
  for (const [code, qid] of Object.entries(qids)) assert.equal(COUNTRIES[code].qid, qid);
});

test("every country entry is well formed", () => {
  for (const c of Object.values(COUNTRIES)) {
    assert.match(c.code, /^[A-Z]{2}$/);
    assert.match(c.qid, /^Q\d+$/);
    assert.ok(c.timezones.length > 0, `${c.code} timezones`);
    assert.ok(c.geofabrikPath.length > 0, `${c.code} geofabrik path`);
    assert.ok(c.grid.length >= 4, `${c.code} grid size`);
    const labels = new Set<string>();
    for (const a of c.grid) {
      assert.ok(Math.abs(a.lat) <= 90 && Math.abs(a.lon) <= 180, `${c.code} ${a.label} range`);
      assert.ok(!labels.has(a.label), `${c.code} duplicate label ${a.label}`);
      labels.add(a.label);
      if (c.code !== "US") {
        assert.match(a.qid ?? "", /^Q\d+$/, `${c.code} ${a.label} qid`);
        assert.ok(a.tz && c.timezones.includes(a.tz), `${c.code} ${a.label} tz ${a.tz}`);
      }
    }
  }
});

test("--country defaults to US and is case-insensitive", () => {
  assert.equal(parseCountryArg([]).code, "US");
  assert.equal(parseCountryArg(["--dry-run"]).code, "US");
  assert.equal(parseCountryArg(["--country=GB"]).code, "GB");
  assert.equal(parseCountryArg(["--country=ca", "--dry-run"]).code, "CA");
  assert.throws(() => parseCountryArg(["--country=ZZ"]), /Unknown country "ZZ"/);
  assert.throws(() => getCountry(""), /Supported: US, CA/);
});

test("--dry-run flag detection", () => {
  assert.equal(hasFlag(["--country=GB", "--dry-run"], "--dry-run"), true);
  assert.equal(hasFlag(["--country=GB"], "--dry-run"), false);
});

test("history query is built per country with that country's QID and the anchor point", () => {
  const gb = getCountry("GB");
  const anchor = getHistoryCenters(gb)[0];
  const q = buildHistoryQuery(gb, anchor);
  assert.match(q, /wdt:P17 wd:Q145 ;/);
  assert.ok(!q.includes("wd:Q30"));
  assert.ok(q.includes(`Point(${anchor.lon} ${anchor.lat})`));
  assert.match(q, /wd:Q32815 wd:Q1370598/);
  assert.match(q, /LIMIT 100/);
  assert.match(buildHistoryQuery(getCountry("NZ"), getHistoryCenters(getCountry("NZ"))[0]), /wd:Q664/);
});

test("US history query is unchanged: Q30 and the original four sample cities", () => {
  const us = getCountry("US");
  const centers = getHistoryCenters(us);
  assert.deepEqual(
    centers.map((c) => [c.label, c.region]),
    [
      ["Detroit MI", "MI"],
      ["Chicago IL", "IL"],
      ["Houston TX", "TX"],
      ["San Jose CA", "CA"],
    ],
  );
  assert.match(buildHistoryQuery(us, centers[0]), /wdt:P17 wd:Q30 ;/);
  assert.ok(buildHistoryQuery(us, centers[0]).includes('Point(-83.05 42.33)'));
});

test("community query uses the country QID and the type list", () => {
  const fr = getCountry("FR");
  const q = buildCommunityQuery(fr, getCommunityCenters(fr)[0], ["Q33506", "Q7075"]);
  assert.match(q, /wdt:P17 wd:Q142 ;/);
  assert.match(q, /VALUES \?type \{ wd:Q33506 wd:Q7075 \}/);
  assert.match(q, /LIMIT 250/);
});

test("US community grid keeps its 18 original anchors", () => {
  const grid = getCommunityCenters(getCountry("US"));
  assert.equal(grid.length, 18);
  assert.deepEqual([grid[0].lat, grid[0].lon], [42.34, -83.06]);
  assert.deepEqual([grid[17].lat, grid[17].lon], [25.76, -80.19]);
});

test("grids for non-US countries are the anchor cities for both imports", () => {
  for (const code of REQUIRED.filter((c) => c !== "US")) {
    const c = getCountry(code);
    assert.equal(getHistoryCenters(c), c.grid);
    assert.equal(getCommunityCenters(c), c.grid);
  }
});

test("row timezone comes from the nearest anchor city", () => {
  assert.equal(nearestAnchorTimezone(getCountry("CA"), 49.28, -123.12), "America/Vancouver");
  assert.equal(nearestAnchorTimezone(getCountry("CA"), 43.65, -79.38), "America/Toronto");
  assert.equal(nearestAnchorTimezone(getCountry("AU"), -31.95, 115.86), "Australia/Perth");
  assert.equal(nearestAnchorTimezone(getCountry("GB"), 52.0, -1.0), "Europe/London");
  assert.equal(nearestAnchorTimezone(getCountry("NZ"), -36.85, 174.76), "Pacific/Auckland");
});

test("OSM source is a Geofabrik country extract, never Overpass", () => {
  assert.equal(
    geofabrikCountryUrl(getCountry("GB")),
    "https://download.geofabrik.de/europe/great-britain-latest.osm.pbf",
  );
  assert.equal(
    geofabrikCountryUrl(getCountry("CA")),
    "https://download.geofabrik.de/north-america/canada-latest.osm.pbf",
  );
  for (const c of Object.values(COUNTRIES)) {
    assert.ok(geofabrikCountryUrl(c).startsWith("https://download.geofabrik.de/"));
  }
});
