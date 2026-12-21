import { asc, eq } from "drizzle-orm";
import type { CostLayer } from "../core/methods.js";
import type { LayerStore, ValuationKey } from "../core/create-valuations.js";
import type { ValuationLayerTable } from "./tables.js";

type Db = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  select: (...args: any[]) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  insert: (...args: any[]) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete: (...args: any[]) => any;
};

function keyId(key: ValuationKey): string {
  return `${key.productId}:${key.lotId ?? "_"}:${key.currency}`;
}

/** Durable cost-layer store — default for apps (with Postgres on Vercel). */
export function createDrizzleLayerStore(options: {
  db: Db;
  table: ValuationLayerTable;
}): LayerStore {
  const { db, table: t } = options;
  return {
    async get(key) {
      const rows = await db
        .select()
        .from(t)
        .where(eq(t.keyId, keyId(key)))
        .orderBy(asc(t.sort));
      return (rows as Array<{
        id: string;
        qty: string;
        unitCostAmount: string;
        currency: string;
        receivedAt: string;
        expiresAt: string | null;
      }>).map(
        (row): CostLayer => ({
          id: row.id,
          qty: row.qty,
          unitCost: row.unitCostAmount,
          currency: row.currency,
          receivedAt: row.receivedAt,
          expiresAt: row.expiresAt ?? undefined,
        }),
      );
    },
    async set(key, layers) {
      const kid = keyId(key);
      await db.delete(t).where(eq(t.keyId, kid));
      if (layers.length === 0) return;
      await db.insert(t).values(
        layers.map((layer, sort) => ({
          keyId: kid,
          id: layer.id,
          qty: layer.qty,
          unitCostAmount: layer.unitCost,
          currency: layer.currency,
          receivedAt: layer.receivedAt,
          expiresAt: layer.expiresAt ?? null,
          sort,
        })),
      );
    },
  };
}