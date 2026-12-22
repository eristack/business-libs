import { createOAuthTables } from "@eristack/access/oauth/drizzle";
import { entityIdColumn } from "@eristack/primitives/entity-id/drizzle";
import { pgTable, text as pgText, uniqueIndex as pgUniqueIndex } from "drizzle-orm/pg-core";
import {
  sqliteTable,
  text as sqliteText,
  uniqueIndex as sqliteUniqueIndex,
} from "drizzle-orm/sqlite-core";

export function createSqliteOauthIdentities() {
  return sqliteTable(
    "oauth_identities",
    {
      id: entityIdColumn("sqlite", "id").primaryKey(),
      provider: sqliteText("provider").notNull(),
      subject: sqliteText("subject").notNull(),
      userId: sqliteText("user_id").notNull(),
    },
    (table) => [
      sqliteUniqueIndex("oauth_identities_provider_subject_uidx").on(
        table.provider,
        table.subject,
      ),
    ],
  );
}

export function createPgsqlOauthIdentities() {
  return pgTable(
    "oauth_identities",
    {
      id: entityIdColumn("pgsql", "id").primaryKey(),
      provider: pgText("provider").notNull(),
      subject: pgText("subject").notNull(),
      userId: pgText("user_id").notNull(),
    },
    (table) => [
      pgUniqueIndex("oauth_identities_provider_subject_uidx").on(
        table.provider,
        table.subject,
      ),
    ],
  );
}

export { createOAuthTables };
