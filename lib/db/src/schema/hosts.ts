import { pgTable, text, boolean, timestamp, uuid, integer, index } from "drizzle-orm/pg-core";

export const hostsTable = pgTable("hosts", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  organizationType: text("organization_type").notNull().default("community"),
  websiteUrl: text("website_url"),
  publicContactChannel: text("public_contact_channel"),
  country: text("country").notNull().default("US"),
  region: text("region"),
  locale: text("locale").notNull().default("en-US"),
  timezone: text("timezone").notNull().default("America/Detroit"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const hostUsersTable = pgTable("host_users", {
  id: uuid("id").defaultRandom().primaryKey(),
  hostId: uuid("host_id").notNull().references(() => hostsTable.id, { onDelete: "cascade" }),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  role: text("role").notNull().default("host"), // "host" | "admin"
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  // Set the first time the person proves they receive mail at this address (code, link or Google).
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
});

export const authTokensTable = pgTable("auth_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  hostUserId: uuid("host_user_id").notNull().references(() => hostUsersTable.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  kind: text("kind").notNull(), // "session" | "magic_link"
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// One-time sign-in codes and pending Google sign-ups, keyed by email so a first-time host
// has no account yet. Only hashes are stored.
export const loginCodesTable = pgTable(
  "login_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    kind: text("kind").notNull(), // "email_code" | "google_pending"
    codeHash: text("code_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("login_codes_email_idx").on(t.email)],
);

export type Host = typeof hostsTable.$inferSelect;
export type HostUser = typeof hostUsersTable.$inferSelect;
export type AuthToken = typeof authTokensTable.$inferSelect;
