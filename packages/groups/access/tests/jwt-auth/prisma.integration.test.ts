import { mkdtempSync, readFileSync } from "node:fs";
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
import {
  expectSqliteUnixMs,
  readSqliteRow,
} from "../helpers/sqlite-cross-orm.js";

const JWT_AUTH_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/jwt-auth.sqlite.prisma",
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

  describe.skipIf(!canUseBetterSqlite())("sqlite drizzle ↔ prisma parity", () => {
    it("drizzle write → prisma read (refresh) with unix ms raw columns", async () => {
      client = await createPrismaSqliteTestClient({ fragments: [JWT_AUTH_FRAGMENT], sqliteOnly: true });
      const dbFile = client.dbFile;
      const drizzleHandle = createTestSqliteDb(dbFile);
      const table = createRefreshTokenTable("sqlite");
      const drizzleStore = createDrizzleRefreshTokenStore({
        dialect: "sqlite",
        db: drizzleHandle.db,
        table,
      });
      const now = new Date("2024-06-01T12:34:56.789Z");
      const tokenId = generateEntityId();
      await drizzleStore.save({
        id: tokenId,
        subject: "user_1",
        tokenHash: "parity_hash",
        familyId: "fam",
        expiresAt: new Date(now.getTime() + 60_000),
        revokedAt: null,
        createdAt: now,
        replacedByTokenId: null,
      });
      const rawDrizzle = readSqliteRow(dbFile, "jwt_auth_refresh_tokens", [
        "expires_at",
        "created_at",
      ], { column: "token_hash", value: "parity_hash" });
      expectSqliteUnixMs(rawDrizzle, ["expires_at", "created_at"]);
      drizzleHandle.close();

      const prismaStore = createPrismaRefreshTokenStore(client.prisma);
      const found = await prismaStore.findByHash("parity_hash");
      expect(found?.subject).toBe("user_1");
      expect(found?.id).toBe(tokenId);
      expect(found?.expiresAt.getTime()).toBe(now.getTime() + 60_000);
    });

    it("prisma write → drizzle read (refresh) with unix ms raw columns", async () => {
      client = await createPrismaSqliteTestClient({ fragments: [JWT_AUTH_FRAGMENT], sqliteOnly: true });
      const dbFile = client.dbFile;
      const prismaStore = createPrismaRefreshTokenStore(client.prisma);
      const now = new Date("2024-06-01T12:34:56.789Z");
      const tokenId = generateEntityId();
      await prismaStore.save({
        id: tokenId,
        subject: "user_prisma",
        tokenHash: "prisma_hash",
        familyId: "fam",
        expiresAt: new Date(now.getTime() + 120_000),
        revokedAt: null,
        createdAt: now,
        replacedByTokenId: null,
      });
      const drizzleHandle = createTestSqliteDb(dbFile);
      const drizzleStore = createDrizzleRefreshTokenStore({
        dialect: "sqlite",
        db: drizzleHandle.db,
        table: createRefreshTokenTable("sqlite"),
      });
      const found = await drizzleStore.findByHash("prisma_hash");
      expect(found?.id).toBe(tokenId);
      expect(found?.expiresAt.getTime()).toBe(now.getTime() + 120_000);
      drizzleHandle.close();
    });

    it("listActiveBySubject respects expires_at after Drizzle write", async () => {
      client = await createPrismaSqliteTestClient({ fragments: [JWT_AUTH_FRAGMENT], sqliteOnly: true });
      const dbFile = client.dbFile;
      const drizzleHandle = createTestSqliteDb(dbFile);
      const drizzleStore = createDrizzleRefreshTokenStore({
        dialect: "sqlite",
        db: drizzleHandle.db,
        table: createRefreshTokenTable("sqlite"),
      });
      const now = new Date("2030-06-01T12:00:00.000Z");
      await drizzleStore.save({
        id: generateEntityId(),
        subject: "sub_exp",
        tokenHash: "active_hash",
        familyId: "fam",
        expiresAt: new Date(now.getTime() + 3600_000),
        revokedAt: null,
        createdAt: now,
        replacedByTokenId: null,
      });
      await drizzleStore.save({
        id: generateEntityId(),
        subject: "sub_exp",
        tokenHash: "stale_hash",
        familyId: "fam",
        expiresAt: new Date(now.getTime() - 1000),
        revokedAt: null,
        createdAt: now,
        replacedByTokenId: null,
      });
      drizzleHandle.close();

      const prismaStore = createPrismaRefreshTokenStore(client.prisma);
      const active = await prismaStore.listActiveBySubject("sub_exp", now);
      expect(active.map((r) => r.tokenHash)).toEqual(["active_hash"]);
    });

    it("drizzle write → prisma read (credentials)", async () => {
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

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("reads refresh tokens written by the Drizzle adapter", async () => {
        client = await createPrismaSqliteTestClient({ fragments: [JWT_AUTH_FRAGMENT] });
        const configText = readFileSync(
          path.join(client.dir, "prisma.config.ts"),
          "utf8",
        );
        const urlMatch = configText.match(/url: (\"(?:[^\"\\\\]|\\\\.)*\")/);
        expect(urlMatch).toBeTruthy();
        const pgUrl = JSON.parse(urlMatch![1]!) as string;
        const schemaName = new URL(pgUrl).searchParams.get("schema");
        expect(schemaName).toBeTruthy();

        const pg = await import("pg");
        const pool = new pg.default.Pool({
          connectionString: pgUrl,
          options: "-c timezone=UTC",
        });
        await pool.query(`SET search_path TO "${schemaName}"`);
        const { drizzle } = await import("drizzle-orm/node-postgres");
        const db = drizzle(pool);

        try {
          const table = createRefreshTokenTable("pgsql");
          const drizzleStore = createDrizzleRefreshTokenStore({
            dialect: "pgsql",
            db,
            table,
          });
          const now = new Date();
          const id = generateEntityId();
          await drizzleStore.save({
            id,
            subject: "pg_user",
            tokenHash: "pg_cross_orm_hash",
            familyId: "fam_pg",
            expiresAt: new Date(now.getTime() + 60_000),
            revokedAt: null,
            createdAt: now,
            replacedByTokenId: null,
          });

          const prismaStore = createPrismaRefreshTokenStore(client.prisma);
          const found = await prismaStore.findByHash("pg_cross_orm_hash");
          expect(found?.subject).toBe("pg_user");
          expect(found?.id).toBe(id);
        } finally {
          await pool.end();
        }
      });
    },
  );
});