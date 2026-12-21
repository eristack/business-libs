import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { Money } from "@eristack/primitives/money";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import { createFinancialLedger } from "../../src/financial-ledger/index.js";
import {
  createDrizzleLedgerStore,
  createHashChainedLedgerTables,
} from "../../src/financial-ledger/drizzle/index.js";
import { createPrismaLedgerStore } from "../../src/financial-ledger/prisma/index.js";

const HCL_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/hash-chained-ledger.sqlite.prisma",
);

describe.skipIf(!canUsePrisma())("financial-ledger prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("posts multi-currency entries and verifies chains", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [HCL_FRAGMENT] });
    const fin = createFinancialLedger({
      store: createPrismaLedgerStore(client.prisma),
    });

    await fin.post({
      accountId: "1000",
      currency: "USD",
      openingBalance: Money.of("0", "USD"),
      inAmount: Money.of("100.00", "USD"),
      entryType: "journal",
      entryTypeId: "jv-usd-1",
    });
    await fin.post({
      accountId: "1000",
      currency: "USD",
      outAmount: "25.50",
      entryType: "journal",
      entryTypeId: "jv-usd-2",
    });

    await fin.post({
      accountId: "2000",
      currency: "EUR",
      openingBalance: Money.of("0", "EUR"),
      inAmount: Money.of("50.00", "EUR"),
      entryType: "journal",
      entryTypeId: "jv-eur-1",
    });

    const usdSnap = await fin.snapshot("1000", "USD");
    expect(usdSnap?.balance).toBe("74.5");
    const eurSnap = await fin.snapshot("2000", "EUR");
    expect(eurSnap?.balance).toBe("50");

    expect((await fin.verify("1000", "USD")).ok).toBe(true);
    expect((await fin.verify("2000", "EUR")).ok).toBe(true);
  });

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("reads balances written by the Drizzle adapter in the same schema", async () => {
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
          const drizzleFin = createFinancialLedger({
            store: createDrizzleLedgerStore({ db, tables }),
          });
          await drizzleFin.post({
            accountId: "1100",
            currency: "USD",
            openingBalance: Money.of("0", "USD"),
            inAmount: Money.of("42.00", "USD"),
            entryType: "journal",
            entryTypeId: "jv-pg-cross",
          });

          const prismaFin = createFinancialLedger({
            store: createPrismaLedgerStore(client.prisma),
          });
          const snap = await prismaFin.snapshot("1100", "USD");
          expect(snap?.balance).toBe("42");
        } finally {
          await pool.end();
        }
      });
    },
  );
});