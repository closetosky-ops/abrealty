import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const siteEntries = sqliteTable("site_entries", {
  kind: text("kind").notNull(),
  slug: text("slug").notNull(),
  status: text("status").notNull(),
  content: text("content").notNull(),
  revision: integer("revision").notNull().default(1),
  coverKey: text("cover_key"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  publishedAt: text("published_at"),
}, (table) => [primaryKey({ columns: [table.kind, table.slug] })]);

export const guideRequests = sqliteTable("guide_requests", {
  guide: text("guide").notNull(),
  email: text("email").notNull(),
  requestedAt: text("requested_at").notNull(),
}, (table) => [
  primaryKey({ columns: [table.guide, table.email] }),
  index("guide_requests_recent_idx").on(table.requestedAt),
]);
