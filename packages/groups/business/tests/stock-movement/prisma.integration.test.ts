import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import { createStockMovement } from "../../src/stock-movement/index.js";
import {
  createDrizzleLedgerStore,
  createHashChainedLedgerTables,
} from "../../src/stock-movement/drizzle/index.js";
import { createPrismaLedgerStore } from "../../src/stock-movement/prisma/index.js";

const HCL_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/hash-chained-ledger.sqlite.prisma",
);

describe.skipIf(!canUsePrisma())("stock-movement prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("appends multi-lot movements and verifies chains", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [HCL_FRAGMENT] });
    const stock = createStockMovement({
      store: createPrismaLedgerStore(client.prisma),
    });
    const locationId = "loc-wh-a";

    await stock.append({
      locationId,
      lotId: "LOT-1",
      ownerId: "SKU-1",
      openingBalance: "0",
      inAmount: "100",
      entryType: "receipt",
      entryTypeId: "gr-1",
    });
    await stock.append({
      locationId,
      lotId: "LOT-2",
      ownerId: "SKU-1",
      openingBalance: "0",
      inAmount: "50",
      entryType: "receipt",
      entryTypeId: "gr-2",
    });
    await stock.append({
      locationId,
      lotId: "LOT-1",
      ownerId: "SKU-1",
      outAmount: "30",
      entryType: "issue",
      entryTypeId: "gi-1",
    });

    const snap1 = await stock.snapshot({
      locationId,
      lotId: "LOT-1",
      ownerId: "SKU-1",
    });
    const snap2 = await stock.snapshot({
      locationId,
      lotId: "LOT-2",
      ownerId: "SKU-1",
    });
    expect(snap1?.balance).toBe("70");
    expect(snap2?.balance).toBe("50");
    expect(
      (
        await stock.verify({
          locationId,
          lotId: "LOT-1",
          ownerId: "SKU-1",
        })
      ).ok,
    ).toBe(true);
    expect(
      (
        await stock.verify({
          locationId,
          lotId: "LOT-2",
          ownerId: "SKU-1",
        })
      ).ok,
    ).toBe(true);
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
          const drizzleStock = createStockMovement({
            store: createDrizzleLedgerStore({ db, tables }),
          });
          const locationId = "loc-pg-cross";
          await drizzleStock.append({
            locationId,
            lotId: "LOT-PG",
            ownerId: "SKU-PG",
            openingBalance: "0",
            inAmount: "9",
            entryType: "receipt",
            entryTypeId: "gr-pg",
          });

          const prismaStock = createStockMovement({
            store: createPrismaLedgerStore(client.prisma),
          });
          const snap = await prismaStock.snapshot({
            locationId,
            lotId: "LOT-PG",
            ownerId: "SKU-PG",
          });
          expect(snap?.balance).toBe("9");
        } finally {
          await pool.end();
        }
      });
    },
  );
});