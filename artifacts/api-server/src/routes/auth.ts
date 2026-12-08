import { Router, type IRouter } from "express";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, authTokensTable, hostsTable, hostUsersTable } from "@workspace/db";
import {
  RegisterHostBody,
  LoginHostBody,
  RequestMagicLinkBody,
} from "@workspace/api-zod";
import {
  clearSession,
  createMagicLinkToken,
  createSession,
  getSessionUser,
  hashPassword,
  hashToken,
  mailer,
  verifyPassword,
} from "../lib/auth";
import { slugify } from "../lib/trust";
import { isIntakeAssistEnabled } from "../lib/intake-assist";
import { authRateLimiter } from "../lib/rate-limit";

const router: IRouter = Router();

router.post("/auth/register", authRateLimiter, async (req, res) => {
  const parsed = RegisterHostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please enter a valid email, organization name, and password (8+ characters)." });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const orgName = parsed.data.organizationName.trim();

  const [existing] = await db
    .select({ id: hostUsersTable.id })
    .from(hostUsersTable)
    .where(eq(hostUsersTable.email, email))
    .limit(1);

  if (existing) {
    res.status(400).json({ error: "An account with this email already exists. Please sign in instead." });
    return;
  }

  const baseSlug = slugify(orgName);
  const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

  const [host] = await db
    .insert(hostsTable)
    .values({
      name: orgName,
      slug: uniqueSlug,
      country: "US",
      locale: "en-US",
      timezone: "America/Detroit",
    })
    .returning();

  const passwordHash = await hashPassword(parsed.data.password);
  const [user] = await db
    .insert(hostUsersTable)
    .values({
      hostId: host.id,
      email,
      passwordHash,
      role: "host",
      lastLoginAt: new Date(),
    })
    .returning();

  await createSession(user.id, res);

  res.status(201).json({
    id: user.id,
    email: user.email,
    role: user.role === "admin" ? "admin" : "host",
    hostId: host.id,
    hostName: host.name,
    hostSlug: host.slug,
    isDemo: user.isDemo,
  });
});

router.post("/auth/login", authRateLimiter, async (req, res) => {
  const parsed = LoginHostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const rows = await db
    .select({
      user: hostUsersTable,
      host: hostsTable,
    })
    .from(hostUsersTable)
    .innerJoin(hostsTable, eq(hostUsersTable.hostId, hostsTable.id))
    .where(eq(hostUsersTable.email, email))
    .limit(1);

  const row = rows[0];
  if (!row || !row.user.passwordHash) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const valid = await verifyPassword(parsed.data.password, row.user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  await db
    .update(hostUsersTable)
    .set({ lastLoginAt: new Date() })
    .where(eq(hostUsersTable.id, row.user.id));

  await createSession(row.user.id, res);

  res.json({
    id: row.user.id,
    email: row.user.email,
    role: row.user.role === "admin" ? "admin" : "host",
    hostId: row.host.id,
    hostName: row.host.name,
    hostSlug: row.host.slug,
    isDemo: row.user.isDemo,
  });
});

const MAGIC_LINK_GENERIC_MESSAGE =
  "If an account exists for that email address, a sign-in link has been prepared. If email delivery is not configured yet, please sign in with your email and password.";

router.post("/auth/magic-link", authRateLimiter, async (req, res) => {
  const parsed = RequestMagicLinkBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please provide a valid email address." });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const [user] = await db
    .select()
    .from(hostUsersTable)
    .where(eq(hostUsersTable.email, email))
    .limit(1);

  if (user) {
    const rawToken = await createMagicLinkToken(user.id);
    const verifyUrl = `${req.protocol}://${req.get("host")}/api/auth/magic-link/verify?token=${rawToken}`;
    await mailer.sendMagicLink(email, verifyUrl);
  }

  // Always return the identical response whether or not the email exists
  res.json({
    ok: true,
    message: MAGIC_LINK_GENERIC_MESSAGE,
  });
});

router.get("/auth/magic-link/verify", async (req, res) => {
  const rawToken = typeof req.query.token === "string" ? req.query.token : "";
  if (!rawToken) {
    res.status(400).json({ error: "Missing verification token." });
    return;
  }

  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const [tokenRow] = await db
    .select()
    .from(authTokensTable)
    .where(
      and(
        eq(authTokensTable.tokenHash, tokenHash),
        eq(authTokensTable.kind, "magic_link"),
        gt(authTokensTable.expiresAt, now),
        isNull(authTokensTable.usedAt),
      ),
    )
    .limit(1);

  if (!tokenRow) {
    res.status(400).json({ error: "This sign-in link has expired or was already used." });
    return;
  }

  await db
    .update(authTokensTable)
    .set({ usedAt: now })
    .where(eq(authTokensTable.id, tokenRow.id));

  await createSession(tokenRow.hostUserId, res);
  res.redirect("/ramadan/host/dashboard");
});

router.post("/auth/logout", async (req, res) => {
  await clearSession(req, res);
  res.json({ ok: true });
});

router.get("/auth/me", async (req, res) => {
  const user = await getSessionUser(req);
  res.json({
    user,
    intakeAssistEnabled: isIntakeAssistEnabled(),
  });
});

export default router;
