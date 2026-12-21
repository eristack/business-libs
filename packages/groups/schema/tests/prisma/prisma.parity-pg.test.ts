import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { comparePostgresSchemas } from "../../src/db/parity/compare-postgres.js";
import {
  buildTableSetIr,
  prismaManifestAreas,
} from "../coverage/manifest-prisma-areas.js";
import { KNOWN_DIFFS } from "./known-diffs.js";

const here = dirname(fileURLToPath(import.meta.url));
const stubs = join(here, "../stubs");

const pgUrl = process.env.ERISTACK_PRISMA_TEST_PG_URL;

describe("prisma vs drizzle postgres DDL parity", () => {
  it.skipIf(!pgUrl)(
    "manifest areas match drizzle-generated pgsql columns, keys, and indexes",
    async () => {
      const allDiffs: string[] = [];

      for (const area of prismaManifestAreas) {
        const ir = buildTableSetIr(area);
        const report = await comparePostgresSchemas({
          url: pgUrl!,
          tables: ir,
          modelNames: area.modelNames,
          knownDifferences: KNOWN_DIFFS,
          idColumn: {
            module: join(stubs, "entity-id-drizzle.ts"),
            name: "entityIdColumn",
          },
          moneyAmountColumn: {
            module: join(stubs, "money-drizzle.ts"),
            name: "moneyAmountColumn",
          },
        });
        allDiffs.push(...report.differences);
      }

      expect(allDiffs).toEqual([]);
    },
    120_000,
  );
});