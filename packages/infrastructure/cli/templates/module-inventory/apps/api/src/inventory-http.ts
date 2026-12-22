import type { Express } from "express";
import type { AuthedRequest } from "@eristack/access/jwt-auth/express";
import { createStockMovement } from "@eristack/business/stock-movement";
import {
  createDrizzleLedgerStore as createStockLedgerStore,
} from "@eristack/business/stock-movement/drizzle";
import { createValuationEngine } from "@eristack/business/valuations";
import {
  createDrizzleLayerStore,
  createDrizzleLedgerStore as createValuationLedgerStore,
} from "@eristack/business/valuations/drizzle";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { wrapIdempotentHandler } from "@eristack/runtime/idempotency/express";
import {
  assertQtyAvailable,
  COSTING_METHOD,
  InsufficientStockError,
  inventoryLocationId,
  isInsufficientStockMessage,
  onHandFromLayers,
  qtyInBaseUnit,
  valuationKey,
} from "@{{project.name}}/domain";
import {
  findIssueByIdempotencyKey,
  findItemById,
  findLocationById,
  findReceiptByIdempotencyKey,
  insertIssue,
  insertItem,
  insertLocation,
  insertReceipt,
  isUniqueViolation,
  stockLedgerTables,
  valuationLayers,
  valuationLedgerTables,
  withTransaction,
} from "@{{project.name}}/db";
import { mapDomainError, sendError } from "./errors.js";

type InventoryHttpCtx = {
  db: any;
  dialect: any;
  requireAuth: any;
  idempotencyGuard: any;
  epoch: { bump: (scope: string) => Promise<unknown> };
};

export function registerInventoryRoutes(app: Express, ctx: InventoryHttpCtx): void {
  const { db, dialect, requireAuth, idempotencyGuard, epoch } = ctx;
function stockOn(tx: typeof db) {
  return createStockMovement({
    store: createStockLedgerStore({ db: tx, tables: stockLedgerTables }),
  });
}

function valuationsOn(tx: typeof db) {
  return createValuationEngine({
    method: COSTING_METHOD,
    ledger: {
      store: createValuationLedgerStore({ db: tx, tables: valuationLedgerTables }),
    },
    layers: createDrizzleLayerStore({ db: tx, table: valuationLayers }),
  });
}

app.post("/inventory/items", requireAuth, async (req, res) => {
  try {
    const id = typeof req.body?.id === "string" ? req.body.id.trim() : "";
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const uom = typeof req.body?.uom === "string" ? req.body.uom.trim() : "";
    const standardUnitCost =
      typeof req.body?.standardUnitCost === "string"
        ? req.body.standardUnitCost.trim()
        : null;
    if (!id || !name || !uom) {
      sendError(res, 400, "VALIDATION_ERROR", "id, name, and uom are required");
      return;
    }
    qtyInBaseUnit("1", uom, uom);
    const created = await insertItem(db, { id, name, uom, standardUnitCost });
    res.status(201).json(created);
  } catch (error) {
    if (isUniqueViolation(error)) {
      sendError(res, 409, "CONFLICT_UNIQUE", "Item id is already registered");
      return;
    }
    if (!mapDomainError(error, res)) {
      sendError(
        res,
        500,
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Internal error",
      );
    }
  }
});

app.post("/inventory/locations", requireAuth, async (req, res) => {
  try {
    const id = typeof req.body?.id === "string" ? req.body.id.trim() : "";
    const warehouseId =
      typeof req.body?.warehouseId === "string" ? req.body.warehouseId.trim() : "";
    const binId =
      typeof req.body?.binId === "string" && req.body.binId.trim()
        ? req.body.binId.trim()
        : null;
    if (!id || !warehouseId) {
      sendError(res, 400, "VALIDATION_ERROR", "id and warehouseId are required");
      return;
    }
    const locationId = await inventoryLocationId({
      warehouseId,
      binId: binId ?? undefined,
    });
    const created = await insertLocation(db, {
      id,
      warehouseId,
      binId,
      locationId,
    });
    res.status(201).json(created);
  } catch (error) {
    if (isUniqueViolation(error)) {
      sendError(res, 409, "CONFLICT_UNIQUE", "Location id is already registered");
      return;
    }
    if (!mapDomainError(error, res)) {
      sendError(
        res,
        500,
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Internal error",
      );
    }
  }
});

app.post(
  "/inventory/receipts",
  requireAuth,
  wrapIdempotentHandler(
    {
      guard: idempotencyGuard,
      scopeFromReq: (req) => ({
        scope: `user:${(req as AuthedRequest).auth!.subject}:POST /inventory/receipts`,
      }),
    },
    async (req) => {
      const idempotencyKey = req.header("Idempotency-Key")?.trim() ?? "";
      if (!idempotencyKey) {
        throw Object.assign(new Error("Idempotency-Key is required"), {
          status: 400,
          code: "VALIDATION_ERROR",
        });
      }
      const existing = await findReceiptByIdempotencyKey(db, idempotencyKey);
      if (existing) return existing;
      const itemId = typeof req.body?.itemId === "string" ? req.body.itemId.trim() : "";
      const locationRowId =
        typeof req.body?.locationId === "string" ? req.body.locationId.trim() : "";
      const lotId = typeof req.body?.lotId === "string" ? req.body.lotId.trim() : "";
      const qty = typeof req.body?.qty === "string" ? req.body.qty.trim() : "";
      const unit = typeof req.body?.unit === "string" ? req.body.unit.trim() : "";
      const unitCost =
        typeof req.body?.unitCost === "string" ? req.body.unitCost.trim() : "";
      const currency =
        typeof req.body?.currency === "string" ? req.body.currency.trim() : "USD";
      const expiresAt =
        typeof req.body?.expiresAt === "string" ? req.body.expiresAt.trim() : undefined;
      const receivedAt =
        typeof req.body?.receivedAt === "string" && req.body.receivedAt.trim()
          ? req.body.receivedAt.trim()
          : new Date().toISOString();
      if (!itemId || !locationRowId || !lotId || !qty || !unit || !unitCost) {
        throw Object.assign(
          new Error("itemId, locationId, lotId, qty, unit, and unitCost are required"),
          { status: 400, code: "VALIDATION_ERROR" },
        );
      }
      const item = await findItemById(db, itemId);
      if (!item) {
        throw Object.assign(new Error("Item not found"), {
          status: 404,
          code: "NOT_FOUND",
        });
      }
      const location = await findLocationById(db, locationRowId);
      if (!location) {
        throw Object.assign(new Error("Location not found"), {
          status: 404,
          code: "NOT_FOUND",
        });
      }
      const qtyBase = qtyInBaseUnit(qty, unit, item.uom);
      const receiptId = generateEntityId();
      const standardUnitCost =
        typeof req.body?.standardUnitCost === "string"
          ? req.body.standardUnitCost.trim()
          : item.standardUnitCost ?? undefined;
      await withTransaction(db, dialect, async (tx) => {
        const raced = await findReceiptByIdempotencyKey(tx, idempotencyKey);
        if (raced) return;
        const stock = stockOn(tx);
        const valuations = valuationsOn(tx);
        const snap = await stock.snapshot({
          locationId: location.locationId,
          lotId,
          ownerId: itemId,
        });
        await stock.append({
          locationId: location.locationId,
          lotId,
          ownerId: itemId,
          openingBalance: snap ? undefined : "0",
          inAmount: qtyBase,
          entryType: "goods_receipt",
          entryTypeId: receiptId,
          idempotencyKey: `${idempotencyKey}:stock`,
        });
        await valuations.receive({
          key: valuationKey({ itemId, lotId, currency }),
          qty: qtyBase,
          unitCost,
          entryTypeId: receiptId,
          operationId: idempotencyKey,
          receivedAt,
          expiresAt,
          standardUnitCost:
            COSTING_METHOD === "standardCost" ? standardUnitCost : undefined,
        });
        await insertReceipt(tx, {
          id: receiptId,
          itemId,
          locationRowId,
          lotId,
          qty,
          unit,
          qtyBase,
          unitCost,
          currency,
          expiresAt: expiresAt ?? null,
          receivedAt,
          idempotencyKey,
        });
      });
      await epoch.bump("inventory");
      const stored = await findReceiptByIdempotencyKey(db, idempotencyKey);
      return stored;
    },
  ),
);

app.post(
  "/inventory/issues",
  requireAuth,
  wrapIdempotentHandler(
    {
      guard: idempotencyGuard,
      scopeFromReq: (req) => ({
        scope: `user:${(req as AuthedRequest).auth!.subject}:POST /inventory/issues`,
      }),
    },
    async (req) => {
      const idempotencyKey = req.header("Idempotency-Key")?.trim() ?? "";
      if (!idempotencyKey) {
        throw Object.assign(new Error("Idempotency-Key is required"), {
          status: 400,
          code: "VALIDATION_ERROR",
        });
      }
      const existing = await findIssueByIdempotencyKey(db, idempotencyKey);
      if (existing) return existing;
      const itemId = typeof req.body?.itemId === "string" ? req.body.itemId.trim() : "";
      const locationRowId =
        typeof req.body?.locationId === "string" ? req.body.locationId.trim() : "";
      const lotId = typeof req.body?.lotId === "string" ? req.body.lotId.trim() : "";
      const qty = typeof req.body?.qty === "string" ? req.body.qty.trim() : "";
      const unit = typeof req.body?.unit === "string" ? req.body.unit.trim() : "";
      const currency =
        typeof req.body?.currency === "string" ? req.body.currency.trim() : "USD";
      if (!itemId || !locationRowId || !lotId || !qty || !unit) {
        throw Object.assign(
          new Error("itemId, locationId, lotId, qty, and unit are required"),
          { status: 400, code: "VALIDATION_ERROR" },
        );
      }
      const item = await findItemById(db, itemId);
      if (!item) {
        throw Object.assign(new Error("Item not found"), {
          status: 404,
          code: "NOT_FOUND",
        });
      }
      const location = await findLocationById(db, locationRowId);
      if (!location) {
        throw Object.assign(new Error("Location not found"), {
          status: 404,
          code: "NOT_FOUND",
        });
      }
      const qtyBase = qtyInBaseUnit(qty, unit, item.uom);
      const issueId = generateEntityId();
      try {
        await withTransaction(db, dialect, async (tx) => {
          const raced = await findIssueByIdempotencyKey(tx, idempotencyKey);
          if (raced) return;
          const stock = stockOn(tx);
          const valuations = valuationsOn(tx);
          const snap = await stock.snapshot({
            locationId: location.locationId,
            lotId,
            ownerId: itemId,
          });
          assertQtyAvailable(snap?.balance ?? "0", qtyBase);
          const issued = await valuations.issue({
            key: valuationKey({ itemId, lotId, currency }),
            qty: qtyBase,
            entryTypeId: issueId,
            operationId: idempotencyKey,
          });
          await stock.append({
            locationId: location.locationId,
            lotId,
            ownerId: itemId,
            outAmount: qtyBase,
            entryType: "goods_issue",
            entryTypeId: issueId,
            idempotencyKey: `${idempotencyKey}:stock`,
          });
          await insertIssue(tx, {
            id: issueId,
            itemId,
            locationRowId,
            lotId,
            qty,
            unit,
            qtyBase,
            currency,
            totalCost: issued.result.totalCost,
            idempotencyKey,
          });
        });
      } catch (error) {
        if (
          error instanceof InsufficientStockError ||
          (error instanceof Error && isInsufficientStockMessage(error.message))
        ) {
          throw error instanceof InsufficientStockError
            ? error
            : new InsufficientStockError(
                error instanceof Error ? error.message : "Issue quantity exceeds on-hand stock",
              );
        }
        throw error;
      }
      await epoch.bump("inventory");
      const stored = await findIssueByIdempotencyKey(db, idempotencyKey);
      return stored;
    },
  ),
);

app.get("/inventory/on-hand", requireAuth, async (req, res) => {
  try {
    const itemId = typeof req.query.itemId === "string" ? req.query.itemId.trim() : "";
    const locationRowId =
      typeof req.query.locationId === "string" ? req.query.locationId.trim() : "";
    const lotId = typeof req.query.lotId === "string" ? req.query.lotId.trim() : "";
    if (!itemId || !locationRowId || !lotId) {
      sendError(res, 400, "VALIDATION_ERROR", "itemId, locationId, and lotId are required");
      return;
    }
    const location = await findLocationById(db, locationRowId);
    if (!location) {
      sendError(res, 404, "NOT_FOUND", "Location not found");
      return;
    }
    const snap = await stockOn(db).snapshot({
      locationId: location.locationId,
      lotId,
      ownerId: itemId,
    });
    res.json({
      itemId,
      locationId: locationRowId,
      lotId,
      qty: snap?.balance ?? "0",
    });
  } catch (error) {
    if (!mapDomainError(error, res)) {
      sendError(
        res,
        500,
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Internal error",
      );
    }
  }
});

app.get("/inventory/valuation", requireAuth, async (req, res) => {
  try {
    const itemId = typeof req.query.itemId === "string" ? req.query.itemId.trim() : "";
    const lotId = typeof req.query.lotId === "string" ? req.query.lotId.trim() : "";
    const currency =
      typeof req.query.currency === "string" ? req.query.currency.trim() : "USD";
    if (!itemId || !lotId) {
      sendError(res, 400, "VALIDATION_ERROR", "itemId and lotId are required");
      return;
    }
    const key = valuationKey({ itemId, lotId, currency });
    const layers = await valuationsOn(db).layers(key);
    res.json({
      itemId,
      lotId,
      currency,
      method: COSTING_METHOD,
      qty: onHandFromLayers(layers),
      layers: layers.map((layer) => ({
        id: layer.id,
        qty: layer.qty,
        unitCost: String(layer.unitCost),
        currency: layer.currency,
        receivedAt: layer.receivedAt,
        expiresAt: layer.expiresAt ?? null,
      })),
    });
  } catch (error) {
    if (!mapDomainError(error, res)) {
      sendError(
        res,
        500,
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Internal error",
      );
    }
  }
});

app.get("/inventory/verify", requireAuth, async (req, res) => {
  try {
    const itemId = typeof req.query.itemId === "string" ? req.query.itemId.trim() : "";
    const locationRowId =
      typeof req.query.locationId === "string" ? req.query.locationId.trim() : "";
    const lotId = typeof req.query.lotId === "string" ? req.query.lotId.trim() : "";
    const currency =
      typeof req.query.currency === "string" ? req.query.currency.trim() : "USD";
    if (!itemId || !locationRowId || !lotId) {
      sendError(res, 400, "VALIDATION_ERROR", "itemId, locationId, and lotId are required");
      return;
    }
    const location = await findLocationById(db, locationRowId);
    if (!location) {
      sendError(res, 404, "NOT_FOUND", "Location not found");
      return;
    }
    const stock = await stockOn(db).verify({
      locationId: location.locationId,
      lotId,
      ownerId: itemId,
    });
    const valuation = await valuationsOn(db).verify(
      valuationKey({ itemId, lotId, currency }),
    );
    res.json({
      ok: stock.ok && valuation.qty && valuation.value,
      stock: stock.ok,
      qty: valuation.qty,
      value: valuation.value,
    });
  } catch (error) {
    if (!mapDomainError(error, res)) {
      sendError(
        res,
        500,
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Internal error",
      );
    }
  }
});
}
