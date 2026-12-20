import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { Money } from "@eristack/primitives/money";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import { PricingLine, createQups, fieldsForTruth } from "../../src/qups/index.js";
import { createMemoryPricingLineStore } from "../../src/qups/testing/index.js";
import { createPrismaPricingProfileStore } from "../../src/qups/prisma/index.js";

const QUPS_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/qups.prisma",
);

describe.skipIf(!canUsePrisma())("qups prisma profile store integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("round-trips profile and applies default tax on saved lines", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [QUPS_FRAGMENT] });
    const profiles = createPrismaPricingProfileStore(client.prisma);

    let n = 0;
    const qups = createQups({
      profiles,
      lines: createMemoryPricingLineStore(),
      idFactory: () => `id_${++n}`,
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
});