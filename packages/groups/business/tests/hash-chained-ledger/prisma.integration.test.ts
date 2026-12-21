import { mkdtempSync, readFileSync } from "node:fs";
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
import {
  ChainTamperedError,
  HashChainedLedgerError,
  createHashChainedLedger,
} from "../../src/hash-chained-ledger/index.js";
import {
  createDrizzleLedgerStore,
  createHashChainedLedgerTables,
} from "../../src/hash-chained-ledger/drizzle/index.js";
import { createPrismaLedgerStore } from "../../src/hash-chained-ledger/prisma/index.js";
import Database from "better-sqlite3";
import {
  expectSqliteIsoText,
  readSqliteRow,
} from "../helpers/sqlite-cross-orm.js";
import { tamperHclEntryHash } from "../../src/hash-chained-ledger/testing/index.js";

const HCL_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/hash-chained-ledger.sqlite.prisma",
);

const HCL_DDL = [
  `CREATE TABLE hcl_entries (
    id TEXT PRIMARY KEY NOT NULL,
    chain_id TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    opening_balance TEXT NOT NULL,
    in_amount TEXT NOT NULL,
    out_amount TEXT NOT NULL,
    adjustment TEXT NOT NULL,
    closing_balance TEXT NOT NULL,
    entry_type TEXT NOT NULL,
    entry_type_id TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    prev_hash TEXT,
    entry_hash TEXT NOT NULL,
    meta_json TEXT,
    idempotency_key TEXT
  )`,
  `CREATE TABLE hcl_snapshots (
    chain_id TEXT PRIMARY KEY NOT NULL,
    sequence INTEGER NOT NULL,
    balance TEXT NOT NULL,
    entry_hash TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX hcl_entries_chain_seq_uq ON hcl_entries (chain_id, sequence)`,
  `CREATE UNIQUE INDEX hcl_entries_idem_uq ON hcl_entries (chain_id, idempotency_key)`,
];

describe.skipIf(!canUsePrisma())("hash-chained-ledger prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;
  let ledger: ReturnType<typeof createHashChainedLedger>;

  afterEach(() => {
    client?.cleanup();
  });

  async function setupLedger() {
    client = await createPrismaSqliteTestClient({ fragments: [HCL_FRAGMENT] });
    ledger = createHashChainedLedger({
      store: createPrismaLedgerStore(client.prisma),
    });
  }

  it("appends, snapshots, and verifies via Prisma store", async () => {
    await setupLedger();

    await ledger.append({
      chainId: "sku:WH1",
      openingBalance: "10",
      inAmount: "5",
      entryType: "receipt",
      entryTypeId: "gr-1",
    });
    await ledger.append({
      chainId: "sku:WH1",
      outAmount: "3",
      entryType: "issue",
      entryTypeId: "gi-1",
    });

    const snap = await ledger.snapshot("sku:WH1");
    expect(snap?.balance).toBe("12");

    const verified = await ledger.verify("sku:WH1");
    expect(verified.ok).toBe(true);
    expect(verified.entries).toBe(2);
  });

  it("rejects tampered entry hash in SQL", async () => {
    await setupLedger();

    await ledger.append({
      chainId: "tamper",
      openingBalance: "0",
      inAmount: "10",
      entryType: "open",
      entryTypeId: "1",
    });
    await ledger.append({
      chainId: "tamper",
      inAmount: "1",
      entryType: "adj",
      entryTypeId: "2",
    });

    if (client.dbFile) {
      const sqlite = new Database(client.dbFile);
      tamperHclEntryHash(sqlite, "tamper", 1);
      sqlite.close();
    } else {
      // Postgres harness: use the Prisma delegate so the adapter schema is targeted (not raw SQL / sqlite).
      await client.prisma.eristackHclEntry.updateMany({
        where: { chainId: "tamper", sequence: 1 },
        data: { entryHash: "deadbeef" },
      });
    }

    const check = await ledger.check("tamper");
    expect(check.ok).toBe(false);
    await expect(ledger.verify("tamper")).rejects.toBeInstanceOf(
      ChainTamperedError,
    );
  });

  it("requires openingBalance on first append", async () => {
    await setupLedger();
    await expect(
      ledger.append({
        chainId: "new-chain",
        inAmount: "1",
        entryType: "receipt",
        entryTypeId: "x",
      }),
    ).rejects.toBeInstanceOf(HashChainedLedgerError);
  });

  it("rejects wrong openingBalance when chain exists", async () => {
    await setupLedger();
    await ledger.append({
      chainId: "c",
      openingBalance: "0",
      inAmount: "5",
      entryType: "open",
      entryTypeId: "1",
    });

    await expect(
      ledger.append({
        chainId: "c",
        openingBalance: "99",
        inAmount: "1",
        entryType: "bad",
        entryTypeId: "2",
      }),
    ).rejects.toThrow(/openingBalance must equal tip/);
  });

  it("verifies empty chain as intact", async () => {
    await setupLedger();
    const verified = await ledger.verify("missing-chain");
    expect(verified.ok).toBe(true);
    expect(verified.entries).toBe(0);
    expect(verified.tipHash).toBeNull();
  });

  it("keeps chain intact after many sequential appends (depth smoke)", async () => {
    await setupLedger();
    await ledger.append({
      chainId: "depth",
      openingBalance: "0",
      inAmount: "1",
      entryType: "open",
      entryTypeId: "0",
    });

    for (let i = 1; i <= 24; i++) {
      await ledger.append({
        chainId: "depth",
        inAmount: "1",
        entryType: "receipt",
        entryTypeId: String(i),
      });
    }

    const snap = await ledger.snapshot("depth");
    expect(snap?.balance).toBe("25");

    const verified = await ledger.verify("depth");
    expect(verified.ok).toBe(true);
    expect(verified.entries).toBe(25);
  });

  it("concurrent appends on one chain stay verifiable (sequence UNIQUE + retry)", async () => {
    await setupLedger();
    await ledger.append({
      chainId: "race",
      openingBalance: "0",
      inAmount: "0",
      entryType: "open",
      entryTypeId: "open",
    });

    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        ledger.append({
          chainId: "race",
          inAmount: "1",
          entryType: "receipt",
          entryTypeId: `parallel-${i}`,
        }),
      ),
    );

    expect(new Set(results.map((e) => e.sequence)).size).toBe(12);
    const verified = await ledger.verify("race");
    expect(verified.ok).toBe(true);
    expect(verified.entries).toBe(13);
  });

  describe.skipIf(!canUseBetterSqlite())("sqlite drizzle ↔ prisma parity", () => {
    it("drizzle write → prisma read", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "hcl-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, HCL_DDL);

      const tables = createHashChainedLedgerTables("sqlite", "hcl");
      const drizzleLedger = createHashChainedLedger({
        store: createDrizzleLedgerStore({ db: drizzleHandle.db, tables }),
      });
      await drizzleLedger.append({
        chainId: "orders",
        openingBalance: "0",
        inAmount: "2",
        entryType: "open",
        entryTypeId: "1",
      });
      await drizzleLedger.append({
        chainId: "orders",
        inAmount: "3",
        entryType: "rcv",
        entryTypeId: "2",
      });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [HCL_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaLedger = createHashChainedLedger({
        store: createPrismaLedgerStore(client.prisma),
      });
      const snap = await prismaLedger.snapshot("orders");
      expect(snap?.balance).toBe("5");
      expect((await prismaLedger.verify("orders")).entries).toBe(2);
      const raw = readSqliteRow(dbFile, "hcl_entries", ["occurred_at"], {
        column: "chain_id",
        value: "orders",
      });
      expectSqliteIsoText(raw, ["occurred_at"]);
    });

    it("prisma write → drizzle read", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "hcl-parity-"));
      const dbFile = path.join(dir, "prisma-write.sqlite");
      const ddlHandle = createTestSqliteDb(dbFile);
      execSql(ddlHandle.sqlite, HCL_DDL);
      ddlHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [HCL_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaLedger = createHashChainedLedger({
        store: createPrismaLedgerStore(client.prisma),
      });
      await prismaLedger.append({
        chainId: "from-prisma",
        openingBalance: "0",
        inAmount: "4",
        entryType: "open",
        entryTypeId: "1",
      });
      const rawPrisma = readSqliteRow(dbFile, "hcl_entries", ["occurred_at"], {
        column: "chain_id",
        value: "from-prisma",
      });
      expectSqliteIsoText(rawPrisma, ["occurred_at"]);

      const drizzleHandle = createTestSqliteDb(dbFile);
      const drizzleLedger = createHashChainedLedger({
        store: createDrizzleLedgerStore({
          db: drizzleHandle.db,
          tables: createHashChainedLedgerTables("sqlite", "hcl"),
        }),
      });
      expect((await drizzleLedger.snapshot("from-prisma"))?.balance).toBe("4");
      drizzleHandle.close();
    });
  });

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("reads snapshots written by the Drizzle adapter in the same schema", async () => {
        client = await createPrismaSqliteTestClient({ fragments: [HCL_FRAGMENT] });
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

        try {
          const db = drizzle(pool);
          const tables = createHashChainedLedgerTables("pgsql", "hcl");
          const drizzleLedger = createHashChainedLedger({
            store: createDrizzleLedgerStore({ db, tables }),
          });
          await drizzleLedger.append({
            chainId: "pg-cross-orm",
            openingBalance: "0",
            inAmount: "7",
            entryType: "open",
            entryTypeId: "open",
          });

          const prismaLedger = createHashChainedLedger({
            store: createPrismaLedgerStore(client.prisma),
          });
          expect((await prismaLedger.snapshot("pg-cross-orm"))?.balance).toBe("7");
        } finally {
          await pool.end();
        }
      });
    },
  );
});