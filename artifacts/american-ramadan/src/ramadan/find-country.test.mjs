// Run with: pnpm --filter @workspace/american-ramadan run test
import assert from "node:assert/strict";
import test from "node:test";
import { countryForCity, classifyFindQuery, parseFindCountry, readFindCountry, readFindSearch, saveFindCountry, FIND_COUNTRY_KEY } from "./find-country.ts";

test("US keeps the original ZIP and city behavior", () => {
  assert.deepEqual(classifyFindQuery("60602", "US"), { kind: "zip", zip: "60602" });
  assert.deepEqual(classifyFindQuery(" Chicago ", "US"), { kind: "city", city: "Chicago" });
  assert.deepEqual(classifyFindQuery("2000", "US"), { kind: "city", city: "2000" });
  assert.deepEqual(classifyFindQuery("  ", "US"), { kind: "none" });
});

test("a bare 4 digit code is sent to geocode with the country hint", () => {
  const au = classifyFindQuery("2000", "AU");
  assert.equal(au.kind, "geocode");
  assert.equal(au.url, "/api/geocode?address=2000&country=AU");
  assert.equal(classifyFindQuery("0600", "NZ").url, "/api/geocode?address=0600&country=NZ");
  assert.equal(classifyFindQuery("SW1A 1AA", "GB").url, "/api/geocode?address=SW1A+1AA&country=GB");
});

test("London searches use the Great Britain geocoder and explicit US searches keep US city handling", () => {
  const london = classifyFindQuery("London", "GB");
  assert.equal(london.kind, "geocode");
  assert.equal(london.url, "/api/geocode?address=London&country=GB");
  assert.deepEqual(classifyFindQuery("London", "US"), { kind: "city", city: "London" });
});

test("country choice is validated and remembered", () => {
  assert.equal(parseFindCountry("au"), "AU");
  assert.equal(parseFindCountry("FR"), "US");
  assert.equal(parseFindCountry(null), "US");
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) };
  assert.equal(readFindCountry(storage), "US");
  saveFindCountry("NZ", storage);
  assert.equal(mem.get(FIND_COUNTRY_KEY), "NZ");
  assert.equal(readFindCountry(storage), "NZ");
});

test("sample cities override stale preferences without guessing other cities", () => {
  assert.equal(countryForCity("London", "US"), "GB");
  assert.equal(countryForCity("Chicago, IL", "GB"), "US");
  assert.equal(countryForCity("London, Ontario", "CA"), "CA");
});

test("shared London links select Great Britain while other links keep the saved or US default", () => {
  const memory = new Map();
  const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => void memory.set(key, value) };
  assert.deepEqual(readFindSearch("?city=London", storage), { city: "London", country: "GB" });
  assert.deepEqual(readFindSearch("?city=London&country=US", storage), { city: "London", country: "US" });
  assert.deepEqual(readFindSearch("?city=Seattle", storage), { city: "Seattle", country: "US" });
  saveFindCountry("CA", storage);
  assert.deepEqual(readFindSearch("?city=Seattle", storage), { city: "Seattle", country: "CA" });
  assert.deepEqual(readFindSearch("", storage), { city: "", country: "CA" });
  const emptyStorage = { getItem: () => null, setItem: () => undefined };
  assert.deepEqual(readFindSearch("", emptyStorage), { city: "", country: "US" });
});
