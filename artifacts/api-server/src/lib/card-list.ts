export type DistanceCard = {
  card: { startsAt: Date | string };
  distanceMiles: number | null;
};

export function hasHelpNote(value: string | null | undefined): boolean {
  return Boolean(value?.trim());
}

export function sortCardResults<T extends DistanceCard>(entries: T[], helpNeeded: boolean): T[] {
  return [...entries].sort((a, b) => {
    if (helpNeeded) {
      return new Date(a.card.startsAt).getTime() - new Date(b.card.startsAt).getTime();
    }
    if (a.distanceMiles !== null && b.distanceMiles !== null) {
      return a.distanceMiles - b.distanceMiles;
    }
    return new Date(a.card.startsAt).getTime() - new Date(b.card.startsAt).getTime();
  });
}
