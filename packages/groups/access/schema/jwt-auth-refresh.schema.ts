import { defineTable, defineTableSet, id, json, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "jwt-auth-refresh",
  tableNameParam: { default: "jwt_auth_refresh_tokens" },
  tables: {
    refreshTokens: defineTable({
      name: "{table}",
      columns: {
        id: id().primaryKey(),
        subject: text({ maxLength: 255 }),
        tokenHash: text({ maxLength: 64 }).unique(),
        familyId: text({ maxLength: 64 }),
        expiresAt: timestamp({ mode: "date" }),
        revokedAt: timestamp({ mode: "date" }).nullable(),
        createdAt: timestamp({ mode: "date" }),
        replacedByTokenId: text({ maxLength: 64 }).nullable(),
        claims: json<Record<string, unknown>>({ tsType: "Record<string, unknown>" }).nullable(),
      },
    }),
  },
});