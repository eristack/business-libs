import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  canUseBetterSqlite,
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { createIdempotencyGuard } from "../../src/idempotency/core/guard.js";
import { createIdempotencyTables } from "../../src/idempotency/drizzle/tables.js";
import { createDrizzleIdempotencyStore } from "../../src/idempotency/drizzle/store.js";
import { createPrismaIdempotencyStore } from "../../src/idempotency/prisma/index.js";

const IDEM_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/idempotency.sqlite.prisma",
);

const DDL = [
  `CREATE TABLE idempotency_records (
    storage_key TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    request_hash TEXT NOT NULL,
    response_json TEXT,
    error_message TEXT,
    lease_expires_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
];

describe.skipIf(!canUsePrisma())("idempotency prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("replays completed scoped results", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [IDEM_FRAGMENT] });
    const store = createPrismaIdempotencyStore(client.prisma);
    const guard = createIdempotencyGuard(store);
    let calls = 0;
    const result = await guard.runScoped({
      scope: { scope: "POST /po" },
      key: "k1",
      requestHash: "hash1",
      fn: async () => {
        calls += 1;
        return { id: "po-1" };
      },
    });
    const replay = await guard.runScoped({
      scope: { scope: "POST /po" },
      key: "k1",
      requestHash: "hash1",
      fn: async () => {
        calls += 1;
        return { id: "po-2" };
      },
    });
    expect(result).toEqual({ id: "po-1" });
    expect(replay).toEqual({ id: "po-1" });
    expect(calls).toBe(1);
  });

  it("concurrent claims: only one holder runs", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [IDEM_FRAGMENT] });
    const store = createPrismaIdempotencyStore(client.prisma);
    const key = "concurrent-key";
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        store.claim({ key, requestHash: "h", leaseMs: 60_000 }),
      ),
    );
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma table parity", () => {
    it("reads rows written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "idem-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, DDL);

      const tables = createIdempotencyTables("sqlite");
      const drizzleStore = createDrizzleIdempotencyStore({
        db: drizzleHandle.db,
        tables,
      });
      const guard = createIdempotencyGuard(drizzleStore);
      await guard.runScoped({
        scope: { scope: "POST /po" },
        key: "parity",
        requestHash: "hash1",
        fn: async () => ({ id: "po-1" }),
      });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [IDEM_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaIdempotencyStore(client.prisma);
      const record = await prismaStore.get("_:POST /po:parity");
      expect(record?.state).toBe("completed");
      expect(record?.result).toEqual({ id: "po-1" });
    });
  });
});