import { lt } from "drizzle-orm";
import { db, invitesTable, requestsTable } from "@workspace/db";
import { logger } from "./logger";

const HOUR_MS = 60 * 60 * 1000;

/**
 * Deletes guest place requests past their delete_after time and invites past their expiry.
 * Both hold personal details (guest name and contact, sender first name and note).
 */
export async function purgeExpiredGuestData(now: Date = new Date()): Promise<{ requests: number; invites: number }> {
  const requests = await db.delete(requestsTable).where(lt(requestsTable.deleteAfter, now)).returning({ id: requestsTable.id });
  const invites = await db.delete(invitesTable).where(lt(invitesTable.expiresAt, now)).returning({ id: invitesTable.id });
  return { requests: requests.length, invites: invites.length };
}

/** Runs the purge now, then every hour, for as long as the server runs. */
export function startRetentionJob(): void {
  const run = () =>
    purgeExpiredGuestData()
      .then((n) => {
        if (n.requests || n.invites) logger.info(n, "Deleted expired guest data");
      })
      .catch((err) => logger.error({ err }, "Guest data purge failed"));
  void run();
  setInterval(run, HOUR_MS).unref();
}
