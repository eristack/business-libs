import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { canUsePrisma } from "@internal/test-harness";
import { compareSqliteInterop } from "../../src/db/parity/compare-sqlite.js";
import {
  buildTableSetIr,
  prismaManifestAreas,
} from "../manifests/manifest-prisma-areas.js";

const here = dirname(fileURLToPath(import.meta.url));
const stubs = join(here, "../stubs");

describe("sqlite drizzle/prisma physical interop", () => {
  const skip = !canUsePrisma();

  it.skipIf(skip)(
    "manifest areas round-trip with 0 column differences",
    async () => {
      const allDiffs: string[] = [];
      for (const area of prismaManifestAreas) {
        const ir = buildTableSetIr(area);
        const report = await compareSqliteInterop({
          tables: ir,
          modelNames: area.modelNames,
          idColumn: {
            module: join(stubs, "entity-id-drizzle.ts"),
            name: "entityIdColumn",
          },
        });
        allDiffs.push(...report.differences);
      }
      expect(allDiffs).toEqual([]);
    },
    300_000,
  );
});