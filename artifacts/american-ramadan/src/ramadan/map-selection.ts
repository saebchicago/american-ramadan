export type MapPosition = readonly [number, number];

export type PopupSelection = {
  recordId: string;
  expandedRecordId?: string;
};

export type PositionedRecord = {
  id: string;
  lat: number;
  lon: number;
};

export function capturePopupSelection(
  popupOpen: boolean,
  fallbackRecordId: string | null,
  expandedRecordId: string | null,
  previous: PopupSelection | null,
): PopupSelection | null {
  if (!popupOpen) return previous;

  const recordId = expandedRecordId ?? fallbackRecordId ?? previous?.recordId;
  if (!recordId) return null;

  return {
    recordId,
    ...(expandedRecordId ? { expandedRecordId } : {}),
  };
}

export function popupFocusForGroup(
  selection: PopupSelection | null,
  recordIds: readonly string[],
): string | undefined {
  if (!selection?.expandedRecordId) return undefined;
  return recordIds.includes(selection.expandedRecordId)
    ? selection.expandedRecordId
    : undefined;
}

export function shouldClearPopupSelection(rebuildingMarkers: boolean): boolean {
  return !rebuildingMarkers;
}

export function positionForRecord(
  recordId: string,
  records: Iterable<PositionedRecord>,
  fallback: MapPosition | null = null,
): MapPosition | null {
  for (const record of records) {
    if (record.id === recordId) return [record.lat, record.lon];
  }
  return fallback;
}
