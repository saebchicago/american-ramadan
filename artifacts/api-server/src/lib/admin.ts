import type { Request, Response } from "express";
import { getSessionUser, type SessionUser } from "./auth";

/** Admins are accounts with role "admin" (seeded from ADMIN_EMAIL and ADMIN_PASSWORD). */
export function isAdmin(user: Pick<SessionUser, "role"> | null | undefined): boolean {
  return user?.role === "admin";
}

/** Resolves the signed-in admin, or sends 401 (signed out) / 403 (not an admin) and returns null. */
export async function requireAdmin(req: Request, res: Response): Promise<SessionUser | null> {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return null;
  }
  if (!isAdmin(user)) {
    res.status(403).json({ error: "Not allowed." });
    return null;
  }
  return user;
}
