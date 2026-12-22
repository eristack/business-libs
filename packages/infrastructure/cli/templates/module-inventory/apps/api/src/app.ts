import express, { type Express } from "express";
import { createJwtAuth, UsernameTakenError, type JwtAuth } from "@eristack/access/jwt-auth";
import {
  createDrizzleCredentialStore,
  createDrizzleRefreshTokenStore,
} from "@eristack/access/jwt-auth/drizzle";
import {
  createExpressRequireAuth,
  createJwtAuthRouter,
  type AuthedRequest,
} from "@eristack/access/jwt-auth/express";
import { createRbac, type Rbac } from "@eristack/access/rbac";
import { createDrizzleRbacStore } from "@eristack/access/rbac/drizzle";
import { createRequirePermission } from "@eristack/access/rbac/express";
import { createDocNumber } from "@eristack/business/doc-number";
import { publicationGraph, transitionPolicyId } from "@eristack/business/doc-transitions";
import {
  createDrizzleFormatStore,
  createDrizzleSequenceStore,
} from "@eristack/business/doc-number/drizzle";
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
import {
  columnsFromSource,
  executeDrizzleList,
} from "@eristack/runtime/data-grid/drizzle";
import {
  applyRestResponse,
  createDataGridMiddleware,
  toDataGridBody,
  toDataGridErrorResponse,
} from "@eristack/runtime/data-grid/express";
import { createEpoch } from "@eristack/runtime/epoch";
import { createDrizzleEpochStore } from "@eristack/runtime/epoch/drizzle";
import { createHealthRegistry } from "@eristack/runtime/health";
import { createHealthRouter } from "@eristack/runtime/health/express";
import { createIdempotencyGuard } from "@eristack/runtime/idempotency";
import { createDrizzleIdempotencyStore } from "@eristack/runtime/idempotency/drizzle";
import { wrapIdempotentHandler } from "@eristack/runtime/idempotency/express";
import { createLogger } from "@eristack/runtime/logger";
import { createLoggerMiddleware } from "@eristack/runtime/logger/express";
import { createOutbox } from "@eristack/runtime/outbox";
import { createDrizzleOutboxStore } from "@eristack/runtime/outbox/drizzle";
import { createRateLimiter } from "@eristack/runtime/rate-limit";
import {
  assertExpectedVersion,
  assertQtyAvailable,
  COSTING_METHOD,
  ConflictVersionError,
  createDocument,
  createDocumentPbac,
  InsufficientStockError,
  inventoryLocationId,
  isInsufficientStockMessage,
  onHandFromLayers,
  qtyInBaseUnit,
  valuationKey,
  type DocumentHeader,
} from "@{{project.name}}/domain";
import {
  appSchema,
  bootAppDatabase,
  documentGridSchema,
  documentLineGridSchema,
  documentLines,
  ensureDocumentFormat,
  findDocumentById,
  findDocumentByIdempotencyKey,
  findIssueByIdempotencyKey,
  findItemById,
  findLocationById,
  findReceiptByIdempotencyKey,
  insertDocument,
  insertIssue,
  insertItem,
  insertLocation,
  insertReceipt,
  isUniqueViolation,
  listDocumentLines,
  patchDocumentRow,
  stockLedgerTables,
  valuationLayers,
  valuationLedgerTables,
  withTransaction,
  type AppDatabaseBoot,
} from "@{{project.name}}/db";
import { mapDomainError, requireEnv, sendError } from "./errors.js";
// @eristack:imports

export type AppDeps = {
  boot: AppDatabaseBoot;
};

function asDocument(row: {
  id: string;
  number: string;
  currency: string;
  status: string;
  version: number;
  lines: DocumentHeader["lines"];
}): DocumentHeader {
  return {
    currency: row.currency,
    id: row.id,
    lines: row.lines,
    number: row.number,
    status: row.status as DocumentHeader["status"],
    version: row.version,
  };
}

export async function createApp(deps: AppDeps): Promise<Express> {
  const { db, dialect } = deps.boot;
  const logger = createLogger({ name: "api" });
  const jwtAuth: JwtAuth = createJwtAuth({
    accessSecret: requireEnv("JWT_ACCESS_SECRET"),
    store: createDrizzleRefreshTokenStore({
      dialect,
      db,
      table: appSchema.jwtAuthRefreshTokens,
    }),
    credentials: createDrizzleCredentialStore({
      dialect,
      db,
      table: appSchema.jwtAuthCredentials,
    }),
    accessTokenTtl: "15m",
    refreshTokenTtl: "30d",
  });
  const rbac: Rbac = createRbac({
    store: createDrizzleRbacStore({ db, tables: appSchema.rbac }),
  });
  await rbac.definePermission({ name: "documents.read" });
  await rbac.definePermission({ name: "documents.write" });
  await rbac.defineRole({
    name: "documents.clerk",
    permissions: ["documents.read", "documents.write"],
  });

  const epoch = createEpoch({
    store: createDrizzleEpochStore({ db, tables: appSchema.epoch }),
  });
  const outbox = createOutbox(
    createDrizzleOutboxStore({ db, tables: appSchema.outbox }),
  );
  const idempotencyGuard = createIdempotencyGuard({
    store: createDrizzleIdempotencyStore({
      db,
      tables: appSchema.idempotency,
    }),
    defaultLeaseMs: 60_000,
  });
  const pbac = createDocumentPbac();
  const requireAuth = createExpressRequireAuth({ jwtAuth });
  const authLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });

  const health = createHealthRegistry();
  health.registerCheck("database", async () => {
    try {
      await db.select().from(appSchema.users).limit(1);
      return { status: "up" as const };
    } catch (error) {
      return {
        status: "down" as const,
        message: error instanceof Error ? error.message : "Database unreachable",
      };
    }
  });
  const healthHandlers = createHealthRouter(health);

  const app = express();
  // @eristack:http-middleware
  app.use(createLoggerMiddleware({ logger }));
  app.use(express.json());
  app.get("/health", healthHandlers.liveness);
  app.get("/health/live", healthHandlers.liveness);
  app.get("/health/ready", healthHandlers.readiness);

  app.post("/auth/register", async (req, res) => {
    const limited = authLimiter.check(req.ip ?? "local");
    if (!limited.allowed) {
      sendError(res, 429, "RATE_LIMITED", "Too many auth attempts");
      return;
    }
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const displayName =
      typeof req.body?.displayName === "string" ? req.body.displayName : username;
    if (!username || !password) {
      sendError(res, 400, "VALIDATION_ERROR", "username and password are required");
      return;
    }
    const userId = generateEntityId();
    try {
      await db.insert(appSchema.users).values({
        id: userId,
        displayName,
        createdAt: new Date().toISOString(),
      });
      await jwtAuth.registerCredentials({ subject: userId, username, password });
      await rbac.assignRole({ subject: userId, role: "documents.clerk" });
      res.status(201).json({ id: userId, username });
    } catch (error) {
      if (error instanceof UsernameTakenError || isUniqueViolation(error)) {
        sendError(res, 409, "CONFLICT_UNIQUE", "Username is already registered");
        return;
      }
      throw error;
    }
  });

  app.use("/auth", (req, res, next) => {
    const limited = authLimiter.check(req.ip ?? "local");
    if (!limited.allowed) {
      sendError(res, 429, "RATE_LIMITED", "Too many auth attempts");
      return;
    }
    next();
  });
  app.use("/auth", createJwtAuthRouter({ jwtAuth, refreshTokenTransport: "body" }));

  app.get(
    "/documents",
    requireAuth,
    createRequirePermission({
      rbac,
      permission: "documents.read",
      getSubject: (req) => (req as AuthedRequest).auth?.subject,
    }),
    createDataGridMiddleware(documentGridSchema),
    async (req, res) => {
      try {
        const source = db
          .select({
            id: appSchema.documents.id,
            number: appSchema.documents.number,
            status: appSchema.documents.status,
            currency: appSchema.documents.currency,
            version: appSchema.documents.version,
          })
          .from(appSchema.documents)
          .as("document_grid");
        const result = await executeDrizzleList({
          dialect,
          db,
          source,
          query: req.dataGridQuery!,
          schema: documentGridSchema,
          columns: columnsFromSource(source, documentGridSchema),
        });
        res.json(toDataGridBody(result));
      } catch (error) {
        applyRestResponse(res, toDataGridErrorResponse(error));
      }
    },
  );

  app.get(
    "/document-lines",
    requireAuth,
    createDataGridMiddleware(documentLineGridSchema),
    async (req, res) => {
      try {
        const source = db
          .select({
            documentId: documentLines.documentId,
            quantity: documentLines.quantity,
            unitPriceAmount: documentLines.unitPriceAmount,
            grossAmount: documentLines.grossAmount,
            currency: documentLines.currency,
          })
          .from(documentLines)
          .as("document_line_grid");
        const result = await executeDrizzleList({
          dialect,
          db,
          source,
          query: req.dataGridQuery!,
          schema: documentLineGridSchema,
          columns: columnsFromSource(source, documentLineGridSchema),
        });
        res.json(toDataGridBody(result));
      } catch (error) {
        applyRestResponse(res, toDataGridErrorResponse(error));
      }
    },
  );

  app.get("/documents/:id", requireAuth, async (req, res) => {
    const row = await findDocumentById(db, String(req.params.id));
    if (!row) {
      sendError(res, 404, "NOT_FOUND", "Document not found");
      return;
    }
    const lines = await listDocumentLines(db, row.id);
    res.json({ ...row, lines });
  });

  app.post(
    "/documents",
    requireAuth,
    createRequirePermission({
      rbac,
      permission: "documents.write",
      getSubject: (req) => (req as AuthedRequest).auth?.subject,
    }),
    wrapIdempotentHandler(
      {
        guard: idempotencyGuard,
        scopeFromReq: (req) => ({
          scope: `user:${(req as AuthedRequest).auth!.subject}:POST /documents`,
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
        const existing = await findDocumentByIdempotencyKey(db, idempotencyKey);
        if (existing) {
          const lines = await listDocumentLines(db, existing.id);
          return { ...existing, lines };
        }
        const currency =
          typeof req.body?.currency === "string" ? req.body.currency : "USD";
        const customerId =
          typeof req.body?.customerId === "string" ? req.body.customerId : "walk-in";
        const lines = Array.isArray(req.body?.lines) ? req.body.lines : [];
        try {
          const created = await withTransaction(db, dialect, async (tx) => {
            const raced = await findDocumentByIdempotencyKey(tx, idempotencyKey);
            if (raced) return raced;
            await ensureDocumentFormat(tx, dialect);
            const docNumber = createDocNumber({
              formats: createDrizzleFormatStore({
                dialect,
                db: tx,
                table: appSchema.docNumberFormats,
              }),
              sequences: createDrizzleSequenceStore({
                dialect,
                db: tx,
                table: appSchema.docNumberSequences,
              }),
            });
            return createDocument(
              { currency, lines, scope: req.body?.scope },
              {
                docNumber,
                runInTransaction: async (work) =>
                  work({
                    insert: (document) =>
                      insertDocument(tx, {
                        ...document,
                        customerId,
                        idempotencyKey,
                      }),
                  }),
              },
            );
          });
          const stored = await findDocumentById(db, created.id);
          const storedLines = stored
            ? await listDocumentLines(db, stored.id)
            : created.lines;
          await epoch.bump("documents");
          await outbox.enqueue({
            id: generateEntityId(),
            aggregateType: "document",
            aggregateId: created.id,
            messageType: "document.created",
            payloadJson: JSON.stringify({ id: created.id, number: created.number }),
            idempotencyKey,
          });
          return { ...(stored ?? created), lines: storedLines };
        } catch (error) {
          if (isUniqueViolation(error)) {
            const winner = await findDocumentByIdempotencyKey(db, idempotencyKey);
            if (winner) {
              const winnerLines = await listDocumentLines(db, winner.id);
              return { ...winner, lines: winnerLines };
            }
          }
          throw error;
        }
      },
    ),
  );

  app.patch("/documents/:id", requireAuth, async (req, res) => {
    try {
      const expectedVersion = Number(req.body?.expectedVersion);
      if (!Number.isInteger(expectedVersion)) {
        sendError(res, 400, "VALIDATION_ERROR", "expectedVersion is required");
        return;
      }
      const current = await findDocumentById(db, String(req.params.id));
      if (!current) {
        sendError(res, 404, "NOT_FOUND", "Document not found");
        return;
      }
      const lines = await listDocumentLines(db, current.id);
      assertExpectedVersion(asDocument({ ...current, lines }), expectedVersion);
      if (typeof req.body?.action === "string") {
        await pbac.authorize(transitionPolicyId("document", publicationGraph.id), {
          action: req.body.action,
          document: asDocument({ ...current, lines }),
        });
      }
      const updated = await patchDocumentRow(db, {
        id: current.id,
        expectedVersion,
        status: typeof req.body?.status === "string" ? req.body.status : undefined,
      });
      if (!updated) {
        throw new ConflictVersionError();
      }
      await epoch.bump("documents");
      const nextLines = await listDocumentLines(db, updated.id);
      res.json({ ...updated, lines: nextLines });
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

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      if (mapDomainError(err, res)) return;
      const status =
        err && typeof err === "object" && "status" in err
          ? Number((err as { status: number }).status)
          : 500;
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: string }).code)
          : "INTERNAL_ERROR";
      sendError(
        res,
        Number.isFinite(status) ? status : 500,
        code,
        err instanceof Error ? err.message : "Internal error",
      );
    },
  );

  return app;
}
