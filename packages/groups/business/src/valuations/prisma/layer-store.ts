import type { PrismaClientLike } from "@eristack/prisma";
import type { CostLayer } from "../core/methods.js";
import type { LayerStore, ValuationKey } from "../core/create-valuations.js";
import { decimalStringFromPrisma } from "./prisma-decimal.js";

export type EristackValCostLayerRow = {
  keyId: string;
  id: string;
  qty: string;
  unitCostAmount: string | { toString(): string } | null;
  currency: string;
  receivedAt: string;
  expiresAt: string | null;
  sort: number;
};

export type EristackValCostLayerDelegate = {
  findMany(args: {
    where: { keyId: string };
    orderBy: { sort: "asc" };
  }): Promise<EristackValCostLayerRow[]>;
  deleteMany(args: { where: { keyId: string } }): Promise<{ count: number }>;
  createMany(args: { data: EristackValCostLayerRow[] }): Promise<unknown>;
};

export type ValuationLayerPrismaClient = PrismaClientLike & {
  eristackValCostLayer: EristackValCostLayerDelegate;
};

function keyId(key: ValuationKey): string {
  return `${key.productId}:${key.lotId ?? "_"}:${key.currency}`;
}

export function createPrismaLayerStore(
  prisma: ValuationLayerPrismaClient,
): LayerStore {
  return {
    async get(key) {
      const rows = await prisma.eristackValCostLayer.findMany({
        where: { keyId: keyId(key) },
        orderBy: { sort: "asc" },
      });
      return rows.map((row): CostLayer => {
        const unitCost = decimalStringFromPrisma(row.unitCostAmount);
        if (unitCost === null) {
          throw new Error("cost layer row missing unitCostAmount");
        }
        return {
          id: row.id,
          qty: row.qty,
          unitCost,
          currency: row.currency,
          receivedAt: row.receivedAt,
          expiresAt: row.expiresAt ?? undefined,
        };
      });
    },

    async set(key, layers) {
      const kid = keyId(key);
      await prisma.eristackValCostLayer.deleteMany({ where: { keyId: kid } });
      if (layers.length === 0) return;
      await prisma.eristackValCostLayer.createMany({
        data: layers.map((layer, sort) => ({
          keyId: kid,
          id: layer.id,
          qty: layer.qty,
          unitCostAmount: layer.unitCost,
          currency: layer.currency,
          receivedAt: layer.receivedAt,
          expiresAt: layer.expiresAt ?? null,
          sort,
        })),
      });
    },
  };
}