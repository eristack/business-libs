import { entityIdFactory } from "@eristack/primitives/entity-id";
import { Money } from "@eristack/primitives/money";
import {
  createHashChainedLedger,
  type CreateHashChainedLedgerOptions,
  type HashChainedLedger,
  type LedgerEntry,
} from "../../hash-chained-ledger/index.js";
import { ValuationLayerIdInvalidError } from "./errors.js";
import {
  issueFromLayers,
  receiveIntoLayers,
  type CostLayer,
  type IssueResult,
  type ValuationMethod,
} from "./methods.js";

const VALUATION_LAYER_ID_MAX_LENGTH = 64;

function assertValuationLayerId(id: string): void {
  if (
    id.length === 0 ||
    id.length > VALUATION_LAYER_ID_MAX_LENGTH ||
    id !== id.trim()
  ) {
    throw new ValuationLayerIdInvalidError(
      `Valuation layer id must be a non-empty trimmed string of at most ${VALUATION_LAYER_ID_MAX_LENGTH} characters`,
    );
  }
}

export type ValuationKey = {
  productId: string;
  lotId?: string;
  currency: string;
};

export function valuationChainId(
  key: ValuationKey,
  kind: "qty" | "value",
): string {
  const lot = key.lotId?.trim() || "_";
  return `val:${kind}:${key.productId}:${lot}:${key.currency}`;
}

export type LayerStore = {
  get(key: ValuationKey): Promise<CostLayer[]>;
  set(key: ValuationKey, layers: CostLayer[]): Promise<void>;
};

export type ValuationEngine = {
  ledger: HashChainedLedger;
  method: ValuationMethod;
  receive(input: {
    key: ValuationKey;
    qty: string;
    unitCost: string;
    entryTypeId: string;
    /** Derives ledger idempotency keys `${operationId}:qty` and `:value`. */
    operationId?: string;
    receivedAt?: string;
    layerId?: string;
    expiresAt?: string;
    standardUnitCost?: string;
  }): Promise<{
    layers: CostLayer[];
    qtyEntry: LedgerEntry;
    valueEntry: LedgerEntry;
  }>;
  issue(input: {
    key: ValuationKey;
    qty: string;
    entryTypeId: string;
    operationId?: string;
    layerId?: string;
  }): Promise<{
    result: IssueResult;
    qtyEntry: LedgerEntry;
    valueEntry: LedgerEntry;
  }>;
  layers(key: ValuationKey): Promise<CostLayer[]>;
  verify(key: ValuationKey): Promise<{ qty: boolean; value: boolean }>;
};

export function createValuationEngine(options: {
  method: ValuationMethod;
  ledger: CreateHashChainedLedgerOptions;
  layers: LayerStore;
  idFactory?: () => string;
  now?: () => Date;
}): ValuationEngine {
  const ledger = createHashChainedLedger(options.ledger);
  const idFactory = options.idFactory ?? entityIdFactory;
  const now = options.now ?? (() => new Date());
  const method = options.method;

  return {
    ledger,
    method,

    async receive(input) {
      const layers = await options.layers.get(input.key);
      const receivedAt = input.receivedAt ?? now().toISOString();
      const layerId = input.layerId ?? idFactory();
      assertValuationLayerId(layerId);
      const next = receiveIntoLayers({
        layers,
        method,
        qty: input.qty,
        unitCost: input.unitCost,
        currency: input.key.currency,
        receivedAt,
        layerId,
        expiresAt: input.expiresAt,
        standardUnitCost: input.standardUnitCost,
      });
      await options.layers.set(input.key, next.layers);

      const tipQty = await ledger.tip(valuationChainId(input.key, "qty"));
      const tipVal = await ledger.tip(valuationChainId(input.key, "value"));
      const valueIn = Money.of(input.unitCost, input.key.currency)
        .multiply(input.qty)
        .toJSON().amount;

      const op = input.operationId ?? input.entryTypeId;
      const qtyEntry = await ledger.append({
        chainId: valuationChainId(input.key, "qty"),
        openingBalance: tipQty ? undefined : "0",
        inAmount: input.qty,
        entryType: "receive",
        entryTypeId: input.entryTypeId,
        idempotencyKey: `${op}:qty`,
        meta: {
          method,
          productId: input.key.productId,
          lotId: input.key.lotId ?? null,
        },
      });
      const valueEntry = await ledger.append({
        chainId: valuationChainId(input.key, "value"),
        openingBalance: tipVal ? undefined : "0",
        inAmount: valueIn,
        entryType: "receive",
        entryTypeId: input.entryTypeId,
        idempotencyKey: `${op}:value`,
        meta: {
          method,
          unitCost: input.unitCost,
          averageUnitCost: next.averageUnitCost ?? null,
        },
      });
      return { layers: next.layers, qtyEntry, valueEntry };
    },

    async issue(input) {
      const layers = await options.layers.get(input.key);
      const result = issueFromLayers({
        layers,
        method,
        qty: input.qty,
        layerId: input.layerId,
      });
      await options.layers.set(input.key, result.layers);

      const tipQty = await ledger.tip(valuationChainId(input.key, "qty"));
      const tipVal = await ledger.tip(valuationChainId(input.key, "value"));

      const op = input.operationId ?? input.entryTypeId;
      const qtyEntry = await ledger.append({
        chainId: valuationChainId(input.key, "qty"),
        openingBalance: tipQty ? undefined : "0",
        outAmount: input.qty,
        entryType: "issue",
        entryTypeId: input.entryTypeId,
        idempotencyKey: `${op}:qty`,
        meta: { method, picks: result.picks },
      });
      const valueEntry = await ledger.append({
        chainId: valuationChainId(input.key, "value"),
        openingBalance: tipVal ? undefined : "0",
        outAmount: result.totalCost,
        entryType: "issue",
        entryTypeId: input.entryTypeId,
        idempotencyKey: `${op}:value`,
        meta: { method, picks: result.picks },
      });
      return { result, qtyEntry, valueEntry };
    },

    layers(key) {
      return options.layers.get(key);
    },

    async verify(key) {
      const qty = await ledger.check(valuationChainId(key, "qty"));
      const value = await ledger.check(valuationChainId(key, "value"));
      return { qty: qty.ok, value: value.ok };
    },
  };
}

