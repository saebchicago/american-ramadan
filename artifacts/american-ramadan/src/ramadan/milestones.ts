// Sourced history milestones shown on the map's History layer.
// Rules: every entry cites a reliable source; coordinates come from the place's
// Wikidata item; burial, archaeological, or sacred sites are pinned to the city
// center only. No entry is added without a source.

export type Milestone = {
  id: string;
  year: number;
  title: string;
  place: string;
  lat: number;
  lon: number;
  caption: string;
  whyItMatters: string | null;
  sourceUrl: string;
  sourceTitle: string;
  country: string;
  approximate: boolean;
};

export const MILESTONES: Milestone[] = [];
