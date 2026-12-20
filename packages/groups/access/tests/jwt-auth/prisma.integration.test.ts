import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { generateEntityId } from "@eristack/primitives/entity-id";
import {
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
  canUseBetterSqlite,
} from "@internal/test-harness";
import {
  createDrizzleRefreshTokenStore,
  createDrizzleCredentialStore,
  createRefreshTokenTable,
  createCredentialsTable,
} from "../../src/jwt-auth/drizzle/index.js";
import {
  createPrismaRefreshTokenStore,
  createPrismaCredentialStore,
} from "../../src/jwt-auth/prisma/index.js";

const JWT_AUTH_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/jwt-auth.prisma",
);

const REFRESH_DDL = [
  `CREATE TABLE jwt_auth_refresh_tokens (
    id TEXT PRIMARY KEY,
    subject TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    family_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    revoked_at INTEGER,
    created_at INTEGER NOT NULL,
    replaced_by_token_id TEXT,
    claims TEXT
  )`,
];

const CREDENTIALS_DDL = [
  `CREATE TABLE jwt_auth_credentials (
    id TEXT PRIMARY KEY,
    subject TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    disabled_at INTEGER
  )`,
];

describe.skipIf(!canUsePrisma())("jwt-auth prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("persists refresh token rows via createPrismaRefreshTokenStore", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [JWT_AUTH_FRAGMENT] });
    const store = createPrismaRefreshTokenStore(client.prisma);

    const now = new Date();
    const id = generateEntityId();
    await store.save({
      id,
      subject: "user_1",
      tokenHash: "hash_refresh_1",
      familyId: "family_1",
      expiresAt: new Date(now.getTime() + 60_000),
      revokedAt: null,
      createdAt: now,
      replacedByTokenId: null,
    });

    const found = await store.findByHash("hash_refresh_1");
    expect(found?.id).toBe(id);
    expect(found?.subject).toBe("user_1");
  });

  it("persists credential rows via createPrismaCredentialStore", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [JWT_AUTH_FRAGMENT] });
    const store = createPrismaCredentialStore(client.prisma);
    const now = new Date();
    const id = generateEntityId();

    await store.save({
      id,
      subject: "user_cred",
      username: "alice",
      passwordHash: "scrypt$…",
      createdAt: now,
      updatedAt: now,
      disabledAt: null,
    });

    expect((await store.findByUsername("ALICE"))?.id).toBe(id);
    expect((await store.findBySubject("user_cred"))?.username).toBe("alice");
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma table parity", () => {
    it("reads refresh rows written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "jwt-auth-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, REFRESH_DDL);

      const table = createRefreshTokenTable("sqlite");
      const drizzleStore = createDrizzleRefreshTokenStore({
        dialect: "sqlite",
        db: drizzleHandle.db,
        table,
      });
      const now = new Date();
      await drizzleStore.save({
        id: generateEntityId(),
        subject: "user_1",
        tokenHash: "parity_hash",
        familyId: "fam",
        expiresAt: new Date(now.getTime() + 60_000),
        revokedAt: null,
        createdAt: now,
        replacedByTokenId: null,
      });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [JWT_AUTH_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaRefreshTokenStore(client.prisma);
      const found = await prismaStore.findByHash("parity_hash");
      expect(found?.subject).toBe("user_1");
    });

    it("reads credential rows written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "jwt-cred-parity-"));
      const dbFile = path.join(dir, "cred.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, CREDENTIALS_DDL);

      const table = createCredentialsTable("sqlite");
      const drizzleStore = createDrizzleCredentialStore({
        dialect: "sqlite",
        db: drizzleHandle.db,
        table,
      });
      const now = new Date();
      const id = generateEntityId();
      await drizzleStore.save({
        id,
        subject: "sub_1",
        username: "bob",
        passwordHash: "hash",
        createdAt: now,
        updatedAt: now,
        disabledAt: null,
      });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [JWT_AUTH_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaCredentialStore(client.prisma);
      expect((await prismaStore.findBySubject("sub_1"))?.id).toBe(id);
    });
  });
});