export type HeritageMapPlace = {
  id: string;
  kind: string;
  designation?: string | null;
  source_name?: string;
};

export function isHeritageMapPlace(place: HeritageMapPlace): boolean {
  const kind = place.kind.toLowerCase().replace(/[_:]+/g, " ");
  const designation = (place.designation ?? "").toLowerCase();
  const sourceName = (place.source_name ?? "").toLowerCase();
  const sourceId = place.id.split(":", 1)[0]?.toLowerCase();
  const fromNationalRegister = sourceId === "nrhp" || sourceId === "nps" ||
    sourceName.includes("national register");
  const hasHeritageDesignation =
    /\b(nrhp|national register|historic|heritage|landmark)\b/.test(designation);

  if (/\bpark\b/.test(kind)) {
    return fromNationalRegister || hasHeritageDesignation;
  }

  return fromNationalRegister ||
    hasHeritageDesignation ||
    /\b(historic|heritage|museum|monument|memorial)\b/.test(kind);
}
