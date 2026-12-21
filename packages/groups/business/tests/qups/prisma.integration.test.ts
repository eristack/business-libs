import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { Money } from "@eristack/primitives/money";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import { PricingLine, createQups, fieldsForTruth } from "../../src/qups/index.js";
import { createMemoryPricingLineStore } from "../../src/qups/testing/index.js";
import {
  createDrizzlePricingProfileStore,
  createQupsProfileTables,
} from "../../src/qups/drizzle/index.js";
import { createPrismaPricingProfileStore } from "../../src/qups/prisma/index.js";

const QUPS_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/qups.sqlite.prisma",
);

const PROFILE_PG_CROSS = "01950000-0000-7000-8000-0000000000c0";

describe.skipIf(!canUsePrisma())("qups prisma profile store integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("round-trips profile and applies default tax on saved lines", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [QUPS_FRAGMENT] });
    const profiles = createPrismaPricingProfileStore(client.prisma);

    const qups = createQups({
      profiles,
      lines: createMemoryPricingLineStore(),
      idFactory: () => generateEntityId(),
      clock: () => new Date("2026-01-01T00:00:00.000Z"),
    });

    const profile = await qups.registerProfile({
      entityKey: "invoice_line",
      defaultCurrencyCode: "USD",
      defaultTruth: "unitPrice+subtotal",
      defaultTaxRatePercent: "10",
      allowedModifierKinds: ["discount"],
      fields: fieldsForTruth("unitPrice+subtotal"),
    });

    const loaded = await qups.getProfileById(profile.id);
    expect(loaded?.defaultTaxRatePercent).toBe("10");
    expect(loaded?.allowedModifierKinds).toEqual(["discount"]);

    const line = PricingLine.of({
      qups: {
        truth: "unitPrice+subtotal",
        unitPrice: Money.of("5", "USD"),
        subtotal: Money.of("20", "USD"),
      },
      modifiers: [{ kind: "discount", type: "percent", percent: "10" }],
      tax: { ratePercent: loaded!.defaultTaxRatePercent! },
    });

    const record = await qups.saveLine({
      ownerKey: "inv_1",
      profileId: profile.id,
      line,
      position: 0,
    });

    expect(record.taxRatePercent).toBe("10");
    expect(Number(record.grossAmount)).toBeGreaterThan(0);
  });

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("reads profiles written by the Drizzle adapter in the same schema", async () => {
        client = await createPrismaSqliteTestClient({ fragments: [QUPS_FRAGMENT] });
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
          const profileTables = createQupsProfileTables("pgsql");
          const drizzleProfiles = createDrizzlePricingProfileStore({
            db,
            tables: profileTables,
          });
          await drizzleProfiles.save({
            id: PROFILE_PG_CROSS,
            entityKey: "invoice",
            defaultTruth: "unitPrice",
            defaultCurrencyCode: "USD",
            fields: [],
            active: true,
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
            updatedAt: new Date("2026-01-01T00:00:00.000Z"),
          });

          const prismaProfiles = createPrismaPricingProfileStore(client.prisma);
          const loaded = await prismaProfiles.findById(PROFILE_PG_CROSS);
          expect(loaded?.entityKey).toBe("invoice");
        } finally {
          await pool.end();
        }
      });
    },
  );
});