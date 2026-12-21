import { defineTable, defineTableSet, id, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "jwt-auth-credentials",
  tableNameParam: { default: "jwt_auth_credentials" },
  tables: {
    credentials: defineTable({
      name: "{table}",
      columns: {
        id: id().primaryKey(),
        subject: text({ maxLength: 255 }).unique(),
        username: text({ maxLength: 255 }).unique(),
        passwordHash: text({ maxLength: 255 }),
        createdAt: timestamp({ mode: "date" }),
        updatedAt: timestamp({ mode: "date" }),
        disabledAt: timestamp({ mode: "date" }).nullable(),
      },
    }),
  },
});