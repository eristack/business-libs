import { defineTable, defineTableSet, id, json, text, timestamp } from "@eristack/schema/db";

/** Prisma-only aggregate (Drizzle uses per-table tableNameParam definitions). */
export const tables = defineTableSet({
  area: "jwt-auth",
  prefix: { param: "prefix", default: "jwt_auth" },
  tables: {
    refreshTokens: defineTable({
      name: "{prefix}_refresh_tokens",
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
    credentials: defineTable({
      name: "{prefix}_credentials",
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