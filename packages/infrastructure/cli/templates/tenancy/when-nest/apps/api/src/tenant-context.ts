import { createJwtAuth, type JwtAuth } from "@eristack/access/jwt-auth";
import {
  createDrizzleCredentialStore,
  createDrizzleRefreshTokenStore,
} from "@eristack/access/jwt-auth/drizzle";
import { createRbac, type Rbac } from "@eristack/access/rbac";
import { createDrizzleRbacStore } from "@eristack/access/rbac/drizzle";
import { createEpoch } from "@eristack/runtime/epoch";
import { createDrizzleEpochStore } from "@eristack/runtime/epoch/drizzle";
import { createIdempotencyGuard } from "@eristack/runtime/idempotency";
import { createDrizzleIdempotencyStore } from "@eristack/runtime/idempotency/drizzle";
import { createOutbox } from "@eristack/runtime/outbox";
import { createDrizzleOutboxStore } from "@eristack/runtime/outbox/drizzle";
import { tenantCtx } from "@eristack/runtime/tenancy/express";
import {
  appSchema,
  type AppDatabase,
  type TenancyBoot,
} from "@{{project.name}}/db";
import type { Request } from "express";
import { requireEnv } from "./env.js";

export type TenantAppContext = {
  db: AppDatabase;
  jwtAuth: JwtAuth;
  rbac: Rbac;
  epoch: ReturnType<typeof createEpoch>;
  outbox: ReturnType<typeof createOutbox>;
  idempotencyGuard: ReturnType<typeof createIdempotencyGuard>;
};

async function seedTenantRbac(rbac: Rbac): Promise<void> {
  await rbac.definePermission({ name: "documents.read" });
  await rbac.definePermission({ name: "documents.write" });
  await rbac.defineRole({
    name: "documents.clerk",
    permissions: ["documents.read", "documents.write"],
  });
}

export async function buildTenantContext(
  db: AppDatabase,
  dialect: TenancyBoot["dialect"],
  tenantKey: string,
): Promise<TenantAppContext> {
  const jwtAuth = createJwtAuth({
    accessSecret: requireEnv("JWT_ACCESS_SECRET"),
    store: createDrizzleRefreshTokenStore({
      dialect,
      db,
      table: appSchema.jwtAuthRefreshTokens,
    }),
    credentials: createDrizzleCredentialStore({
      dialect,
      db,
      table: appSchema.jwtAuthCredentials,
    }),
    accessTokenTtl: "15m",
    refreshTokenTtl: "30d",
    audience: tenantKey,
  });
  const rbac = createRbac({
    store: createDrizzleRbacStore({ db, tables: appSchema.rbac }),
  });
  await seedTenantRbac(rbac);
  return {
    db,
    jwtAuth,
    rbac,
    epoch: createEpoch({
      store: createDrizzleEpochStore({ db, tables: appSchema.epoch }),
    }),
    outbox: createOutbox(createDrizzleOutboxStore({ db, tables: appSchema.outbox })),
    idempotencyGuard: createIdempotencyGuard({
      store: createDrizzleIdempotencyStore({
        db,
        tables: appSchema.idempotency,
      }),
      defaultLeaseMs: 60_000,
    }),
  };
}

export function tenantOf(req: Request): TenantAppContext {
  return tenantCtx<TenantAppContext>(req);
}
