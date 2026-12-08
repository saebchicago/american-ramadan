import { pgTable, text, integer, timestamp, doublePrecision, date, uniqueIndex, index, uuid, jsonb, boolean } from "drizzle-orm/pg-core";

export const osmPlacesTable = pgTable(
  "osm_places",
  {
    osmId: text("osm_id").primaryKey(),
    osmType: text("osm_type").notNull().default("node"),
    name: text("name").notNull(),
    kind: text("kind").notNull().default("place_of_worship"),
    lat: doublePrecision("lat").notNull(),
    lon: doublePrecision("lon").notNull(),
    tags: jsonb("tags").$type<Record<string, string>>().notNull().default({}),
    address: text("address"),
    city: text("city"),
    region: text("region"),
    postalCode: text("postal_code"),
    country: text("country").notNull().default("US"),
    timezone: text("timezone"),
    retrievedAt: timestamp("retrieved_at", { withTimezone: true }).notNull().defaultNow(),
    license: text("license").notNull().default("ODbL-1.0"),
    lastImportedAt: timestamp("last_imported_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("osm_places_lat_lon_idx").on(table.lat, table.lon),
    index("osm_places_region_idx").on(table.region),
  ],
);

export const iftarTimeCacheTable = pgTable(
  "iftar_time_cache",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    latRounded: text("lat_rounded").notNull(),
    lonRounded: text("lon_rounded").notNull(),
    dateLocal: date("date_local", { mode: "string" }).notNull(),
    method: integer("method").notNull().default(2),
    maghribTime: text("maghrib_time").notNull(),
    timezone: text("timezone"),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("iftar_cache_lookup_idx").on(
      table.latRounded,
      table.lonRounded,
      table.dateLocal,
      table.method,
    ),
  ],
);

export const firstTimeGuidesTable = pgTable("first_time_guides", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  bodyMarkdown: text("body_markdown").notNull(),
  status: text("status").notNull().default("editor_review_pending"), // editor_review_pending | approved
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const ramadanInAmericaTable = pgTable("ramadan_in_america_entries", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  sourceUrl: text("source_url").notNull(),
  sourceLabel: text("source_label").notNull(),
  placeName: text("place_name"),
  lat: doublePrecision("lat"),
  lon: doublePrecision("lon"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const historyPlacesTable = pgTable("history_places", {
  wikidataQid: text("wikidata_qid").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("mosque"),
  inceptionYear: integer("inception_year"),
  lat: doublePrecision("lat").notNull(),
  lon: doublePrecision("lon").notNull(),
  city: text("city"),
  region: text("region"),
  wikipediaUrl: text("wikipedia_url"),
  sourceUrl: text("source_url").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
});

export const translationPacksTable = pgTable("translation_packs", {
  locale: text("locale").primaryKey(), // ar | es | ur
  label: text("label").notNull(),
  dir: text("dir").notNull().default("ltr"), // ltr | rtl
  status: text("status").notNull().default("review_pending"), // review_pending | approved
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type OsmPlaceRow = typeof osmPlacesTable.$inferSelect;
export type IftarTimeCacheRow = typeof iftarTimeCacheTable.$inferSelect;
export type FirstTimeGuideRow = typeof firstTimeGuidesTable.$inferSelect;
export type RamadanInAmericaRow = typeof ramadanInAmericaTable.$inferSelect;
export type HistoryPlaceRow = typeof historyPlacesTable.$inferSelect;
export type TranslationPackRow = typeof translationPacksTable.$inferSelect;
