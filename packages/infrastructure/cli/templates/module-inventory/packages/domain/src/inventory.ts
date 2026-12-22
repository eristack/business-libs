import { d } from "@eristack/business/hash-chained-ledger";
import { locationIdFromParts } from "@eristack/business/stock-movement";
import {
  issueFromLayers,
  receiveIntoLayers,
  type CostLayer,
  type ValuationKey,
  type ValuationMethod,
} from "@eristack/business/valuations";
import { convertUom, uomQty } from "@eristack/primitives/uom";

export const COSTING_METHOD = "{{costing}}" as ValuationMethod;

export const COSTING_METHODS: ValuationMethod[] = [
  "fifo",
  "lifo",
  "fefo",
  "hifo",
  "lofo",
  "movingAverage",
  "weightedAverage",
  "standardCost",
];

export type InventoryItem = {
  id: string;
  name: string;
  uom: string;
  standardUnitCost: string | null;
};

export class InsufficientStockError extends Error {
  readonly code = "BUSINESS_POLICY_DENIED";
  readonly status = 409;

  constructor(message = "Issue quantity exceeds on-hand stock") {
    super(message);
    this.name = "InsufficientStockError";
  }
}

export class InventoryValidationError extends Error {
  readonly code = "VALIDATION_ERROR";
  readonly status = 400;

  constructor(message: string) {
    super(message);
    this.name = "InventoryValidationError";
  }
}

export function isInsufficientStockMessage(message: string): boolean {
  return (
    message.includes("Insufficient quantity") ||
    message.includes("Insufficient qty")
  );
}

export function qtyInBaseUnit(qty: string, unit: string, baseUom: string): string {
  if (typeof qty !== "string" || typeof unit !== "string") {
    throw new InventoryValidationError("qty and unit must be strings");
  }
  return convertUom(uomQty(qty, unit), baseUom).amount;
}

export async function inventoryLocationId(input: {
  warehouseId: string;
  binId?: string;
}): Promise<string> {
  const parts = [{ key: "warehouseId", value: input.warehouseId }];
  if (input.binId?.trim()) {
    parts.push({ key: "binId", value: input.binId.trim() });
  }
  return locationIdFromParts(parts);
}

export function valuationKey(input: {
  itemId: string;
  lotId: string;
  currency: string;
}): ValuationKey {
  return {
    productId: input.itemId,
    lotId: input.lotId,
    currency: input.currency,
  };
}

export function onHandFromLayers(layers: CostLayer[]): string {
  return layers.reduce((sum, layer) => d(sum).plus(d(layer.qty)).toFixed(), "0");
}

export function assertQtyAvailable(onHand: string, qty: string): void {
  if (d(qty).lte(0)) {
    throw new InventoryValidationError("qty must be > 0");
  }
  if (d(onHand).lt(d(qty))) {
    throw new InsufficientStockError();
  }
}

export type CostingReceipt = {
  qty: string;
  unitCost: string;
  receivedAt: string;
  layerId: string;
  expiresAt?: string;
  standardUnitCost?: string;
};

/** Same two-receipt data set used by the inventory matrix cells. */
export const MATRIX_RECEIPTS: CostingReceipt[] = [
  {
    qty: "10",
    unitCost: "5",
    receivedAt: "2026-01-01T00:00:00.000Z",
    layerId: "layer-a",
    expiresAt: "2026-06-01T00:00:00.000Z",
    standardUnitCost: "7",
  },
  {
    qty: "10",
    unitCost: "8",
    receivedAt: "2026-02-01T00:00:00.000Z",
    layerId: "layer-b",
    expiresAt: "2026-03-01T00:00:00.000Z",
    standardUnitCost: "7",
  },
];

export const MATRIX_ISSUE_QTY = "12";

export function issueCostForMethod(
  method: ValuationMethod,
  receipts: CostingReceipt[] = MATRIX_RECEIPTS,
  issueQty: string = MATRIX_ISSUE_QTY,
): string {
  let layers: CostLayer[] = [];
  for (const receipt of receipts) {
    const blend =
      method === "movingAverage" || method === "weightedAverage";
    const next = receiveIntoLayers({
      layers,
      method,
      qty: receipt.qty,
      unitCost: receipt.unitCost,
      currency: "USD",
      receivedAt: receipt.receivedAt,
      layerId: blend ? receipts[0]!.layerId : receipt.layerId,
      expiresAt: receipt.expiresAt,
      standardUnitCost: receipt.standardUnitCost,
    });
    layers = next.layers;
  }
  return issueFromLayers({ layers, method, qty: issueQty }).totalCost;
}

export const EXPECTED_MATRIX_ISSUE_COST: Record<string, string> = {
  fifo: "66",
  lifo: "90",
  fefo: "90",
  hifo: "90",
  lofo: "66",
  movingAverage: "78",
  weightedAverage: "78",
  standardCost: "84",
};
