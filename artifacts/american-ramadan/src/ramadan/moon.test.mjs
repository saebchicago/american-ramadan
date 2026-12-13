// Run with: pnpm --filter @workspace/american-ramadan run test
import assert from "node:assert/strict";
import test from "node:test";
import { moonPhase } from "./moon.ts";

test("the modeled phase lands on published new and full moons within a day", () => {
  for (const [iso, phase] of [
    ["2026-12-09T00:52Z", "new"],
    ["2026-12-24T01:28Z", "full"],
    ["2027-02-06T15:56Z", "new"],
    ["2027-02-20T23:23Z", "full"],
  ]) {
    const m = moonPhase(new Date(iso));
    assert.equal(m.phase, phase, iso);
    assert.ok(phase === "new" ? m.lit < 0.02 : m.lit > 0.98, iso);
  }
});

test("a few days after new moon is a waxing crescent; a few before is waning", () => {
  const after = moonPhase(new Date("2026-12-13T03:00Z"));
  assert.deepEqual([after.phase, after.waxing], ["waxingCrescent", true]);
  assert.ok(after.lit > 0.05 && after.lit < 0.3);
  const before = moonPhase(new Date("2027-02-02T12:00Z"));
  assert.deepEqual([before.phase, before.waxing], ["waningCrescent", false]);
});

test("fraction and lit stay in range for any date", () => {
  for (const iso of ["1990-01-01T00:00Z", "2000-01-06T18:14Z", "2040-06-15T12:00Z"]) {
    const m = moonPhase(new Date(iso));
    assert.ok(m.fraction >= 0 && m.fraction < 1 && m.lit >= 0 && m.lit <= 1, iso);
  }
});
