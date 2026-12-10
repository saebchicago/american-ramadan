/**
 * Display name for a place_items source. Driven by the row's source so rows
 * imported for other countries (wikidata) never read as US datasets.
 */
export function placeSourceName(source: string): string {
  switch (source) {
    case "nrhp":
    case "nps":
      return "National Register (NPS)";
    case "wikidata":
      return "Wikidata";
    case "gnis":
      return "USGS GNIS";
    default:
      return source;
  }
}
