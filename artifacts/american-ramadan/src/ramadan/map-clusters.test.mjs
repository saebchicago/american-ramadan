import assert from "node:assert/strict";
import test from "node:test";
import { groupByGrid, groupNearbyRecords } from "./map-clusters.ts";

test("nearby projected records group without dropping records", () => {
  const records = [
    { id: "a", x: 10, y: 10 },
    { id: "b", x: 22, y: 12 },
    { id: "c", x: 180, y: 10 },
    { id: "d", x: 12, y: 190 },
  ];
  const groups = groupNearbyRecords(records, (record) => [record.x, record.y], 42);
  assert.deepEqual(groups.map((group) => group.map((record) => record.id)), [["a", "b"], ["c"], ["d"]]);
  assert.deepEqual(groups.flat().map((record) => record.id).sort(), ["a", "b", "c", "d"]);
});

test("nearby points across grid cells still group", () => {
  const records = [{ id: "left", x: 41, y: 0 }, { id: "right", x: 43, y: 0 }];
  assert.equal(groupNearbyRecords(records, (record) => [record.x, record.y], 42).length, 1);
});

test("zero radius keeps separate records distinct", () => {
  const records = [{ id: "one", x: 0, y: 0 }, { id: "two", x: 0, y: 0 }];
  assert.equal(groupNearbyRecords(records, (record) => [record.x, record.y], 0).length, 2);
});

test("grid grouping never chains: a long row of close points stays many groups", () => {
  const row = Array.from({ length: 40 }, (_, i) => ({ id: i, x: i * 20, y: 5 }));
  const chained = groupNearbyRecords(row, (r) => [r.x, r.y], 42);
  assert.equal(chained.length, 1);
  const grid = groupByGrid(row, (r) => [r.x, r.y], 30);
  assert.ok(grid.length >= 20, `expected many groups, got ${grid.length}`);
  assert.equal(grid.flat().length, row.length);
  assert.ok(grid.every((g) => g.length <= 2));
});

test("grid grouping keeps every record, including ones with no screen position", () => {
  const recs = [{ id: "a", x: 1, y: 1 }, { id: "b", x: 2, y: 2 }, { id: "c", x: NaN, y: 0 }];
  const grid = groupByGrid(recs, (r) => [r.x, r.y], 30);
  assert.deepEqual(grid.map((g) => g.map((r) => r.id)), [["a", "b"], ["c"]]);
});
