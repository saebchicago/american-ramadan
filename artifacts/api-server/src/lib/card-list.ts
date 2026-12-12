import type { Card } from "@workspace/db";
import { deriveTrustStatus } from "./trust";

export type DistanceCard = {
  card: { startsAt: Date | string };
  distanceMiles: number | null;
};

export function isCurrentCardResult(card: Card, requestedTrustStatus?: string, now = new Date()): boolean {
  const status = deriveTrustStatus(card, now);
  return status !== "cancelled_expired" || requestedTrustStatus === "cancelled_expired";
}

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
