import { defineTable, defineTableSet, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "oauth",
  prefix: { param: "prefix", default: "oauth" },
  tables: {
    pendingLogins: defineTable({
      name: "{prefix}_pending_logins",
      columns: {
        state: text({ maxLength: 64 }).primaryKey(),
        provider: text({ maxLength: 64 }),
        codeVerifier: text(),
        redirectUri: text(),
        scopes: text().nullable(),
        metadataJson: text().nullable(),
        createdAt: timestamp({ mode: "iso" }),
        expiresAt: timestamp({ mode: "iso" }),
      },
    }),
    providerClients: defineTable({
      name: "{prefix}_provider_clients",
      columns: {
        clientId: text({ maxLength: 128 }).primaryKey(),
        clientSecretHash: text().nullable(),
        redirectUrisJson: text(),
        allowedScopesJson: text(),
        createdAt: timestamp({ mode: "iso" }),
      },
    }),
    providerCodes: defineTable({
      name: "{prefix}_provider_authorization_codes",
      columns: {
        code: text({ maxLength: 128 }).primaryKey(),
        clientId: text({ maxLength: 128 }),
        redirectUri: text(),
        subject: text({ maxLength: 255 }),
        scopesJson: text(),
        codeChallenge: text(),
        createdAt: timestamp({ mode: "iso" }),
        expiresAt: timestamp({ mode: "iso" }),
      },
    }),
    providerTokens: defineTable({
      name: "{prefix}_provider_access_tokens",
      columns: {
        token: text({ maxLength: 128 }).primaryKey(),
        clientId: text({ maxLength: 128 }),
        subject: text({ maxLength: 255 }),
        scopesJson: text(),
        createdAt: timestamp({ mode: "iso" }),
        expiresAt: timestamp({ mode: "iso" }),
      },
    }),
  },
});