import { pgTable, text, integer, timestamp, uuid } from "drizzle-orm/pg-core";

// Private review queue. Rows are never served by any public endpoint.
export const pinSuggestionsTable = pgTable("pin_suggestions", {
  id: uuid("id").defaultRandom().primaryKey(),
  place: text("place").notNull(),
  city: text("city"),
  region: text("region"),
  country: text("country"),
  year: integer("year"),
  summary: text("summary").notNull(),
  sourceUrl: text("source_url").notNull(),
  quote: text("quote").notNull(),
  contactEmail: text("contact_email"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
