// Run with: pnpm --filter @workspace/american-ramadan run test
import assert from "node:assert/strict";
import test from "node:test";
import { toLocalInput, localToUtc } from "./venue-time.ts";

test("a London 4 pm start edits as 4 pm, whatever the browser's zone", () => {
  assert.equal(toLocalInput("2027-02-24T16:00:00.000Z", "Europe/London"), "2027-02-24T16:00");
  assert.equal(localToUtc("2027-02-24T16:00", "Europe/London").toISOString(), "2027-02-24T16:00:00.000Z");
});

test("venue-local times round-trip across zones and daylight time", () => {
  for (const [local, tz, utc] of [
    ["2027-02-10T18:30", "America/Detroit", "2027-02-10T23:30:00.000Z"],
    ["2027-03-20T19:00", "America/Detroit", "2027-03-20T23:00:00.000Z"],
    ["2027-02-15T18:45", "Australia/Sydney", "2027-02-15T07:45:00.000Z"],
    ["2027-02-15T18:00", "Asia/Kolkata", "2027-02-15T12:30:00.000Z"],
  ]) {
    assert.equal(localToUtc(local, tz).toISOString(), utc);
    assert.equal(toLocalInput(utc, tz), local);
  }
});

test("bad input gives nothing rather than a guess", () => {
  assert.equal(toLocalInput("", "Europe/London"), "");
  assert.equal(toLocalInput("not a date", "Europe/London"), "");
  assert.equal(localToUtc("tomorrow", "Europe/London"), null);
});
