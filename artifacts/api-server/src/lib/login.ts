import crypto from "crypto";
import { and, desc, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { db, authTokensTable, hostsTable, hostUsersTable, loginCodesTable } from "@workspace/db";
import { slugify } from "./trust";
import { logger } from "./logger";

export const CODE_TTL_MS = 10 * 60 * 1000;
export const GOOGLE_PENDING_TTL_MS = 30 * 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;
export const MAX_CODES_PER_EMAIL_WINDOW = 5;
const CODE_WINDOW_MS = 15 * 60 * 1000;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Six digits, uniformly random, leading zeros kept. */
export function generateCode(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/** Codes are hashed with the email so the same code for two people never shares a hash. */
export function hashCode(email: string, code: string): string {
  return crypto.createHash("sha256").update(`${normalizeEmail(email)}:${code}`).digest("hex");
}

export function codesMatch(email: string, code: string, storedHash: string): boolean {
  const a = Buffer.from(hashCode(email, code), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function isSixDigits(code: unknown): code is string {
  return typeof code === "string" && /^\d{6}$/.test(code);
}

// ---------- Email delivery ----------

export interface CodeMailer {
  configured: boolean;
  sendCode(email: string, code: string): Promise<boolean>;
}

/** Resend over plain HTTPS when RESEND_API_KEY and MAIL_FROM are set; otherwise the code goes to the server log. */
export function createCodeMailer(env: NodeJS.ProcessEnv = process.env): CodeMailer {
  const key = env.RESEND_API_KEY;
  const from = env.MAIL_FROM;
  if (key && from) {
    return {
      configured: true,
      async sendCode(email, code) {
        try {
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from,
              to: [email],
              subject: `${code} is your Ramadan Map sign-in code`,
              text: `Your sign-in code is ${code}.\n\nIt works for 10 minutes. If you did not ask for it, you can ignore this email.`,
            }),
          });
          if (!res.ok) logger.warn({ status: res.status }, "Sign-in code email was not accepted by Resend");
          return res.ok;
        } catch (err) {
          logger.warn({ err: String(err) }, "Sign-in code email could not reach Resend");
          return false;
        }
      },
    };
  }
  return {
    configured: false,
    async sendCode(email, code) {
      if (env.NODE_ENV !== "production") logger.info({ email, code }, "Sign-in code (no email provider configured)");
      else logger.warn({ email }, "Sign-in code requested but no email provider is configured");
      return false;
    },
  };
}

export const codeMailer = createCodeMailer();

// ---------- Codes ----------

/** Returns the code to send, or null when this email has asked too often. Older unused codes stop working. */
export async function issueEmailCode(email: string): Promise<string | null> {
  const since = new Date(Date.now() - CODE_WINDOW_MS);
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(loginCodesTable)
    .where(and(eq(loginCodesTable.email, email), eq(loginCodesTable.kind, "email_code"), gt(loginCodesTable.createdAt, since)));
  if (n >= MAX_CODES_PER_EMAIL_WINDOW) return null;

  const now = new Date();
  await db
    .update(loginCodesTable)
    .set({ usedAt: now })
    .where(and(eq(loginCodesTable.email, email), eq(loginCodesTable.kind, "email_code"), isNull(loginCodesTable.usedAt)));

  const code = generateCode();
  await db.insert(loginCodesTable).values({
    email,
    kind: "email_code",
    codeHash: hashCode(email, code),
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  });
  return code;
}

export type CodeCheck = { ok: true; id: string } | { ok: false; reason: "expired" | "wrong" | "locked" };

/** Checks a code without using it up, so a first-time host can add an organization name and resend it. */
export async function checkEmailCode(email: string, code: string): Promise<CodeCheck> {
  const [row] = await db
    .select()
    .from(loginCodesTable)
    .where(
      and(
        eq(loginCodesTable.email, email),
        eq(loginCodesTable.kind, "email_code"),
        isNull(loginCodesTable.usedAt),
        gt(loginCodesTable.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(loginCodesTable.createdAt))
    .limit(1);
  if (!row) return { ok: false, reason: "expired" };
  // Claim one attempt in the database before comparing, so parallel guesses cannot exceed the limit.
  const [claimed] = await db
    .update(loginCodesTable)
    .set({ attempts: sql`${loginCodesTable.attempts} + 1` })
    .where(and(eq(loginCodesTable.id, row.id), lt(loginCodesTable.attempts, MAX_CODE_ATTEMPTS)))
    .returning({ attempts: loginCodesTable.attempts });
  if (!claimed) return { ok: false, reason: "locked" };
  if (!codesMatch(email, code, row.codeHash)) {
    return { ok: false, reason: claimed.attempts >= MAX_CODE_ATTEMPTS ? "locked" : "wrong" };
  }
  // A correct code does not use up an attempt: it may be checked again with the organization name.
  await db.update(loginCodesTable).set({ attempts: sql`${loginCodesTable.attempts} - 1` }).where(eq(loginCodesTable.id, row.id));
  return { ok: true, id: row.id };
}

export async function markCodeUsed(id: string): Promise<void> {
  await db.update(loginCodesTable).set({ usedAt: new Date() }).where(eq(loginCodesTable.id, id));
}

// ---------- Accounts ----------

export async function findUserByEmail(email: string) {
  const [row] = await db
    .select({ user: hostUsersTable, host: hostsTable })
    .from(hostUsersTable)
    .innerJoin(hostsTable, eq(hostUsersTable.hostId, hostsTable.id))
    .where(eq(hostUsersTable.email, email))
    .limit(1);
  return row ?? null;
}

/**
 * Records that the person controls this email, and signs them in as its owner.
 * A password account registered without that proof may have been set up by someone else,
 * so the first proof clears the password and ends every earlier session.
 */
export async function claimVerifiedEmail(user: { id: string; emailVerifiedAt: Date | null; passwordHash: string | null }): Promise<void> {
  const now = new Date();
  if (user.emailVerifiedAt) {
    await db.update(hostUsersTable).set({ lastLoginAt: now }).where(eq(hostUsersTable.id, user.id));
    return;
  }
  const hadPassword = user.passwordHash !== null;
  await db
    .update(hostUsersTable)
    .set({ emailVerifiedAt: now, lastLoginAt: now, ...(hadPassword ? { passwordHash: null } : {}) })
    .where(eq(hostUsersTable.id, user.id));
  if (hadPassword) {
    await db.delete(authTokensTable).where(eq(authTokensTable.hostUserId, user.id));
    logger.info("Unverified password cleared on first email proof");
  }
}

export async function createHostAccount(email: string, organizationName: string, passwordHash: string | null) {
  const orgName = organizationName.trim().slice(0, 120);
  const [host] = await db
    .insert(hostsTable)
    .values({
      name: orgName,
      slug: `${slugify(orgName)}-${Math.random().toString(36).slice(2, 6)}`,
      country: "US",
      locale: "en-US",
      timezone: "America/Detroit",
    })
    .returning();
  const [user] = await db
    .insert(hostUsersTable)
    .values({ hostId: host.id, email, passwordHash, role: "host", lastLoginAt: new Date(), emailVerifiedAt: passwordHash === null ? new Date() : null })
    .returning();
  return { user, host };
}

export function authUserJson(user: { id: string; email: string; role: string; isDemo: boolean }, host: { id: string; name: string; slug: string }) {
  return {
    id: user.id,
    email: user.email,
    role: user.role === "admin" ? ("admin" as const) : ("host" as const),
    hostId: host.id,
    hostName: host.name,
    hostSlug: host.slug,
    isDemo: user.isDemo,
  };
}

// ---------- Google ----------

export function googleConfig(env: NodeJS.ProcessEnv = process.env) {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  const base = (env.PUBLIC_APP_URL ?? "").replace(/\/$/, "");
  const redirectUri = env.GOOGLE_REDIRECT_URI || (base ? `${base}/api/auth/google/callback` : "");
  return clientId && clientSecret && redirectUri ? { clientId, clientSecret, redirectUri } : null;
}

export function googleAuthUrl(cfg: { clientId: string; redirectUri: string }, state: string): string {
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("redirect_uri", cfg.redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid email");
  u.searchParams.set("state", state);
  u.searchParams.set("prompt", "select_account");
  return u.toString();
}

/**
 * Exchanges the authorization code at Google's token endpoint over TLS and reads the ID token it returns.
 * Google's OpenID Connect guide allows skipping signature checks for a token received directly from that
 * endpoint; audience, issuer, expiry and email_verified are still checked.
 */
export async function googleEmailFromCode(cfg: { clientId: string; clientSecret: string; redirectUri: string }, code: string): Promise<string | null> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      redirect_uri: cfg.redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { id_token?: string };
  return emailFromIdToken(body.id_token, cfg.clientId);
}

export function emailFromIdToken(idToken: string | undefined, clientId: string, nowSec = Math.floor(Date.now() / 1000)): string | null {
  if (!idToken) return null;
  const parts = idToken.split(".");
  if (parts.length !== 3) return null;
  let claims: { aud?: string; iss?: string; exp?: number; email?: string; email_verified?: boolean | string };
  try {
    claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    return null;
  }
  const issOk = claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
  const verified = claims.email_verified === true || claims.email_verified === "true";
  if (claims.aud !== clientId || !issOk || !claims.exp || claims.exp < nowSec || !verified || !claims.email) return null;
  return normalizeEmail(claims.email);
}

/** A first-time Google user still needs an organization name; this holds their verified email for 30 minutes. */
export async function createGooglePending(email: string): Promise<string> {
  const raw = crypto.randomBytes(24).toString("hex");
  await db.insert(loginCodesTable).values({
    email,
    kind: "google_pending",
    codeHash: crypto.createHash("sha256").update(raw).digest("hex"),
    expiresAt: new Date(Date.now() + GOOGLE_PENDING_TTL_MS),
  });
  return raw;
}

export async function takeGooglePending(raw: string): Promise<string | null> {
  const hash = crypto.createHash("sha256").update(raw).digest("hex");
  const [row] = await db
    .select()
    .from(loginCodesTable)
    .where(
      and(
        eq(loginCodesTable.codeHash, hash),
        eq(loginCodesTable.kind, "google_pending"),
        isNull(loginCodesTable.usedAt),
        gt(loginCodesTable.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!row) return null;
  await markCodeUsed(row.id);
  return row.email;
}

export async function peekGooglePending(raw: string): Promise<string | null> {
  const hash = crypto.createHash("sha256").update(raw).digest("hex");
  const [row] = await db
    .select({ email: loginCodesTable.email })
    .from(loginCodesTable)
    .where(
      and(
        eq(loginCodesTable.codeHash, hash),
        eq(loginCodesTable.kind, "google_pending"),
        isNull(loginCodesTable.usedAt),
        gt(loginCodesTable.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return row?.email ?? null;
}
