import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import { openPrisma } from "../src/index.js";

const EPOCH_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures/tz-probe.sqlite.prisma",
);

describe.skipIf(!canUsePrisma())("openPrisma sqlite harness", () => {
  it("wires PrismaBetterSqlite3 via openPrisma", async () => {
    const dbFile = path.join(mkdtempSync(path.join(tmpdir(), "eristack-open-prisma-")), "test.sqlite");
    const { prisma: generatedClient, cleanup } = await createPrismaSqliteTestClient({
      fragments: [EPOCH_FRAGMENT],
      sqlitePath: dbFile,
    });
    const PrismaClient = generatedClient.constructor as new (options?: {
      adapter?: unknown;
    }) => typeof generatedClient;
    await generatedClient.$disconnect();

    const opened = await openPrisma({
      PrismaClient,
      dialect: "sqlite",
      url: dbFile,
    });
    const at = new Date("2026-01-01T00:00:00.000Z");
    const row = await opened.prisma.eristackTzProbe.upsert({
      where: { id: "health" },
      create: { id: "health", at },
      update: { at },
    });
    expect(row.at.getTime()).toBe(at.getTime());
    await opened.close();
    cleanup();
  });
});