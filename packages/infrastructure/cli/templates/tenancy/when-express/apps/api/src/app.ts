import express, { type Express, type NextFunction, type Request, type Response } from "express";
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
import {
  createDrizzleFormatStore,
  createDrizzleSequenceStore,
} from "@eristack/business/doc-number/drizzle";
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
  tenancyMiddleware,
  tenantCtx,
  tenantErrorHandler,
} from "@eristack/runtime/tenancy/express";
import {
  ConflictVersionError,
  createDocument,
  createDocumentPbac,
  transitionDocument,
  type DocumentHeader,
} from "@{{project.name}}/domain";
import {
  appSchema,
  documentGridSchema,
  documentLineGridSchema,
  documentLines,
  ensureDocumentFormat,
  findDocumentById,
  findDocumentByIdempotencyKey,
  insertDocument,
  isUniqueViolation,
  listDocumentLines,
  patchDocumentRow,
  withTransaction,
  type AppDatabase,
  type TenancyBoot,
} from "@{{project.name}}/db";
import { mapDomainError, requireEnv, sendError } from "./errors.js";
import { requireOperator } from "./operator.js";
import { createAppTenantResolver } from "./tenancy.js";
// @eristack:imports
// @eristack:module-imports

export type TenantAppContext = {
  db: AppDatabase;
  jwtAuth: JwtAuth;
  rbac: Rbac;
  epoch: ReturnType<typeof createEpoch>;
  outbox: ReturnType<typeof createOutbox>;
  idempotencyGuard: ReturnType<typeof createIdempotencyGuard>;
};

export type AppDeps = {
  tenancy: TenancyBoot;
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

async function seedTenantRbac(rbac: Rbac): Promise<void> {
  await rbac.definePermission({ name: "documents.read" });
  await rbac.definePermission({ name: "documents.write" });
  await rbac.defineRole({
    name: "documents.clerk",
    permissions: ["documents.read", "documents.write"],
  });
}

async function buildTenantContext(
  db: AppDatabase,
  dialect: TenancyBoot["dialect"],
  tenantKey: string,
): Promise<TenantAppContext> {
  const jwtAuth = createJwtAuth({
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
    audience: tenantKey,
  });
  const rbac = createRbac({
    store: createDrizzleRbacStore({ db, tables: appSchema.rbac }),
  });
  await seedTenantRbac(rbac);
  return {
    db,
    jwtAuth,
    rbac,
    epoch: createEpoch({
      store: createDrizzleEpochStore({ db, tables: appSchema.epoch }),
    }),
    outbox: createOutbox(createDrizzleOutboxStore({ db, tables: appSchema.outbox })),
    idempotencyGuard: createIdempotencyGuard({
      store: createDrizzleIdempotencyStore({
        db,
        tables: appSchema.idempotency,
      }),
      defaultLeaseMs: 60_000,
    }),
  };
}

function ctxOf(req: Request): TenantAppContext {
  return tenantCtx<TenantAppContext>(req);
}

export async function createApp(deps: AppDeps): Promise<Express> {
  const { dialect, runtime, ping } = deps.tenancy;
  const logger = createLogger({ name: "api" });
  const pbac = createDocumentPbac();
  const authLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });
  // @eristack:module-boot
  const resolver = createAppTenantResolver();

  const health = createHealthRegistry();
  health.registerCheck("tenancy-registry", async () => {
    try {
      await ping();
      return { status: "up" as const };
    } catch (error) {
      return {
        status: "down" as const,
        message: error instanceof Error ? error.message : "Tenancy registry unreachable",
      };
    }
  });
  const healthHandlers = createHealthRouter(health);

  const app = express();
  // @eristack:http-middleware
  app.use(express.json());

  app.get("/health", healthHandlers.liveness);
  app.get("/health/live", healthHandlers.liveness);
  app.get("/health/ready", healthHandlers.readiness);

  app.post("/admin/tenants", requireOperator, async (req, res) => {
    const key = typeof req.body?.key === "string" ? req.body.key : "";
    const name = typeof req.body?.name === "string" ? req.body.name : key;
    if (!key) {
      sendError(res, 400, "VALIDATION_ERROR", "key is required");
      return;
    }
    try {
      const record = await runtime.provision({ key, name }, async (handle) => {
        await buildTenantContext(handle.db, dialect, key);
      });
      res.status(201).json(record);
    } catch (error) {
      throw error;
    }
  });

  const contextCache = new Map<string, TenantAppContext>();
  app.use(
    tenancyMiddleware({
      resolver,
      runtime: {
        ...runtime,
        async get(key) {
          const cached = contextCache.get(key);
          if (cached) return cached;
          const handle = await runtime.get(key);
          const ctx = await buildTenantContext(handle.db, dialect, key);
          contextCache.set(key, ctx);
          return ctx;
        },
      },
    }),
  );
  app.use(createLoggerMiddleware({ logger }));
  // @eristack:module-middleware

  app.post("/auth/register", async (req, res) => {
    const limited = authLimiter.check(req.ip ?? "local");
    if (!limited.allowed) {
      sendError(res, 429, "RATE_LIMITED", "Too many auth attempts");
      return;
    }
    const { db, jwtAuth, rbac } = ctxOf(req);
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
      // @eristack:auth-registered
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
  app.use("/auth", (req, res, next) => {
    const { jwtAuth } = ctxOf(req);
    createJwtAuthRouter({ jwtAuth, refreshTokenTransport: "body" })(req, res, next);
  });

  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const { jwtAuth } = ctxOf(req);
    return createExpressRequireAuth({ jwtAuth })(req, res, next);
  };
  const requireDocumentsRead = (req: Request, res: Response, next: NextFunction) => {
    const { rbac } = ctxOf(req);
    return createRequirePermission({
      rbac,
      permission: "documents.read",
      getSubject: (inner) => (inner as AuthedRequest).auth?.subject,
    })(req, res, next);
  };
  const requireDocumentsWrite = (req: Request, res: Response, next: NextFunction) => {
    const { rbac } = ctxOf(req);
    return createRequirePermission({
      rbac,
      permission: "documents.write",
      getSubject: (inner) => (inner as AuthedRequest).auth?.subject,
    })(req, res, next);
  };

  // @eristack:module-routes-early

  app.get(
    "/documents",
    requireAuth,
    requireDocumentsRead,
    createDataGridMiddleware(documentGridSchema),
    async (req, res) => {
      try {
        const { db } = ctxOf(req);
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
        const { db } = ctxOf(req);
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
    const { db } = ctxOf(req);
    const row = await findDocumentById(db, String(req.params.id));
    if (!row) {
      sendError(res, 404, "NOT_FOUND", "Document not found");
      return;
    }
    const lines = await listDocumentLines(db, row.id);
    const body: Record<string, unknown> = { ...row, lines };
    // @eristack:document-get
    res.json(body);
  });

  app.post(
    "/documents",
    requireAuth,
    requireDocumentsWrite,
    (req, res, next) => {
      const { db, epoch, outbox, idempotencyGuard } = ctxOf(req);
      return wrapIdempotentHandler(
        {
          guard: idempotencyGuard,
          scopeFromReq: (inner) => ({
            scope: `user:${(inner as AuthedRequest).auth!.subject}:POST /documents`,
          }),
        },
        async (inner) => {
          const idempotencyKey = inner.header("Idempotency-Key")?.trim() ?? "";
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
            typeof inner.body?.currency === "string" ? inner.body.currency : "USD";
          const customerId =
            typeof inner.body?.customerId === "string" ? inner.body.customerId : "walk-in";
          const lines = Array.isArray(inner.body?.lines) ? inner.body.lines : [];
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
                { currency, lines, scope: inner.body?.scope },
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
      )(req, res, next);
    },
  );

  app.patch(
    "/documents/:id",
    requireAuth,
    requireDocumentsWrite,
    async (req, res) => {
      try {
        const { db, epoch } = ctxOf(req);
        const expectedVersion = Number(req.body?.expectedVersion);
        if (!Number.isInteger(expectedVersion)) {
          sendError(res, 400, "VALIDATION_ERROR", "expectedVersion is required");
          return;
        }
        const action = typeof req.body?.action === "string" ? req.body.action : "";
        if (!action) {
          sendError(res, 400, "VALIDATION_ERROR", "action is required");
          return;
        }
        const current = await findDocumentById(db, String(req.params.id));
        if (!current) {
          sendError(res, 404, "NOT_FOUND", "Document not found");
          return;
        }
        const lines = await listDocumentLines(db, current.id);
        // @eristack:document-patch
        // The client names the step. The domain decides which status it leads to.
        const next = await transitionDocument(
          pbac,
          asDocument({ ...current, lines }),
          action,
          expectedVersion,
        );
        const updated = await patchDocumentRow(db, {
          id: current.id,
          expectedVersion,
          status: next.status,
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
    },
  );

  // @eristack:module-routes

  app.use(tenantErrorHandler());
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
