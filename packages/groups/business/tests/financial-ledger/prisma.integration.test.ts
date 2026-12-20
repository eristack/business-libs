import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { Money } from "@eristack/primitives/money";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import { createFinancialLedger } from "../../src/financial-ledger/index.js";
import { createPrismaLedgerStore } from "../../src/financial-ledger/prisma/index.js";

const HCL_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/hash-chained-ledger.prisma",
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
});