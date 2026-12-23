import express, { type Express } from "express";
import { createJwtAuth, UsernameTakenError, type JwtAuth } from "@eristack/access/jwt-auth";
import {
  createPrismaCredentialStore,
  createPrismaRefreshTokenStore,
} from "@eristack/access/jwt-auth/prisma";
import {
  createExpressRequireAuth,
  createJwtAuthRouter,
  type AuthedRequest,
} from "@eristack/access/jwt-auth/express";
import { createRbac, type Rbac } from "@eristack/access/rbac";
import { createPrismaRbacStore } from "@eristack/access/rbac/prisma";
import { createRequirePermission } from "@eristack/access/rbac/express";
import { createDocNumber } from "@eristack/business/doc-number";
import {
  createPrismaFormatStore,
  createPrismaSequenceStore,
} from "@eristack/business/doc-number/prisma";
import { generateEntityId } from "@eristack/primitives/entity-id";
import {
  columnsFromPrismaFields,
  executePrismaList,
} from "@eristack/runtime/data-grid/prisma";
import {
  applyRestResponse,
  createDataGridMiddleware,
  toDataGridBody,
  toDataGridErrorResponse,
} from "@eristack/runtime/data-grid/express";
import { createEpoch } from "@eristack/runtime/epoch";
import { createPrismaEpochStore } from "@eristack/runtime/epoch/prisma";
import { createHealthRegistry } from "@eristack/runtime/health";
import { createHealthRouter } from "@eristack/runtime/health/express";
import { createIdempotencyGuard } from "@eristack/runtime/idempotency";
import { createPrismaIdempotencyStore } from "@eristack/runtime/idempotency/prisma";
import { wrapIdempotentHandler } from "@eristack/runtime/idempotency/express";
import { createLogger } from "@eristack/runtime/logger";
import { createLoggerMiddleware } from "@eristack/runtime/logger/express";
import { createOutbox } from "@eristack/runtime/outbox";
import { createPrismaOutboxStore } from "@eristack/runtime/outbox/prisma";
import { createRateLimiter } from "@eristack/runtime/rate-limit";
import {
  ConflictVersionError,
  createDocument,
  createDocumentPbac,
  transitionDocument,
  type DocumentHeader,
} from "@{{project.name}}/domain";
import {
  bootAppDatabase,
  documentGridSchema,
  documentLineGridSchema,
  ensureDocumentFormat,
  findDocumentById,
  findDocumentByIdempotencyKey,
  insertDocument,
  isUniqueViolation,
  listDocumentLines,
  patchDocumentRow,
  withTransaction,
  type AppDatabaseBoot,
  type AppPrisma,
} from "@{{project.name}}/db";
import { mapDomainError, requireEnv, sendError } from "./errors.js";
// @eristack:imports
// @eristack:module-imports

export type AppDeps = {
  boot: AppDatabaseBoot;
};

function asDocument(row: {
  id: string;
  number: string;
  currency: string;
  status: string;
  version: number;
  lines: DocumentHeader["lines"] | Array<Record<string, unknown>>;
}): DocumentHeader {
  return {
    currency: row.currency,
    id: row.id,
    lines: row.lines as DocumentHeader["lines"],
    number: row.number,
    status: row.status as DocumentHeader["status"],
    version: row.version,
  };
}

const documentGridFields = {
  id: true,
  number: true,
  status: true,
  currency: true,
  version: true,
};

const documentLineGridFields = {
  documentId: true,
  quantity: true,
  unitPriceAmount: true,
  grossAmount: true,
  currency: true,
};

export async function createApp(deps: AppDeps): Promise<Express> {
  const { prisma, dialect } = deps.boot;
  const logger = createLogger({ name: "api" });
  const jwtAuth: JwtAuth = createJwtAuth({
    accessSecret: requireEnv("JWT_ACCESS_SECRET"),
    store: createPrismaRefreshTokenStore(prisma as never),
    credentials: createPrismaCredentialStore(prisma as never),
    accessTokenTtl: "15m",
    refreshTokenTtl: "30d",
  });
  const rbac: Rbac = createRbac({
    store: createPrismaRbacStore(prisma as never),
  });
  await rbac.definePermission({ name: "documents.read" });
  await rbac.definePermission({ name: "documents.write" });
  await rbac.defineRole({
    name: "documents.clerk",
    permissions: ["documents.read", "documents.write"],
  });

  const epoch = createEpoch({
    store: createPrismaEpochStore(prisma as never, { provider: dialect }),
  });
  const outbox = createOutbox(createPrismaOutboxStore(prisma as never, { provider: dialect }));
  const idempotencyGuard = createIdempotencyGuard({
    store: createPrismaIdempotencyStore(prisma as never, { provider: dialect }),
    defaultLeaseMs: 60_000,
  });
  const pbac = createDocumentPbac();
  const requireAuth = createExpressRequireAuth({ jwtAuth });
  const authLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });
  // @eristack:module-boot

  const health = createHealthRegistry();
  health.registerCheck("database", async () => {
    try {
      await prisma.eristackAppUsers.findFirst();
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
  // @eristack:module-middleware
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
      await prisma.eristackAppUsers.create({
        data: {
          id: userId,
          displayName,
          createdAt: new Date().toISOString(),
        },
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
  app.use("/auth", createJwtAuthRouter({ jwtAuth, refreshTokenTransport: "body" }));

  // @eristack:module-routes-early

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
        const result = await executePrismaList({
          dialect,
          delegate: prisma.eristackAppDocuments,
          query: req.dataGridQuery!,
          schema: documentGridSchema,
          columns: columnsFromPrismaFields(documentGridFields, documentGridSchema),
          tableName: "app_documents",
          dbColumnForField: (field) =>
            field === "customerId"
              ? "customer_id"
              : field === "idempotencyKey"
                ? "idempotency_key"
                : field,
          prisma: prisma as never,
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
        const result = await executePrismaList({
          dialect,
          delegate: prisma.appDocumentLine,
          query: req.dataGridQuery!,
          schema: documentLineGridSchema,
          columns: columnsFromPrismaFields(documentLineGridFields, documentLineGridSchema),
          tableName: "document_lines",
          dbColumnForField: (field) => {
            if (field === "documentId") return "document_id";
            if (field === "unitPriceAmount") return "unit_price_amount";
            if (field === "grossAmount") return "gross_amount";
            return field;
          },
          prisma: prisma as never,
        });
        res.json(toDataGridBody(result));
      } catch (error) {
        applyRestResponse(res, toDataGridErrorResponse(error));
      }
    },
  );

  app.get("/documents/:id", requireAuth, async (req, res) => {
    const row = await findDocumentById(prisma, String(req.params.id));
    if (!row) {
      sendError(res, 404, "NOT_FOUND", "Document not found");
      return;
    }
    const lines = await listDocumentLines(prisma, row.id);
    const body: Record<string, unknown> = { ...row, lines };
    // @eristack:document-get
    res.json(body);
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
        const existing = await findDocumentByIdempotencyKey(prisma, idempotencyKey);
        if (existing) {
          const lines = await listDocumentLines(prisma, existing.id);
          return { ...existing, lines };
        }
        const currency =
          typeof req.body?.currency === "string" ? req.body.currency : "USD";
        const customerId =
          typeof req.body?.customerId === "string" ? req.body.customerId : "walk-in";
        const lines = Array.isArray(req.body?.lines) ? req.body.lines : [];
        try {
          const created = await withTransaction(prisma, async (tx) => {
            const raced = await findDocumentByIdempotencyKey(tx, idempotencyKey);
            if (raced) return raced;
            await ensureDocumentFormat(tx);
            const docNumber = createDocNumber({
              formats: createPrismaFormatStore(tx as never),
              sequences: createPrismaSequenceStore(tx as never),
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
          const stored = await findDocumentById(prisma, created.id);
          const storedLines = stored
            ? await listDocumentLines(prisma, stored.id)
            : "lines" in created
              ? created.lines
              : [];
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
            const winner = await findDocumentByIdempotencyKey(prisma, idempotencyKey);
            if (winner) {
              const winnerLines = await listDocumentLines(prisma, winner.id);
              return { ...winner, lines: winnerLines };
            }
          }
          throw error;
        }
      },
    ),
  );

  app.patch(
    "/documents/:id",
    requireAuth,
    createRequirePermission({
      rbac,
      permission: "documents.write",
      getSubject: (req) => (req as AuthedRequest).auth?.subject,
    }),
    async (req, res) => {
      try {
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
        const current = await findDocumentById(prisma, String(req.params.id));
        if (!current) {
          sendError(res, 404, "NOT_FOUND", "Document not found");
          return;
        }
        const lines = await listDocumentLines(prisma, current.id);
        // @eristack:document-patch
        // The client names the step. The domain decides which status it leads to.
        const next = await transitionDocument(
          pbac,
          asDocument({ ...current, lines }),
          action,
          expectedVersion,
        );
        const updated = await patchDocumentRow(prisma, {
          id: current.id,
          expectedVersion,
          status: next.status,
        });
        if (!updated) {
          throw new ConflictVersionError();
        }
        await epoch.bump("documents");
        const nextLines = await listDocumentLines(prisma, updated.id);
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

export type { AppPrisma };
