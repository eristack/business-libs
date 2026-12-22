import { entityIdColumn } from "@eristack/primitives/entity-id/drizzle";
import { pgTable, text as pgText } from "drizzle-orm/pg-core";
import { sqliteTable, text as sqliteText } from "drizzle-orm/sqlite-core";
import { createCommsTables } from "@eristack/messaging/comms/drizzle";

export function createSqliteMagicLinkTables() {
  return {
    emails: sqliteTable("magic_link_emails", {
      email: sqliteText("email").primaryKey(),
      userId: sqliteText("user_id").notNull(),
    }),
    tokens: sqliteTable("magic_link_tokens", {
      id: entityIdColumn("sqlite", "id").primaryKey(),
      userId: sqliteText("user_id").notNull(),
      tokenHash: sqliteText("token_hash").notNull(),
      expiresAt: sqliteText("expires_at").notNull(),
      consumedAt: sqliteText("consumed_at"),
    }),
  };
}

export function createPgsqlMagicLinkTables() {
  return {
    emails: pgTable("magic_link_emails", {
      email: pgText("email").primaryKey(),
      userId: pgText("user_id").notNull(),
    }),
    tokens: pgTable("magic_link_tokens", {
      id: entityIdColumn("pgsql", "id").primaryKey(),
      userId: pgText("user_id").notNull(),
      tokenHash: pgText("token_hash").notNull(),
      expiresAt: pgText("expires_at").notNull(),
      consumedAt: pgText("consumed_at"),
    }),
  };
}

export { createCommsTables };
