import crypto from "crypto";
import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, authTokensTable, hostUsersTable, hostsTable } from "@workspace/db";
import { logger } from "./logger";

export const SESSION_COOKIE_NAME = "ar_session";
const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const MAGIC_LINK_TTL_MS = 30 * 60 * 1000;

export interface MagicLinkMailer {
  sendMagicLink(email: string, verifyUrl: string): Promise<{ delivered: boolean; note: string }>;
}

class LoggingMailer implements MagicLinkMailer {
  async sendMagicLink(email: string, _verifyUrl: string) {
    logger.info({ email }, "Magic-link email requested via mailer interface (no SMTP configured)");
    return {
      delivered: false,
      note: "Magic-link email delivery is ready for an SMTP provider. Use email and password to sign in now.",
    };
  }
}

export const mailer: MagicLinkMailer = new LoggingMailer();

export function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function generateToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(hostUserId: string, res: Response): Promise<string> {
  const rawToken = generateToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(authTokensTable).values({
    hostUserId,
    tokenHash,
    kind: "session",
    expiresAt,
  });

  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/",
  });

  return rawToken;
}

export async function createMagicLinkToken(hostUserId: string): Promise<string> {
  const rawToken = generateToken(24);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS);

  await db.insert(authTokensTable).values({
    hostUserId,
    tokenHash,
    kind: "magic_link",
    expiresAt,
  });

  return rawToken;
}

export async function clearSession(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (rawToken && typeof rawToken === "string") {
    await db
      .delete(authTokensTable)
      .where(and(eq(authTokensTable.tokenHash, hashToken(rawToken)), eq(authTokensTable.kind, "session")));
  }
  res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
}

export interface SessionUser {
  id: string;
  email: string;
  role: "host" | "admin";
  hostId: string;
  hostName: string;
  hostSlug: string;
  isDemo: boolean;
}

export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (!rawToken || typeof rawToken !== "string") return null;

  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const rows = await db
    .select({
      userId: hostUsersTable.id,
      email: hostUsersTable.email,
      role: hostUsersTable.role,
      hostId: hostsTable.id,
      hostName: hostsTable.name,
      hostSlug: hostsTable.slug,
      isDemo: hostUsersTable.isDemo,
    })
    .from(authTokensTable)
    .innerJoin(hostUsersTable, eq(authTokensTable.hostUserId, hostUsersTable.id))
    .innerJoin(hostsTable, eq(hostUsersTable.hostId, hostsTable.id))
    .where(
      and(
        eq(authTokensTable.tokenHash, tokenHash),
        eq(authTokensTable.kind, "session"),
        gt(authTokensTable.expiresAt, now),
        isNull(authTokensTable.usedAt),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.userId,
    email: row.email,
    role: row.role === "admin" ? "admin" : "host",
    hostId: row.hostId,
    hostName: row.hostName,
    hostSlug: row.hostSlug,
    isDemo: row.isDemo,
  };
}
