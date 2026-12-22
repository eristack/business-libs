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
import { createCommsHub } from "@eristack/messaging/comms";
import { createDrizzleCommsStore } from "@eristack/messaging/comms/drizzle";
import { createMemoryCommsDriver } from "@eristack/messaging/comms/testing";
import {
  assertExpectedVersion,
  ConflictVersionError,
  createDocument,
  createDocumentPbac,
  DOCUMENT_PUBLISHED_MESSAGE_TYPE,
  documentTotalAmount,
  renderDocumentPublishedEmail,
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
  insertDocument,
  isUniqueViolation,
  listCommsMessages,
  listDocumentLines,
  listOutboxMessages,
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
  const commsHub = createCommsHub({
    store: createDrizzleCommsStore({ db, tables: appSchema.comms }),
    drivers: { memory: createMemoryCommsDriver("memory") },
  });

  async function deliverOutbox(): Promise<number> {
    return outbox.processBatch(50, {
      "document.created": async () => {},
      [DOCUMENT_PUBLISHED_MESSAGE_TYPE]: async (message) => {
        const payload = JSON.parse(message.payloadJson) as {
          currency: string;
          customerId: string;
          number: string;
          to: string;
          total: string;
        };
        const rendered = renderDocumentPublishedEmail({
          currency: payload.currency,
          customerId: payload.customerId,
          number: payload.number,
          total: payload.total,
        });
        await commsHub.send({
          channel: "email",
          html: rendered.html,
          idempotencyKey: `outbox:${message.id}`,
          metadata: { html: rendered.html, text: rendered.text },
          subject: rendered.subject,
          text: rendered.text,
          to: payload.to,
          vendor: "memory",
        });
      },
    });
  }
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
      const nextStatus =
        typeof req.body?.status === "string" ? req.body.status : undefined;
      const updated = await withTransaction(db, dialect, async (tx) => {
        const patched = await patchDocumentRow(tx, {
          id: current.id,
          expectedVersion,
          status: nextStatus,
        });
        if (!patched) {
          throw new ConflictVersionError();
        }
        if (nextStatus === "published" || req.body?.action === "publish") {
          const total = documentTotalAmount(lines, current.currency);
          const txOutbox = createOutbox(
            createDrizzleOutboxStore({ db: tx, tables: appSchema.outbox }),
          );
          await txOutbox.enqueue({
            aggregateId: patched.id,
            aggregateType: "document",
            id: generateEntityId(),
            idempotencyKey: `document.published:${patched.id}`,
            messageType: DOCUMENT_PUBLISHED_MESSAGE_TYPE,
            payloadJson: JSON.stringify({
              currency: patched.currency,
              customerId: current.customerId,
              documentId: patched.id,
              number: patched.number,
              to: `${current.customerId}@example.com`,
              total,
            }),
          });
        }
        return patched;
      });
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

  app.get("/outbox", requireAuth, async (_req, res) => {
    const rows = await listOutboxMessages(db);
    res.json({ items: rows });
  });

  app.post("/outbox/deliver", requireAuth, async (_req, res) => {
    const processed = await deliverOutbox();
    res.json({ processed });
  });

  app.get("/comms/messages", requireAuth, async (_req, res) => {
    const rows = await listCommsMessages(db);
    res.json({
      items: rows.map((row: Record<string, unknown>) => {
        const metadata =
          typeof row.metadataJson === "string" && row.metadataJson
            ? (JSON.parse(row.metadataJson) as Record<string, unknown>)
            : {};
        return { ...row, metadata };
      }),
    });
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
