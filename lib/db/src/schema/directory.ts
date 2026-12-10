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
  country: text("country").notNull().default("US"), // ISO 3166-1 alpha-2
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

export const placeItemsTable = pgTable(
  "place_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    source: text("source").notNull(), // nrhp | wikidata | gnis | nps
    sourceId: text("source_id").notNull(),
    name: text("name").notNull(),
    kind: text("kind").notNull(),
    lat: doublePrecision("lat").notNull(),
    lon: doublePrecision("lon").notNull(),
    inception: text("inception"),
    designation: text("designation"),
    country: text("country").notNull().default("US"), // ISO 3166-1 alpha-2
    sourceUrl: text("source_url").notNull(),
    license: text("license").notNull(),
    attribution: text("attribution").notNull(),
    retrievedAt: timestamp("retrieved_at", { withTimezone: true }).notNull().defaultNow(),
    suppressed: boolean("suppressed").notNull().default(false),
    suppressReason: text("suppress_reason"),
  },
  (table) => [
    uniqueIndex("place_items_source_source_id_idx").on(table.source, table.sourceId),
    index("place_items_lat_lon_idx").on(table.lat, table.lon),
    index("place_items_source_suppressed_idx").on(table.source, table.suppressed),
  ],
);

export const wikiCacheTable = pgTable(
  "wiki_cache",
  {
    cellKey: text("cell_key").notNull(),
    lang: text("lang").notNull().default("en"),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
    payload: jsonb("payload").$type<unknown>().notNull(),
  },
  (table) => [uniqueIndex("wiki_cache_cell_lang_idx").on(table.cellKey, table.lang)],
);

export const mediaLicenseTable = pgTable("media_license", {
  fileTitle: text("file_title").primaryKey(),
  artist: text("artist"),
  licenseShort: text("license_short"),
  usageTerms: text("usage_terms"),
  attribution: text("attribution"),
  fileUrl: text("file_url").notNull(),
});

export const itemReportsTable = pgTable("item_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  itemRef: text("item_ref").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const zctaCentroidsTable = pgTable(
  "zcta_centroids",
  {
    zcta: text("zcta").primaryKey(),
    lat: doublePrecision("lat").notNull(),
    lon: doublePrecision("lon").notNull(),
    vintage: text("vintage").notNull().default("2026"),
  },
  (table) => [index("zcta_centroids_lat_lon_idx").on(table.lat, table.lon)],
);

export type OsmPlaceRow = typeof osmPlacesTable.$inferSelect;
export type IftarTimeCacheRow = typeof iftarTimeCacheTable.$inferSelect;
export type FirstTimeGuideRow = typeof firstTimeGuidesTable.$inferSelect;
export type RamadanInAmericaRow = typeof ramadanInAmericaTable.$inferSelect;
export type HistoryPlaceRow = typeof historyPlacesTable.$inferSelect;
export type TranslationPackRow = typeof translationPacksTable.$inferSelect;
export type PlaceItemRow = typeof placeItemsTable.$inferSelect;
export type WikiCacheRow = typeof wikiCacheTable.$inferSelect;
export type MediaLicenseRow = typeof mediaLicenseTable.$inferSelect;
export type ItemReportRow = typeof itemReportsTable.$inferSelect;
export type ZctaCentroidRow = typeof zctaCentroidsTable.$inferSelect;
