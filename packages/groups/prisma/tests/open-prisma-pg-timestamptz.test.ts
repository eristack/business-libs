import path from "node:path";
import { fileURLToPath } from "node:url";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import { afterEach, describe, expect, it } from "vitest";
import { openPrisma } from "../src/index.js";

const pgUrl = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const here = path.dirname(fileURLToPath(import.meta.url));
const PG_FRAGMENT = path.join(here, "fixtures/tz-probe.postgresql.prisma");
const instantIso = "2026-01-15T10:30:45.123Z";
const expectedMs = Date.parse(instantIso);

describe.skipIf(!pgUrl || !canUsePrisma())("openPrisma postgres timestamptz session UTC", () => {
  const envSnapshot = { ...process.env };

  afterEach(() => {
    process.env = { ...envSnapshot };
  });

  for (const tz of ["UTC", "Asia/Jakarta"] as const) {
    it(`reads correct instant when TZ=${tz}`, async () => {
      process.env.TZ = tz;

      const { prisma: seeded, cleanup } = await createPrismaSqliteTestClient({
        fragments: [PG_FRAGMENT],
      });
      const schemaRows = await seeded.$queryRaw<{ current_schema: string }[]>`
        SELECT current_schema()
      `;
      const pgSchema = schemaRows[0]!.current_schema;
      await seeded.eristackTzProbe.deleteMany();
      await seeded.eristackTzProbe.create({
        data: { id: "probe", at: new Date(instantIso) },
      });
      const PrismaClient = seeded.constructor as new (options?: {
        adapter?: unknown;
      }) => typeof seeded;
      await seeded.$disconnect();

      const opened = await openPrisma({
        PrismaClient,
        dialect: "pgsql",
        url: pgUrl,
        pgSchema,
      });
      try {
        const row = await opened.prisma.eristackTzProbe.findUnique({ where: { id: "probe" } });
        expect(row?.at.getTime()).toBe(expectedMs);
      } finally {
        await opened.close();
        cleanup();
      }
    });
  }
});