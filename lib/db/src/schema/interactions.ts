import { pgTable, text, integer, timestamp, uuid, date, primaryKey, uniqueIndex, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { cardsTable } from "./cards";

export const invitesTable = pgTable("invites", {
  id: uuid("id").defaultRandom().primaryKey(),
  token: text("token").notNull().unique(),
  cardId: uuid("card_id").notNull().references(() => cardsTable.id, { onDelete: "cascade" }),
  senderFirstName: text("sender_first_name").notNull(),
  note: text("note"),
  guideSlug: text("guide_slug").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const requestsTable = pgTable(
  "requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cardId: uuid("card_id").notNull().references(() => cardsTable.id, { onDelete: "cascade" }),
    idempotencyKey: text("idempotency_key").notNull(),
    receiptToken: text("receipt_token").notNull().unique(),
    guestName: text("guest_name").notNull(),
    contactValue: text("contact_value").notNull(),
    partySize: integer("party_size").notNull().default(1),
    note: text("note"),
    status: text("status").notNull().default("submitted"), // submitted | confirmed | waitlisted | cancelled
    purposeAcknowledgedAt: timestamp("purpose_acknowledged_at", { withTimezone: true }).notNull(),
    deleteAfter: timestamp("delete_after", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("requests_card_idempotency_idx").on(table.cardId, table.idempotencyKey),
  ],
);

export const cardEventsTable = pgTable(
  "card_events",
  {
    cardId: uuid("card_id").notNull().references(() => cardsTable.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(), // view | share | calendar_add | invite_created
    eventDate: date("event_date", { mode: "string" }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.cardId, table.eventType, table.eventDate] }),
  ],
);

export const cardReportsTable = pgTable("card_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  cardId: uuid("card_id").notNull().references(() => cardsTable.id, { onDelete: "cascade" }),
  reason: text("reason").notNull().default("inaccurate_or_unsafe"),
  note: text("note"),
  clearedAt: timestamp("cleared_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const belongingResponsesTable = pgTable(
  "belonging_responses",
  {
    cardId: uuid("card_id").notNull().references(() => cardsTable.id, { onDelete: "cascade" }),
    deviceTokenHash: text("device_token_hash").notNull(),
    answerWelcome: integer("answer_welcome").notNull(),
    answerBelonging: integer("answer_belonging").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.cardId, table.deviceTokenHash] }),
    check("belonging_answer_welcome_range", sql`${table.answerWelcome} between 1 and 5`),
    check("belonging_answer_belonging_range", sql`${table.answerBelonging} between 1 and 5`),
  ],
);

export type Invite = typeof invitesTable.$inferSelect;
export type PlaceRequest = typeof requestsTable.$inferSelect;
export type CardEvent = typeof cardEventsTable.$inferSelect;
export type CardReport = typeof cardReportsTable.$inferSelect;
export type BelongingResponse = typeof belongingResponsesTable.$inferSelect;
