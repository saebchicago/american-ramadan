// Run with: pnpm --filter @workspace/american-ramadan run test
import assert from "node:assert/strict";
import test from "node:test";
import { parseRange } from "./range.mjs";

test("byte ranges for video playback are parsed against the file size", () => {
  assert.equal(parseRange(undefined, 100), null);
  assert.equal(parseRange("items=0-1", 100), null);
  assert.deepEqual(parseRange("bytes=0-1", 100), { start: 0, end: 1 });
  assert.deepEqual(parseRange("bytes=0-", 100), { start: 0, end: 99 });
  assert.deepEqual(parseRange("bytes=90-500", 100), { start: 90, end: 99 });
  assert.deepEqual(parseRange("bytes=-10", 100), { start: 90, end: 99 });
  assert.equal(parseRange("bytes=100-", 100), "invalid");
  assert.equal(parseRange("bytes=5-2", 100), "invalid");
  assert.equal(parseRange("bytes=-0", 100), "invalid");
});
