import assert from "node:assert/strict";
import test from "node:test";
import {
  capturePopupSelection,
  popupFocusForGroup,
  positionForRecord,
  shouldClearPopupSelection,
} from "./map-selection.ts";

test("selected record id survives an open popup marker rebuild", () => {
  const previous = { recordId: "open-iftar-london", expandedRecordId: "open-iftar-london" };
  const captured = capturePopupSelection(true, "cluster-lead", "open-iftar-london", previous);

  assert.deepEqual(captured, previous);
  assert.equal(
    popupFocusForGroup(captured, ["cluster-lead", "open-iftar-london"]),
    "open-iftar-london",
  );
});

test("selected record navigation uses its own coordinates instead of the marker centroid", () => {
  const records = [
    { id: "cluster-lead", lat: 51.5, lon: -0.1 },
    { id: "open-iftar-london", lat: 51.52205, lon: -0.129 },
  ];

  assert.deepEqual(
    positionForRecord("open-iftar-london", records, [51.51, -0.11]),
    [51.52205, -0.129],
  );
  assert.deepEqual(positionForRecord("hidden-record", records, [51.52, -0.13]), [51.52, -0.13]);
});

test("zoom redraw restores the expanded record and does not invent an expansion", () => {
  const expanded = capturePopupSelection(true, "cluster-lead", "record-b", null);
  const collapsed = capturePopupSelection(true, "cluster-lead", null, expanded);

  assert.equal(popupFocusForGroup(expanded, ["cluster-lead", "record-b"]), "record-b");
  assert.equal(popupFocusForGroup(collapsed, ["cluster-lead", "record-b"]), undefined);
  assert.equal(popupFocusForGroup(expanded, ["cluster-lead"]), undefined);
});

test("popup close clears selection only outside marker rebuilds", () => {
  assert.equal(shouldClearPopupSelection(true), false);
  assert.equal(shouldClearPopupSelection(false), true);
});
