import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import {
  createPrismaLayerStore,
  createPrismaLedgerStore,
} from "../../src/valuations/prisma/index.js";
import { generateEntityId } from "@eristack/primitives/entity-id";
import {
  createDrizzleLayerStore,
  createValuationLayerTables,
} from "../../src/valuations/drizzle/index.js";
import { createValuationEngine, type ValuationMethod } from "../../src/valuations/index.js";

const HCL_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/hash-chained-ledger.sqlite.prisma",
);
const VAL_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/valuations.sqlite.prisma",
);

const LAYER_1 = "01950000-0000-7000-8000-000000000001";
const LAYER_A = "01950000-0000-7000-8000-00000000000a";
const LAYER_B = "01950000-0000-7000-8000-00000000000b";
const LAYER_AVG = "01950000-0000-7000-8000-0000000000aa";

type PrismaEngineCtx = {
  engine: ReturnType<typeof createValuationEngine>;
  client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;
  key: { productId: string; lotId: string; currency: string };
};

async function createPrismaEngine(method: ValuationMethod): Promise<PrismaEngineCtx> {
  const client = await createPrismaSqliteTestClient({
    fragments: [HCL_FRAGMENT, VAL_FRAGMENT],
  });
  const engine = createValuationEngine({
    method,
    ledger: { store: createPrismaLedgerStore(client.prisma) },
    layers: createPrismaLayerStore(client.prisma),
  });
  const key = { productId: "SKU-1", lotId: "L1", currency: "USD" };
  return { engine, client, key };
}

describe.skipIf(!canUsePrisma())("valuations prisma integration", () => {
  const open: PrismaEngineCtx[] = [];

  afterEach(() => {
    while (open.length > 0) {
      open.pop()!.client.cleanup();
    }
  });

  async function track(method: ValuationMethod) {
    const ctx = await createPrismaEngine(method);
    open.push(ctx);
    return ctx;
  }

  async function assertChains(
    engine: PrismaEngineCtx["engine"],
    key: PrismaEngineCtx["key"],
  ) {
    expect(await engine.verify(key)).toEqual({ qty: true, value: true });
  }

  async function seedTwoLayerReceipts(
    engine: PrismaEngineCtx["engine"],
    key: PrismaEngineCtx["key"],
    method: ValuationMethod,
  ) {
    const blendLayer =
      method === "movingAverage" || method === "weightedAverage";
    await engine.receive({
      key,
      qty: "10",
      unitCost: "2",
      entryTypeId: "po-1",
      layerId: LAYER_A,
      receivedAt: "2026-01-01T00:00:00.000Z",
      expiresAt: method === "fefo" ? "2026-06-01T00:00:00.000Z" : undefined,
      standardUnitCost: method === "standardCost" ? "2.50" : undefined,
    });
    await engine.receive({
      key,
      qty: "10",
      unitCost: "3",
      entryTypeId: "po-2",
      layerId: blendLayer ? LAYER_A : LAYER_B,
      receivedAt: "2026-02-01T00:00:00.000Z",
      expiresAt: method === "fefo" ? "2026-03-01T00:00:00.000Z" : undefined,
      standardUnitCost: method === "standardCost" ? "2.50" : undefined,
    });
  }

  const REMAINING_METHODS: ValuationMethod[] = [
    "hifo",
    "lofo",
    "weightedAverage",
    "standardCost",
    "specificIdentification",
  ];

  it("fifo persists layers and posts qty/value chains via Prisma", async () => {
    const { engine, key } = await track("fifo");

    await engine.receive({
      key,
      qty: "10",
      unitCost: "5",
      entryTypeId: "po-1",
      layerId: LAYER_1,
    });
    const issued = await engine.issue({
      key,
      qty: "4",
      entryTypeId: "so-1",
    });

    expect(issued.result.totalCost).toBe("20");
    const stored = await engine.layers(key);
    expect(stored).toHaveLength(1);
    expect(stored[0]?.qty).toBe("6");
    await assertChains(engine, key);
  });

  it("lifo issues newest layer first through Prisma stores", async () => {
    const { engine, key } = await track("lifo");
    await seedTwoLayerReceipts(engine, key, "lifo");

    const issued = await engine.issue({ key, qty: "5", entryTypeId: "so-1" });
    expect(issued.result.totalCost).toBe("15");
    expect(issued.result.picks[0]?.layerId).toBe(LAYER_B);
    await assertChains(engine, key);
  });

  it("movingAverage blends cost on a single Prisma layer row set", async () => {
    const { engine, key } = await track("movingAverage");

    await engine.receive({
      key,
      qty: "10",
      unitCost: "2",
      entryTypeId: "po-1",
      layerId: LAYER_AVG,
      receivedAt: "2026-01-01T00:00:00.000Z",
    });
    await engine.receive({
      key,
      qty: "10",
      unitCost: "4",
      entryTypeId: "po-2",
      layerId: LAYER_AVG,
      receivedAt: "2026-02-01T00:00:00.000Z",
    });

    const issued = await engine.issue({ key, qty: "5", entryTypeId: "so-1" });
    expect(issued.result.totalCost).toBe("15");
    await assertChains(engine, key);
  });

  it("fefo respects expiresAt with Prisma layer persistence", async () => {
    const { engine, key } = await track("fefo");
    await seedTwoLayerReceipts(engine, key, "fefo");

    const issued = await engine.issue({ key, qty: "11", entryTypeId: "so-1" });
    expect(issued.result.picks[0]?.layerId).toBe(LAYER_B);
    expect(issued.result.totalCost).toBe("32");
    await assertChains(engine, key);
  });

  it.each(REMAINING_METHODS)(
    "%s receive/issue through Prisma stores",
    async (method) => {
      const { engine, key } = await track(method);
      await seedTwoLayerReceipts(engine, key, method);

      const issued =
        method === "specificIdentification"
          ? await engine.issue({
              key,
              qty: "5",
              entryTypeId: "so-1",
              layerId: LAYER_A,
            })
          : await engine.issue({ key, qty: "5", entryTypeId: "so-1" });

      expect(Number(issued.result.totalCost)).toBeGreaterThan(0);
      expect(issued.result.picks.length).toBeGreaterThan(0);
      await assertChains(engine, key);
    },
  );

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("reads cost layers written by the Drizzle adapter in the same schema", async () => {
        const client = await createPrismaSqliteTestClient({
          fragments: [VAL_FRAGMENT],
        });
        try {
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
          const db = drizzle(pool);
          const layerTable = createValuationLayerTables("pgsql");
          const drizzleLayers = createDrizzleLayerStore({ db, table: layerTable });
          const key = { productId: "SKU-PG", lotId: "L1", currency: "USD" };
          await drizzleLayers.set(key, [
            {
              id: generateEntityId(),
              qty: "3",
              unitCost: "2.50",
              currency: "USD",
              receivedAt: "2026-01-01T00:00:00.000Z",
            },
          ]);

          const prismaLayers = createPrismaLayerStore(client.prisma);
          const layers = await prismaLayers.get(key);
          expect(layers).toHaveLength(1);
          expect(layers[0]?.qty).toBe("3");
          await pool.end();
        } finally {
          client.cleanup();
        }
      });
    },
  );
});