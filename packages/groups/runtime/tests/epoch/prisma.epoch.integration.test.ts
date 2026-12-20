import { mkdtempSync } from "node:fs";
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
import { createEpoch } from "../../src/epoch/index.js";
import { StaleEpochError } from "../../src/epoch/core/errors.js";
import {
  createDrizzleEpochStore,
  createEpochTables,
} from "../../src/epoch/drizzle/index.js";
import { createPrismaEpochStore } from "../../src/epoch/prisma/index.js";

const EPOCH_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/epoch.prisma",
);

const EPOCH_DDL = [
  `CREATE TABLE epoch_counters (
    scope TEXT PRIMARY KEY,
    value INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT
  )`,
];

describe.skipIf(!canUsePrisma())("epoch prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("bump and bumpMany via Prisma store", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [EPOCH_FRAGMENT] });
    const epoch = createEpoch({
      store: createPrismaEpochStore(client.prisma),
    });

    expect(await epoch.current("orders")).toBe(0);
    expect(await epoch.bump("orders")).toBe(1);
    expect(await epoch.current("orders")).toBe(1);

    await epoch.bumpMany(["jobs", "cost-sheets", "dashboard"]);
    expect(await epoch.current("jobs")).toBe(1);
    expect(await epoch.current("cost-sheets")).toBe(1);
    expect(await epoch.current("dashboard")).toBe(1);
  });

  it("throws StaleEpochError on optimistic bump mismatch", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [EPOCH_FRAGMENT] });
    const epoch = createEpoch({
      store: createPrismaEpochStore(client.prisma),
    });
    await epoch.bump("products");
    await expect(epoch.bump("products", { expected: 0 })).rejects.toBeInstanceOf(
      StaleEpochError,
    );
  });

  it("concurrent bumps are atomic", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [EPOCH_FRAGMENT] });
    const epoch = createEpoch({
      store: createPrismaEpochStore(client.prisma),
    });
    const n = 20;
    await Promise.all(Array.from({ length: n }, () => epoch.bump("concurrent")));
    expect(await epoch.current("concurrent")).toBe(n);
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma table parity", () => {
    it("reads rows written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "epoch-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, EPOCH_DDL);

      const tables = createEpochTables("sqlite");
      const drizzleEpoch = createEpoch({
        store: createDrizzleEpochStore({ db: drizzleHandle.db, tables }),
      });
      await drizzleEpoch.bump("orders");
      await drizzleEpoch.bump("orders");
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [EPOCH_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaEpoch = createEpoch({
        store: createPrismaEpochStore(client.prisma),
      });
      expect(await prismaEpoch.current("orders")).toBe(2);
    });
  });
});