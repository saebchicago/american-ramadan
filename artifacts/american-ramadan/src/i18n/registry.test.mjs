// Run with: pnpm --filter @workspace/american-ramadan run test
import assert from "node:assert/strict";
import test from "node:test";
import { en } from "./en.ts";
import { PACKS, buildStrings, deepMerge, isPersistable, publicLocales, resolveLocale } from "./registry.ts";

const approvedFake = {
  meta: { locale: "xx", label: "Fake", dir: "ltr", status: "approved", reviewedBy: "A. Reviewer", reviewedAt: "2027-01-01" },
  strings: { nav: { map: "Mapa-xx" } },
};
const pendingFake = { meta: { ...approvedFake.meta, locale: "yy", status: "review_pending" }, strings: {} };

test("shipped packs are all review_pending, so the switcher lists English only", () => {
  assert.deepEqual(Object.keys(PACKS).sort(), ["ar", "es", "ur"]);
  for (const p of Object.values(PACKS)) {
    assert.equal(p.meta.status, "review_pending");
    assert.equal(p.meta.reviewedBy, null);
    assert.equal(p.meta.reviewedAt, null);
  }
  assert.deepEqual(publicLocales().map((m) => m.locale), ["en"]);
  assert.equal(PACKS.ar.meta.dir, "rtl");
  assert.equal(PACKS.ur.meta.dir, "rtl");
  assert.equal(PACKS.es.meta.dir, "ltr");
});

test("gate: switcher lists English plus approved packs only", () => {
  const packs = { xx: approvedFake, yy: pendingFake };
  assert.deepEqual(publicLocales(packs).map((m) => m.locale), ["en", "xx"]);
});

test("locale order: ?lang, then saved choice, then English", () => {
  const packs = { xx: approvedFake, yy: pendingFake };
  assert.deepEqual(resolveLocale({ search: "?lang=yy", stored: "xx" }, packs), { locale: "yy", fromQuery: true });
  assert.deepEqual(resolveLocale({ search: "", stored: "xx" }, packs), { locale: "xx", fromQuery: false });
  assert.deepEqual(resolveLocale({ search: "?lang=zz", stored: "nope" }, packs), { locale: "en", fromQuery: false });
  assert.equal(resolveLocale({ search: "?lang=XX-US" }, packs).locale, "xx");
  assert.equal(resolveLocale({ search: "?lang=ar" }).locale, "ar");
});

test("missing keys fall back to English", () => {
  const t = buildStrings("xx", { xx: approvedFake });
  assert.equal(t.nav.map, "Mapa-xx");
  assert.equal(t.nav.find, en.nav.find);
  assert.equal(t.meta.locale, "xx");
  assert.equal(deepMerge({ a: "x" }, { a: "" }).a, "x");
  assert.equal(buildStrings("en"), en);
});

test("host confirmation status is translated in English, Spanish, Arabic, and Urdu", () => {
  assert.equal(en.trust.notConfirmedByHost, "Not confirmed by host");
  assert.equal(PACKS.es.strings.trust.notConfirmedByHost, "No confirmado por el anfitrión");
  assert.equal(PACKS.ar.strings.trust.notConfirmedByHost, "لم يؤكده المضيف");
  assert.equal(PACKS.ur.strings.trust.notConfirmedByHost, "میزبان نے تصدیق نہیں کی");
});

function walk(obj, ref, path, out) {
  for (const [k, v] of Object.entries(obj)) {
    const here = `${path}.${k}`;
    if (!(k in ref)) out.push(`unknown key ${here}`);
    else if (v && typeof v === "object" && !Array.isArray(v)) walk(v, ref[k], here, out);
    else if (typeof v !== typeof ref[k]) out.push(`type mismatch ${here}`);
    else if (typeof v === "string") {
      if (/[–—]/.test(v)) out.push(`dash in ${here}`);
      if (/\b(verified|certified|approved|safe)\b/i.test(v)) out.push(`banned word in ${here}`);
    }
  }
}

test("pack keys exist in English and follow copy rules", () => {
  for (const [code, pack] of Object.entries(PACKS)) {
    const problems = [];
    walk(pack.strings, en, code, problems);
    assert.deepEqual(problems, []);
  }
});

test("pending packs never persist and a stale saved pending pack is ignored", () => {
  const packs = { xx: approvedFake, yy: pendingFake };
  assert.equal(isPersistable("xx", packs), true);
  assert.equal(isPersistable("en", packs), true);
  assert.equal(isPersistable("yy", packs), false);
  assert.equal(isPersistable("zz", packs), false);
  assert.equal(isPersistable("ar"), false);
  // Pending pack applies only while ?lang is in the URL.
  assert.deepEqual(resolveLocale({ search: "?lang=yy" }, packs), { locale: "yy", fromQuery: true });
  assert.deepEqual(resolveLocale({ search: "", stored: "yy" }, packs), { locale: "en", fromQuery: false });
  assert.deepEqual(resolveLocale({ search: "", stored: "ar" }), { locale: "en", fromQuery: false });
});

test("draft packs cover the Learn page, trust descriptions and map themes (no English left)", () => {
  const leaves = (o, p = "") =>
    Object.entries(o ?? {}).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? leaves(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
  const pick = (o, path) => path.split(".").reduce((x, k) => x?.[k], o);
  for (const code of ["es", "ar", "ur"]) {
    const s = buildStrings(code);
    for (const section of ["learn", "trust.descriptions", "map.themes", "map.regions", "map.suggest"]) {
      const english = leaves(pick(en, section)).filter(([, v]) => typeof v === "string");
      const left = english.filter(([k, v]) => pick(pick(s, section), k) === v).map(([k]) => k);
      assert.deepEqual(left, [], `${code} ${section} still English: ${left.join(", ")}`);
    }
  }
});
