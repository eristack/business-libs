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
import { createFinancialLedger } from "@eristack/business/financial-ledger";
import { createDrizzleLedgerStore } from "@eristack/business/financial-ledger/drizzle";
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
  assertPostingPeriodOpen,
  assertPublished,
  ConflictVersionError,
  createDocument,
  createDocumentPbac,
  DocumentAlreadyPostedError,
  invoicePostingPairs,
  totalsByCurrency,
  type DocumentHeader,
} from "@{{project.name}}/domain";
import {
  appSchema,
  bootAppDatabase,
  documentGridSchema,
  documentLineGridSchema,
  documentLines,
  ensureAccountingSeed,
  ensureDocumentFormat,
  findDocumentById,
  findDocumentByIdempotencyKey,
  findDocumentPost,
  insertDocument,
  insertDocumentPost,
  isUniqueViolation,
  ledgerTables,
  listChartAccounts,
  listDocumentLines,
  loadFiscalCalendar,
  patchDocumentRow,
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
  await ensureAccountingSeed(db);
  const financialLedger = createFinancialLedger({
    store: createDrizzleLedgerStore({ db, tables: ledgerTables }),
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

  app.post(
    "/documents/:id/post",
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
          scope: `user:${(req as AuthedRequest).auth!.subject}:POST /documents/${String(req.params.id)}/post`,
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
        const expectedVersion = Number(req.body?.expectedVersion);
        if (!Number.isInteger(expectedVersion)) {
          throw Object.assign(new Error("expectedVersion is required"), {
            status: 400,
            code: "VALIDATION_ERROR",
          });
        }
        const postingDate =
          typeof req.body?.postingDate === "string" && req.body.postingDate.trim()
            ? req.body.postingDate.trim()
            : new Date().toISOString().slice(0, 10);
        const current = await findDocumentById(db, String(req.params.id));
        if (!current) {
          throw Object.assign(new Error("Document not found"), {
            status: 404,
            code: "NOT_FOUND",
          });
        }
        const lines = await listDocumentLines(db, current.id);
        const document = asDocument({ ...current, lines });
        assertExpectedVersion(document, expectedVersion);
        assertPublished(document.status);
        const existingPost = await findDocumentPost(db, current.id);
        if (existingPost) {
          throw new DocumentAlreadyPostedError();
        }
        const calendar = await loadFiscalCalendar(db);
        assertPostingPeriodOpen(calendar, postingDate);
        const totals = totalsByCurrency(
          lines.map((line: { currency: string; total: string }) => ({
            currency: line.currency,
            total: line.total,
          })),
        );
        const pairs = invoicePostingPairs({
          documentId: current.id,
          postingDate,
          totals,
        });
        await withTransaction(db, dialect, async (tx) => {
          const raced = await findDocumentPost(tx, current.id);
          if (raced) throw new DocumentAlreadyPostedError();
          const txLedger = createFinancialLedger({
            store: createDrizzleLedgerStore({ db: tx, tables: ledgerTables }),
          });
          for (const pair of pairs) {
            const debitSnap = await txLedger.snapshot(
              pair.debit.accountId,
              pair.debit.currency,
            );
            const creditSnap = await txLedger.snapshot(
              pair.credit.accountId,
              pair.credit.currency,
            );
            await txLedger.post({
              ...pair.debit,
              openingBalance: debitSnap ? undefined : "0",
              idempotencyKey: `${idempotencyKey}:${pair.debit.currency}:debit`,
            });
            await txLedger.post({
              ...pair.credit,
              openingBalance: creditSnap ? undefined : "0",
              idempotencyKey: `${idempotencyKey}:${pair.credit.currency}:credit`,
            });
          }
          const updated = await patchDocumentRow(tx, {
            id: current.id,
            expectedVersion,
          });
          if (!updated) throw new ConflictVersionError();
          await insertDocumentPost(tx, {
            documentId: current.id,
            postingDate,
            postedAt: new Date().toISOString(),
          });
        });
        await epoch.bump("ledger");
        const stored = await findDocumentById(db, current.id);
        const storedLines = stored
          ? await listDocumentLines(db, stored.id)
          : lines;
        return {
          ...(stored ?? current),
          lines: storedLines,
          posted: true,
          postingDate,
          totals,
        };
      },
    ),
  );

  app.get("/ledger/accounts/:id/snapshot", requireAuth, async (req, res) => {
    try {
      const currency =
        typeof req.query.currency === "string" ? req.query.currency.trim() : "";
      if (!currency) {
        sendError(res, 400, "VALIDATION_ERROR", "currency is required");
        return;
      }
      const accountId = String(req.params.id);
      const accounts = await listChartAccounts(db);
      if (!accounts.some((row: { id: string }) => row.id === accountId)) {
        sendError(res, 404, "NOT_FOUND", "Account not found");
        return;
      }
      const snapshot = await financialLedger.snapshot(accountId, currency);
      res.json({
        accountId,
        currency,
        balance: snapshot?.balance ?? "0",
        sequence: snapshot?.sequence ?? 0,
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

  app.get("/ledger/verify", requireAuth, async (_req, res) => {
    try {
      const accounts = await listChartAccounts(db);
      const currencies = ["IDR", "USD"];
      const results = [];
      for (const account of accounts as Array<{ id: string }>) {
        for (const currency of currencies) {
          const snapshot = await financialLedger.snapshot(account.id, currency);
          if (!snapshot) continue;
          const verified = await financialLedger.verify(account.id, currency);
          results.push({
            accountId: account.id,
            currency,
            ok: verified.ok,
          });
        }
      }
      const ok = results.every((row) => row.ok);
      res.json({ ok, results });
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
