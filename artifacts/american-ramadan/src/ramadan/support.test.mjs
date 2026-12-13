// Run with: pnpm --filter @workspace/american-ramadan run test
import assert from "node:assert/strict";
import test from "node:test";
import { GATHERING_SUPPORT, supportFor } from "./support.ts";
import { readFindHelp } from "./find-country.ts";

const SLUG = "2027-salam-sacramento-weekend-community-iftar";
const NOW = new Date("2026-12-13T12:00:00Z");
const card = (over = {}) => ({ slug: SLUG, trustStatus: "public_source", isDemo: false, ...over });

test("every manifest link is HTTPS on the cited organizer's own site", () => {
  for (const [slug, entry] of Object.entries(GATHERING_SUPPORT)) {
    const host = new URL(entry.sourceUrl).hostname;
    assert.ok(entry.opportunities.length > 0, slug);
    for (const o of entry.opportunities) {
      const u = new URL(o.url);
      assert.equal(u.protocol, "https:", o.url);
      assert.equal(u.hostname, host, o.url);
      assert.doesNotMatch(`${o.label} ${o.description} ${o.cta}`, /[\u2013\u2014]|tax|zakat|verified|certified/i);
    }
  }
});

test("a current announcement gets its volunteer and sponsorship links", () => {
  const s = supportFor(card(), NOW);
  assert.deepEqual(s.opportunities.map((o) => o.type), ["volunteer", "sponsor_iftar"]);
  assert.ok(s.opportunities.every((o) => o.opensOn));
});

test("a host-confirmed card keeps them; a card with no entry gets none", () => {
  assert.ok(supportFor(card({ trustStatus: "host_confirmed" }), NOW));
  assert.equal(supportFor(card({ slug: "2027-some-other-gathering" }), NOW), null);
  assert.equal(supportFor(card({ slug: "constructor" }), NOW), null);
});

test("sample, past, cancelled and draft cards never get support links", () => {
  assert.equal(supportFor(card({ isDemo: true }), NOW), null);
  for (const trustStatus of ["sample", "previous_ramadan", "cancelled_expired", "draft", undefined]) {
    assert.equal(supportFor(card({ trustStatus }), NOW), null, String(trustStatus));
  }
});

test("links expire after the Ramadan year they were published for", () => {
  assert.ok(supportFor(card(), new Date("2027-03-01T00:00:00Z")));
  assert.equal(supportFor(card(), new Date("2028-01-01T00:00:00Z")), null);
});

test("an invalid or off-site destination is dropped, and an entry with none left is omitted", () => {
  const base = GATHERING_SUPPORT[SLUG];
  const good = base.opportunities[0];
  const bad = ["http://salamcenter.org/x", "https://example.com/give", "javascript:alert(1)", "not a url", "https://user:pw@salamcenter.org/", "https://salamcenter.org:8443/x"];
  const mixed = { [SLUG]: { ...base, opportunities: [good, ...bad.map((url) => ({ ...good, url }))] } };
  assert.equal(supportFor(card(), NOW, mixed).opportunities.length, 1);
  const none = { [SLUG]: { ...base, opportunities: bad.map((url) => ({ ...good, url })) } };
  assert.equal(supportFor(card(), NOW, none), null);
});

test("?help=1 turns the Ways to help filter on, alongside a city or country", () => {
  assert.equal(readFindHelp("?help=1"), true);
  assert.equal(readFindHelp("?city=Sacramento&country=US&help=1"), true);
  assert.equal(readFindHelp("?help=true"), false);
  assert.equal(readFindHelp(""), false);
});

test("organizer programs stay distinct from an invitation to work this dinner", () => {
  for (const [slug, limit] of [
    ["2027-icf-interfaith-iftar-frisco", /no year or specific dinner/],
    ["2027-temple-emanu-el-annual-interfaith-iftar-nyc", /separate from the iftar/],
    ["2027-ca-irc-grand-iftar-winnipeg-centro-caboto", /does not reserve a shift/],
  ]) {
    const s = supportFor(card({ slug }), NOW);
    assert.equal(s.opportunities.length, 1);
    assert.equal(s.opportunities[0].type, "volunteer");
    assert.match(s.opportunities[0].description, limit);
    assert.equal(supportFor(card({ slug, trustStatus: "previous_ramadan" }), NOW), null);
  }
});
