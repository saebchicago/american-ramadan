import { pgTable, text, boolean, timestamp, doublePrecision, uuid, jsonb, date } from "drizzle-orm/pg-core";
import { hostsTable } from "./hosts";

export const cardSeriesTable = pgTable("card_series", {
  id: uuid("id").defaultRandom().primaryKey(),
  hostId: uuid("host_id").notNull().references(() => hostsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  recurrencePattern: text("recurrence_pattern").notNull(), // nightly | weekly | every_friday_ramadan
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  timezone: text("timezone").notNull().default("America/Detroit"),
  nightOverrides: jsonb("night_overrides").$type<Record<string, string>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const cardsTable = pgTable("cards", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  hostId: uuid("host_id").references(() => hostsTable.id, { onDelete: "set null" }),
  seriesId: uuid("series_id").references(() => cardSeriesTable.id, { onDelete: "set null" }),
  gatheringType: text("gathering_type").notNull(),
  title: text("title").notNull(),
  hostOrganization: text("host_organization").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  timezone: text("timezone").notNull().default("America/Detroit"),
  recurrenceOption: text("recurrence_option").notNull().default("none"),
  venueType: text("venue_type").notNull().default("public_venue"),
  venueName: text("venue_name").notNull(),
  publicAddress: text("public_address").notNull(),
  city: text("city"),
  region: text("region"),
  postalCode: text("postal_code"),
  country: text("country").notNull().default("US"),
  locale: text("locale").notNull().default("en-US"),
  secondaryLanguage: text("secondary_language"), // ar | es | ur (only shown when approved)
  lat: doublePrecision("lat"),
  lon: doublePrecision("lon"),
  whoIsWelcome: text("who_is_welcome").array().notNull().default([]),
  registrationType: text("registration_type").notNull().default("none"),
  registrationUrl: text("registration_url"),
  requestsEnabled: boolean("requests_enabled").notNull().default(false),
  costType: text("cost_type").notNull().default("free"),
  costNote: text("cost_note"),
  arrivalNote: text("arrival_note"),
  entranceNote: text("entrance_note"),
  comingAloneNote: text("coming_alone_note"),
  welcomeContactRole: text("welcome_contact_role"),
  helpNeeded: text("help_needed"),
  dressNote: text("dress_note"),
  childrenPolicy: text("children_policy"),
  accessibilityStepFree: text("accessibility_step_free").notNull().default("not_yet_confirmed"),
  accessibilityRestroom: text("accessibility_restroom").notNull().default("not_yet_confirmed"),
  accessibilitySeating: text("accessibility_seating").notNull().default("not_yet_confirmed"),
  foodDietaryNote: text("food_dietary_note"),
  foodSource: text("food_source"),
  foodVendorName: text("food_vendor_name"),
  foodCertifier: text("food_certifier"),
  languages: text("languages").array().notNull().default([]),
  parkingTransitNote: text("parking_transit_note"),
  publicContactChannel: text("public_contact_channel"),
  status: text("status").notNull().default("draft"), // draft | published | cancelled
  isDemo: boolean("is_demo").notNull().default(false),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  keyFieldsUpdatedAt: timestamp("key_fields_updated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type CardSeries = typeof cardSeriesTable.$inferSelect;
export type Card = typeof cardsTable.$inferSelect;
