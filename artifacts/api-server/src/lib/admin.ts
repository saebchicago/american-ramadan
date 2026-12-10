import type { Request, Response } from "express";
import { getSessionUser, type SessionUser } from "./auth";

/** True when the email is listed in ADMIN_EMAILS (comma-separated, case-insensitive). */
export function isAdminEmail(email: string | null | undefined, env: NodeJS.ProcessEnv = process.env): boolean {
  const target = (email ?? "").trim().toLowerCase();
  if (!target) return false;
  return (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(target);
}

/** Resolves the signed-in admin, or sends 401 (signed out) / 403 (not an admin) and returns null. */
export async function requireAdmin(req: Request, res: Response): Promise<SessionUser | null> {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Sign in required." });
    return null;
  }
  if (!isAdminEmail(user.email)) {
    res.status(403).json({ error: "Not allowed." });
    return null;
  }
  return user;
}
