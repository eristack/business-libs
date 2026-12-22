import { entityIdColumn } from "@eristack/primitives/entity-id/drizzle";
import { pgTable, text as pgText } from "drizzle-orm/pg-core";
import { sqliteTable, text as sqliteText } from "drizzle-orm/sqlite-core";

export function createSqliteApiKeys() {
  return sqliteTable("api_keys", {
    id: entityIdColumn("sqlite", "id").primaryKey(),
    keyId: sqliteText("key_id").notNull(),
    hash: sqliteText("hash").notNull(),
    partnerId: sqliteText("partner_id").notNull(),
    label: sqliteText("label").notNull(),
    createdAt: sqliteText("created_at").notNull(),
    lastUsedAt: sqliteText("last_used_at"),
    revokedAt: sqliteText("revoked_at"),
  });
}

export function createPgsqlApiKeys() {
  return pgTable("api_keys", {
    id: entityIdColumn("pgsql", "id").primaryKey(),
    keyId: pgText("key_id").notNull(),
    hash: pgText("hash").notNull(),
    partnerId: pgText("partner_id").notNull(),
    label: pgText("label").notNull(),
    createdAt: pgText("created_at").notNull(),
    lastUsedAt: pgText("last_used_at"),
    revokedAt: pgText("revoked_at"),
  });
}
