import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import { openPrisma } from "../src/index.js";

const EPOCH_FRAGMENT = fileURLToPath(
  new URL("../../runtime/prisma/epoch.prisma", import.meta.url),
);

describe.skipIf(!canUsePrisma())("openPrisma sqlite harness", () => {
  it("wires PrismaBetterSqlite3 via openPrisma", async () => {
    const { prisma: generatedClient, dbFile, cleanup } =
      await createPrismaSqliteTestClient({ fragments: [EPOCH_FRAGMENT] });
    const PrismaClient = generatedClient.constructor as new (options?: {
      adapter?: unknown;
    }) => typeof generatedClient;
    await generatedClient.$disconnect();

    const opened = await openPrisma({
      PrismaClient,
      dialect: "sqlite",
      url: dbFile,
    });
    const row = await opened.prisma.eristackEpochCounter.upsert({
      where: { scope: "health" },
      create: { scope: "health", value: 1 },
      update: { value: { increment: 1 } },
    });
    expect(row.value).toBe(1);
    await opened.close();
    cleanup();
  });
});