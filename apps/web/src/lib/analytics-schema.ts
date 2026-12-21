import {
  date,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { blogPosts } from "@/lib/blog/schema";

export const pageViews = pgTable(
  "page_views",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    day: date("day").notNull(),
    path: text("path").notNull(),
    locale: text("locale"),
    referrerHost: text("referrer_host"),
    country: text("country"),
    device: text("device").notNull(),
    visitorHash: text("visitor_hash").notNull(),
  },
  (table) => [
    index("page_views_day_idx").on(table.day),
    index("page_views_path_day_idx").on(table.path, table.day),
  ],
);

export const blogPostRevisions = pgTable(
  "blog_post_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id")
      .notNull()
      .references(() => blogPosts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    bodyMd: text("body_md").notNull(),
    savedAt: timestamp("saved_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("blog_post_revisions_post_saved_idx").on(table.postId, table.savedAt),
  ],
);