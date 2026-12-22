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
import { createPaymentManager } from "@eristack/payments/payment-manager";
import { createDrizzlePaymentManagerStore } from "@eristack/payments/payment-manager/drizzle";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { findPanLikeStringPaths } from "@eristack/primitives/payment-instrument";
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
  assertPublishedForSettlement,
  assertSettlementFits,
  ConflictVersionError,
  createDocument,
  createDocumentPbac,
  documentPaymentSnapshot,
  parsePaymentAmount,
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
  findSettlementByIntentId,
  insertDocument,
  insertDocumentSettlement,
  isUniqueViolation,
  listDocumentLines,
  listDocumentSettlements,
  patchDocumentRow,
  paymentManagerTables,
  withTransaction,
  type AppDatabaseBoot,
} from "@{{project.name}}/db";
import { mapDomainError, requireEnv, sendError } from "./errors.js";
import { createStubPaymentDriver } from "./stub-payment-driver.js";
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

function headerGetter(req: express.Request) {
  return {
    get(name: string): string | null {
      const value = req.header(name);
      return value ?? null;
    },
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
  const paymentManager = createPaymentManager({
    store: createDrizzlePaymentManagerStore({
      db,
      tables: paymentManagerTables,
    }),
    drivers: {
      stub: createStubPaymentDriver({
        webhookSecret: requireEnv("PAYMENTS_WEBHOOK_SECRET"),
      }),
    },
  });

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

  async function paymentView(documentId: string, lines: Array<{ currency: string; total: string }>) {
    const settlements = await listDocumentSettlements(db, documentId);
    return documentPaymentSnapshot({
      lines: lines.map((line) => ({ currency: line.currency, total: line.total })),
      settlements: settlements.map((row: { currency: string; amount: string }) => ({
        currency: row.currency,
        amount: row.amount,
      })),
    });
  }

  async function applySucceededIntent(intent: {
    id: string;
    status: string;
    amount: { currency: string; amount: string };
    metadata?: Record<string, string>;
  }) {
    if (intent.status !== "succeeded") return;
    const documentId = intent.metadata?.documentId;
    if (!documentId) return;
    const existing = await findSettlementByIntentId(db, intent.id);
    if (existing) return existing;
    const current = await findDocumentById(db, documentId);
    if (!current) return;
    const lines = await listDocumentLines(db, current.id);
    assertPublishedForSettlement(current.status);
    await withTransaction(db, dialect, async (tx) => {
      const raced = await findSettlementByIntentId(tx, intent.id);
      if (raced) return;
      const settlements = await listDocumentSettlements(tx, current.id);
      const snapshot = documentPaymentSnapshot({
        lines: lines.map((line: { currency: string; total: string }) => ({
          currency: line.currency,
          total: line.total,
        })),
        settlements: settlements.map((row: { currency: string; amount: string }) => ({
          currency: row.currency,
          amount: row.amount,
        })),
      });
      assertSettlementFits(snapshot.outstanding, intent.amount);
      await insertDocumentSettlement(tx, {
        id: generateEntityId(),
        documentId: current.id,
        intentId: intent.id,
        currency: intent.amount.currency,
        amount: intent.amount.amount,
        createdAt: new Date().toISOString(),
      });
    });
    await epoch.bump("documents");
    return findSettlementByIntentId(db, intent.id);
  }

  const app = express();
  // @eristack:http-middleware
  app.use(createLoggerMiddleware({ logger }));
  app.post(
    "/payments/webhooks/:gateway",
    express.raw({ type: "application/json" }),
    async (req, res) => {
      try {
        const rawBody = Buffer.isBuffer(req.body)
          ? req.body
          : Buffer.from(typeof req.body === "string" ? req.body : "");
        const handled = await paymentManager.handleWebhook({
          gateway: String(req.params.gateway),
          rawBody,
          headers: headerGetter(req),
        });
        if (handled.intent) {
          await applySucceededIntent(handled.intent);
        }
        const documentId = handled.intent?.metadata?.documentId;
        const document = documentId ? await findDocumentById(db, documentId) : null;
        const lines = document ? await listDocumentLines(db, document.id) : [];
        const snapshot = document ? await paymentView(document.id, lines) : undefined;
        res.json({
          event: handled.event,
          intent: handled.intent ?? null,
          document: document
            ? { ...document, lines, ...snapshot }
            : null,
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
    },
  );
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
    const snapshot = await paymentView(row.id, lines);
    res.json({ ...row, lines, ...snapshot });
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

  app.post(
    "/documents/:id/payments",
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
          scope: `user:${(req as AuthedRequest).auth!.subject}:POST /documents/${String(req.params.id)}/payments`,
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
        const panHits = findPanLikeStringPaths(req.body);
        if (panHits.length > 0) {
          throw Object.assign(new Error("Raw card numbers are not accepted"), {
            status: 400,
            code: "VALIDATION_ERROR",
          });
        }
        const current = await findDocumentById(db, String(req.params.id));
        if (!current) {
          throw Object.assign(new Error("Document not found"), {
            status: 404,
            code: "NOT_FOUND",
          });
        }
        const lines = await listDocumentLines(db, current.id);
        assertPublishedForSettlement(current.status);
        const amount = parsePaymentAmount(req.body?.amount);
        const snapshot = await paymentView(current.id, lines);
        assertSettlementFits(snapshot.outstanding, amount);
        const gateway =
          typeof req.body?.gateway === "string" && req.body.gateway.trim()
            ? req.body.gateway.trim()
            : "stub";
        const intent = await paymentManager.createIntent({
          gateway,
          amount,
          idempotencyKey,
          ownerId: (req as AuthedRequest).auth?.subject,
          metadata: { documentId: current.id },
        });
        return {
          intent,
          documentId: current.id,
          amount: intent.amount,
        };
      },
    ),
  );

  app.get("/payments/intents/:id", requireAuth, async (req, res) => {
    try {
      const intent = await paymentManager.getIntent(String(req.params.id));
      res.json(intent);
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
