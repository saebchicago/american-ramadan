import assert from "node:assert/strict";
import test from "node:test";
import { groupNearbyRecords } from "./map-clusters.ts";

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
