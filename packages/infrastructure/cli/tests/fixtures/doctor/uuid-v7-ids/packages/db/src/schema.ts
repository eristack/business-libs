import { serial, sqliteTable } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: serial("id").primaryKey(),
});
