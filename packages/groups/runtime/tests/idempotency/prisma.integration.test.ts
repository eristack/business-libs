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
import { readRawRow } from "../helpers/sqlite-cross-orm.js";

const IDEM_COLS = [
  "storage_key",
  "state",
  "request_hash",
  "response_json",
  "error_message",
  "lease_expires_at",
  "created_at",
  "updated_at",
] as const;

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

  describe.skipIf(!canUseBetterSqlite())("sqlite cross-ORM parity", () => {
    it("drizzle write → prisma read (port + raw iso timestamps)", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "idem-parity-d2p-"));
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
      const drizzleRaw = readRawRow(dbFile, "idempotency_records", IDEM_COLS, {
        column: "storage_key",
        value: "_:POST /po:parity",
      });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [IDEM_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaIdempotencyStore(client.prisma);
      const key = "_:POST /po:parity";
      const record = await prismaStore.get(key);
      expect(record?.state).toBe("completed");
      expect(record?.result).toEqual({ id: "po-1" });

      const raw = readRawRow(dbFile, "idempotency_records", IDEM_COLS, {
        column: "storage_key",
        value: key,
      });
      expect(raw).toEqual(drizzleRaw);
      expect(record?.createdAt).toBe(Date.parse(String(drizzleRaw?.created_at)));
      expect(typeof raw?.created_at).toBe("string");
      expect(typeof raw?.updated_at).toBe("string");
    });

    it("prisma write → drizzle read", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "idem-parity-p2d-"));
      const dbFile = path.join(dir, "parity.sqlite");
      client = await createPrismaSqliteTestClient({
        fragments: [IDEM_FRAGMENT],
        sqlitePath: dbFile,
      });
      const prismaStore = createPrismaIdempotencyStore(client.prisma);
      const key = "prisma-only";
      await prismaStore.claim({ key, requestHash: "h1", leaseMs: 60_000 });
      await prismaStore.complete(key, { ok: true });

      const drizzleHandle = createTestSqliteDb(dbFile);
      const drizzleStore = createDrizzleIdempotencyStore({
        db: drizzleHandle.db,
        tables: createIdempotencyTables("sqlite"),
      });
      const record = await drizzleStore.get(key);
      expect(record?.state).toBe("completed");
      expect(record?.result).toEqual({ ok: true });
      drizzleHandle.close();
    });

    it("prisma reclaim after drizzle expired lease", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "idem-lease-"));
      const dbFile = path.join(dir, "lease.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, DDL);
      const expiredLease = new Date(Date.now() - 60_000).toISOString();
      const stamp = "2024-06-01T12:00:00.000Z";
      execSql(drizzleHandle.sqlite, [
        `INSERT INTO idempotency_records (storage_key, state, request_hash, lease_expires_at, created_at, updated_at)
         VALUES ('lease-key', 'pending', 'old-hash', '${expiredLease}', '${stamp}', '${stamp}')`,
      ]);
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [IDEM_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaIdempotencyStore(client.prisma);
      expect(
        await prismaStore.claim({ key: "lease-key", requestHash: "new-hash", leaseMs: 60_000 }),
      ).toBe(true);
      const record = await prismaStore.get("lease-key");
      expect(record?.state).toBe("pending");
      expect(record?.requestHash).toBe("new-hash");
      expect(record!.leaseExpiresAt!).toBeGreaterThan(Date.now() - 1_000);
    });
  });
});