import { defineSchemaConfig } from "@eristack/schema/db";

const idColumn = {
  module: "@eristack/primitives/entity-id/drizzle",
  name: "entityIdColumn",
} as const;

const jwtAuthModelNames = {
  refreshTokens: "EristackJwtAuthRefreshToken",
  credentials: "EristackJwtAuthCredential",
} as const;

const oauthModelNames = {
  pendingLogins: "EristackOAuthPendingLogin",
  providerClients: "EristackOAuthProviderClient",
  providerCodes: "EristackOAuthProviderAuthorizationCode",
  providerTokens: "EristackOAuthProviderAccessToken",
} as const;

const rbacModelNames = {
  permissions: "EristackRbacPermission",
  roles: "EristackRbacRole",
  rolePermissions: "EristackRbacRolePermission",
  subjectRoles: "EristackRbacSubjectRole",
  subjectPermissions: "EristackRbacSubjectPermission",
} as const;

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./schema/jwt-auth.schema.ts",
      prisma: {
        out: "./prisma/jwt-auth.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: jwtAuthModelNames,
      },
    },
    {
      definition: "./schema/jwt-auth-refresh.schema.ts",
      drizzle: {
        out: "./src/jwt-auth/drizzle/refresh-tokens.generated.ts",
        idColumn,
      },
    },
    {
      definition: "./schema/jwt-auth-credentials.schema.ts",
      drizzle: {
        out: "./src/jwt-auth/drizzle/credentials.generated.ts",
        idColumn,
      },
    },
    {
      definition: "./schema/oauth.schema.ts",
      drizzle: {
        out: "./src/oauth/drizzle/tables.generated.ts",
      },
      prisma: {
        out: "./prisma/oauth.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: oauthModelNames,
      },
    },
    {
      definition: "./schema/rbac.schema.ts",
      drizzle: {
        out: "./src/rbac/drizzle/tables.generated.ts",
      },
      prisma: {
        out: "./prisma/rbac.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: rbacModelNames,
      },
    },
  ],
});