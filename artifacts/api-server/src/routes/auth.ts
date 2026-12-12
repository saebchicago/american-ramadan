import { Router, type IRouter } from "express";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, authTokensTable, hostsTable, hostUsersTable } from "@workspace/db";
import crypto from "crypto";
import {
  RegisterHostBody,
  LoginHostBody,
  RequestMagicLinkBody,
  RequestSignInCodeBody,
  VerifySignInCodeBody,
  FinishGoogleSignUpBody,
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
import { isAdmin } from "../lib/admin";
import { isIntakeAssistEnabled } from "../lib/intake-assist";
import { authRateLimiter } from "../lib/rate-limit";
import {
  authUserJson,
  checkEmailCode,
  codeMailer,
  createGooglePending,
  claimVerifiedEmail,
  createHostAccount,
  findUserByEmail,
  googleAuthUrl,
  googleConfig,
  googleEmailFromCode,
  issueEmailCode,
  markCodeUsed,
  normalizeEmail,
  peekGooglePending,
  takeGooglePending,
} from "../lib/login";

import { publicBaseUrl } from "../lib/input-guards";
const router: IRouter = Router();

router.post("/auth/register", authRateLimiter, async (req, res) => {
  const parsed = RegisterHostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please enter a valid email, organization name, and password (8+ characters)." });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const orgName = parsed.data.organizationName.trim().slice(0, 120);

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
    const verifyUrl = `${publicBaseUrl(req)}/api/auth/magic-link/verify?token=${rawToken}`;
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

  const [linkUser] = await db.select().from(hostUsersTable).where(eq(hostUsersTable.id, tokenRow.hostUserId)).limit(1);
  if (linkUser) await claimVerifiedEmail(linkUser);
  await createSession(tokenRow.hostUserId, res);
  res.redirect("/ramadan/host/dashboard");
});

// ---------- 6-digit email codes: one flow for sign-in and sign-up ----------

const CODE_SENT_MESSAGE = "If that address can receive email, a 6-digit code is on its way. It works for 10 minutes.";

router.get("/auth/providers", (_req, res) => {
  res.json({ emailCode: true, emailDelivery: codeMailer.configured, google: googleConfig() !== null, password: true });
});

router.post("/auth/code", authRateLimiter, async (req, res) => {
  const parsed = RequestSignInCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please provide a valid email address." });
    return;
  }
  const email = normalizeEmail(parsed.data.email);
  const code = await issueEmailCode(email);
  if (!code) {
    res.status(429).json({ error: "Too many codes for this email. Please wait 15 minutes and try again." });
    return;
  }
  await codeMailer.sendCode(email, code);
  res.json({ ok: true, message: CODE_SENT_MESSAGE });
});

router.post("/auth/code/verify", authRateLimiter, async (req, res) => {
  const parsed = VerifySignInCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter the 6-digit code from your email." });
    return;
  }
  const email = normalizeEmail(parsed.data.email);
  const check = await checkEmailCode(email, parsed.data.code);
  if (!check.ok) {
    const error =
      check.reason === "locked"
        ? "Too many wrong tries. Ask for a new code."
        : check.reason === "expired"
          ? "That code has expired or was already used. Ask for a new one."
          : "That code does not match. Check the latest email and try again.";
    res.status(400).json({ error });
    return;
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    await markCodeUsed(check.id);
    await claimVerifiedEmail(existing.user);
    await createSession(existing.user.id, res);
    res.json({ status: "signed_in", user: authUserJson(existing.user, existing.host) });
    return;
  }

  const orgName = parsed.data.organizationName?.trim().slice(0, 120);
  if (!orgName || orgName.length < 2) {
    // The code stays valid so the new host can add an organization name and send it again.
    res.json({ status: "needs_organization", user: null });
    return;
  }
  await markCodeUsed(check.id);
  const { user, host } = await createHostAccount(email, orgName, null);
  await createSession(user.id, res);
  res.json({ status: "signed_in", user: authUserJson(user, host) });
});

// ---------- Google sign-in (shown only when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set) ----------

const GOOGLE_STATE_COOKIE = "ar_g_state";
const GOOGLE_PENDING_COOKIE = "ar_g_pending";
const cookieOpts = (maxAgeMs: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: maxAgeMs,
  path: "/api/auth",
});

router.get("/auth/google/start", authRateLimiter, (_req, res) => {
  const cfg = googleConfig();
  if (!cfg) {
    res.redirect("/ramadan/host?signin=google-off");
    return;
  }
  const state = crypto.randomBytes(16).toString("hex");
  res.cookie(GOOGLE_STATE_COOKIE, state, cookieOpts(10 * 60 * 1000));
  res.redirect(googleAuthUrl(cfg, state));
});

router.get("/auth/google/callback", authRateLimiter, async (req, res) => {
  const cfg = googleConfig();
  const state = typeof req.query.state === "string" ? req.query.state : "";
  const code = typeof req.query.code === "string" ? req.query.code : "";
  const expected = req.cookies?.[GOOGLE_STATE_COOKIE];
  res.clearCookie(GOOGLE_STATE_COOKIE, { path: "/api/auth" });
  const stateOk =
    typeof expected === "string" &&
    expected.length === state.length &&
    state.length > 0 &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(state));
  if (!cfg || !code || !stateOk) {
    res.redirect("/ramadan/host?signin=google-error");
    return;
  }
  const email = await googleEmailFromCode(cfg, code).catch(() => null);
  if (!email) {
    res.redirect("/ramadan/host?signin=google-error");
    return;
  }
  const existing = await findUserByEmail(email);
  if (existing) {
    await claimVerifiedEmail(existing.user);
    await createSession(existing.user.id, res);
    res.redirect("/ramadan/host/dashboard");
    return;
  }
  const pending = await createGooglePending(email);
  res.cookie(GOOGLE_PENDING_COOKIE, pending, cookieOpts(30 * 60 * 1000));
  res.redirect("/ramadan/host?signin=google-finish");
});

router.get("/auth/google/pending", async (req, res) => {
  const raw = req.cookies?.[GOOGLE_PENDING_COOKIE];
  res.json({ email: typeof raw === "string" && raw ? await peekGooglePending(raw) : null });
});

router.post("/auth/google/finish", authRateLimiter, async (req, res) => {
  const parsed = FinishGoogleSignUpBody.safeParse(req.body);
  const raw = req.cookies?.[GOOGLE_PENDING_COOKIE];
  if (!parsed.success || typeof raw !== "string" || !raw) {
    res.status(400).json({ error: "Please enter your organization name." });
    return;
  }
  const email = await takeGooglePending(raw);
  res.clearCookie(GOOGLE_PENDING_COOKIE, { path: "/api/auth" });
  if (!email) {
    res.status(400).json({ error: "That Google sign-in expired. Please continue with Google again." });
    return;
  }
  const already = await findUserByEmail(email);
  if (already) await claimVerifiedEmail(already.user);
  const { user, host } = already ?? (await createHostAccount(email, parsed.data.organizationName, null));
  await createSession(user.id, res);
  res.status(201).json(authUserJson(user, host));
});

router.post("/auth/logout", async (req, res) => {
  await clearSession(req, res);
  res.json({ ok: true });
});

router.get("/auth/me", async (req, res) => {
  const user = await getSessionUser(req);
  res.json({
    user,
    isAdmin: isAdmin(user),
    intakeAssistEnabled: isIntakeAssistEnabled(),
  });
});

export default router;
