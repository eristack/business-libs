import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
  canUseBetterSqlite,
} from "@internal/test-harness";
import {
  createDrizzleOAuthPendingStore,
  createOAuthTables,
} from "../../src/oauth/drizzle/index.js";
import { createPrismaOAuthPendingStore } from "../../src/oauth/prisma/index.js";

const OAUTH_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/oauth.sqlite.prisma",
);

const PENDING_DDL = [
  `CREATE TABLE oauth_pending_logins (
    state TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    code_verifier TEXT NOT NULL,
    redirect_uri TEXT NOT NULL,
    scopes TEXT,
    metadata_json TEXT,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  )`,
];

describe.skipIf(!canUsePrisma())("oauth prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("save and consume pending login via createPrismaOAuthPendingStore", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [OAUTH_FRAGMENT] });
    const store = createPrismaOAuthPendingStore(client.prisma);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 600_000);

    await store.save({
      state: "state-abc",
      provider: "google",
      codeVerifier: "verifier-xyz",
      redirectUri: "https://app.example.com/oauth/callback",
      scopes: "openid email",
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    });

    const consumed = await store.consume("state-abc");
    expect(consumed?.provider).toBe("google");
    expect(consumed?.codeVerifier).toBe("verifier-xyz");

    const again = await store.consume("state-abc");
    expect(again).toBeNull();
  });

  it("consume is single-flight under concurrency", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [OAUTH_FRAGMENT] });
    const store = createPrismaOAuthPendingStore(client.prisma);
    const now = new Date();
    await store.save({
      state: "race-state",
      provider: "google",
      codeVerifier: "v",
      redirectUri: "https://app/cb",
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 600_000).toISOString(),
    });

    const results = await Promise.all(
      Array.from({ length: 5 }, () => store.consume("race-state")),
    );
    const successes = results.filter((r) => r != null);
    expect(successes).toHaveLength(1);
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma table parity", () => {
    it("consumes pending login written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "oauth-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, PENDING_DDL);

      const tables = createOAuthTables("sqlite");
      const drizzleStore = createDrizzleOAuthPendingStore({
        db: drizzleHandle.db,
        tables,
      });
      const now = new Date();
      await drizzleStore.save({
        state: "from-drizzle",
        provider: "github",
        codeVerifier: "cv",
        redirectUri: "https://app/callback",
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 600_000).toISOString(),
      });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [OAUTH_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaOAuthPendingStore(client.prisma);
      const consumed = await prismaStore.consume("from-drizzle");
      expect(consumed?.provider).toBe("github");
    });
  });

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("consumes pending login written by the Drizzle adapter", async () => {
        client = await createPrismaSqliteTestClient({ fragments: [OAUTH_FRAGMENT] });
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
          const tables = createOAuthTables("pgsql");
          const drizzleStore = createDrizzleOAuthPendingStore({ db, tables });
          const now = new Date();
          await drizzleStore.save({
            state: "pg-pending-state",
            provider: "google",
            codeVerifier: "cv_pg",
            redirectUri: "https://app/callback",
            createdAt: now.toISOString(),
            expiresAt: new Date(now.getTime() + 600_000).toISOString(),
          });

          const prismaStore = createPrismaOAuthPendingStore(client.prisma);
          const consumed = await prismaStore.consume("pg-pending-state");
          expect(consumed?.provider).toBe("google");
        } finally {
          await pool.end();
        }
      });
    },
  );
});