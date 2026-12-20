import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import { createStockMovement } from "../../src/stock-movement/index.js";
import { createPrismaLedgerStore } from "../../src/stock-movement/prisma/index.js";

const HCL_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/hash-chained-ledger.prisma",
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
});