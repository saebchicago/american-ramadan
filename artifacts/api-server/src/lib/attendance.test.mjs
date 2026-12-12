import assert from "node:assert/strict";
import test from "node:test";
import { canAttend } from "./trust.ts";

test("attendance closes at the end, including the fallback end for missing times", () => {
  const now = new Date("2026-12-12T16:00:00Z");
  const card = { status: "published", startsAt: "2026-12-12T12:00:00Z", endsAt: null };
  assert.equal(canAttend(card, now), false);
  assert.equal(canAttend(card, new Date(now.getTime() - 1)), true);
  assert.equal(canAttend({ ...card, endsAt: now }, now), false);
  assert.equal(canAttend({ ...card, endsAt: new Date(now.getTime() + 1) }, now), true);
});

test("an upcoming date cannot reopen a cancelled, draft or previous program", () => {
  const now = new Date("2026-12-12T16:00:00Z");
  const card = { status: "published", startsAt: "2027-02-12T18:00:00Z" };
  assert.equal(canAttend(card, now), true);
  assert.equal(canAttend({ ...card, status: "draft" }, now), false);
  assert.equal(canAttend({ ...card, status: "cancelled" }, now), false);
  assert.equal(canAttend({ ...card, adminTrustStatus: "previous_ramadan" }, now), false);
});
