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
import {
  createFileManager,
  fileRefFromColumn,
  serializeFileRef,
  type StorageDriver,
} from "@eristack/files/file-manager";
import {
  createDrizzleFileRecordStore,
} from "@eristack/files/file-manager/drizzle";
import { createFileManagerRouter } from "@eristack/files/file-manager/express";
import { createMemoryStorageDriver } from "@eristack/files/file-manager/testing";
import { createPdfRenderer, createStubPdfDriver } from "@eristack/files/pdf-render";
import {
  createSpreadsheetRenderer,
  createStubSpreadsheetDriver,
  workbookFromRows,
} from "@eristack/files/spreadsheet-render";
import {
  assertExpectedVersion,
  ConflictVersionError,
  createDocument,
  createDocumentPbac,
  documentExportRows,
  documentExportTotal,
  documentPdfHtml,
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
  listDocumentLines,
  listDocuments,
  patchDocumentAttachment,
  patchDocumentRow,
  withTransaction,
  type AppDatabaseBoot,
} from "@{{project.name}}/db";
import { mapDomainError, requireEnv, sendError } from "./errors.js";
// @eristack:imports

export type AppDeps = {
  boot: AppDatabaseBoot;
};

function publicBaseUrl(): string {
  const fromEnv = process.env.APP_PUBLIC_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  return `http://127.0.0.1:${process.env.PORT ?? "3001"}`;
}

function createHttpMemoryDriver(): {
  driver: StorageDriver;
  objects: Map<string, { body: Uint8Array; mimeType: string }>;
} {
  const inner = createMemoryStorageDriver();
  const objects = new Map<string, { body: Uint8Array; mimeType: string }>();
  const driver: StorageDriver = {
    bucket: inner.bucket,
    provider: inner.provider,
    async deleteObject(input) {
      objects.delete(input.key);
      await inner.deleteObject(input);
    },
    async headObject(input) {
      return inner.headObject(input);
    },
    async presignGet({ key, options }) {
      const signed = await inner.presignGet({ key, options });
      return {
        ...signed,
        url: `${publicBaseUrl()}/files/blob?key=${encodeURIComponent(key)}`,
      };
    },
    async presignPut({ key, options }) {
      const signed = await inner.presignPut({ key, options });
      return {
        ...signed,
        url: `${publicBaseUrl()}/files/blob?key=${encodeURIComponent(key)}`,
      };
    },
    async putObject(input) {
      objects.set(input.key, {
        body: Uint8Array.from(input.body),
        mimeType: input.mimeType,
      });
      await inner.putObject(input);
    },
  };
  return { driver, objects };
}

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
  const memory = createHttpMemoryDriver();
  const fileManager = createFileManager({
    driver: memory.driver,
    store: createDrizzleFileRecordStore({ db, tables: appSchema.files }),
  });
  const pdfRenderer = createPdfRenderer(createStubPdfDriver());
  const spreadsheetRenderer = createSpreadsheetRenderer(createStubSpreadsheetDriver());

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

  app.put(
    "/files/blob",
    express.raw({ limit: "20mb", type: "*/*" }),
    async (req, res) => {
      const key = typeof req.query.key === "string" ? req.query.key : "";
      if (!key) {
        sendError(res, 400, "VALIDATION_ERROR", "key is required");
        return;
      }
      const body = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(typeof req.body === "string" ? req.body : []);
      const mimeType =
        typeof req.headers["content-type"] === "string"
          ? req.headers["content-type"]
          : "application/octet-stream";
      await memory.driver.putObject({ body, key, mimeType });
      res.status(204).end();
    },
  );

  app.get("/files/blob", async (req, res) => {
    const key = typeof req.query.key === "string" ? req.query.key : "";
    const blob = key ? memory.objects.get(key) : undefined;
    if (!blob) {
      sendError(res, 404, "NOT_FOUND", "Object not found");
      return;
    }
    res.setHeader("content-type", blob.mimeType);
    res.send(Buffer.from(blob.body));
  });

  app.use("/files", requireAuth, createFileManagerRouter({ fileManager }));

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

  app.get("/documents/export.csv", requireAuth, async (_req, res) => {
    const rows = await listDocuments(db);
    const exportable = [];
    for (const row of rows) {
      const lines = await listDocumentLines(db, row.id);
      exportable.push({
        currency: String(row.currency),
        number: String(row.number),
        status: String(row.status),
        total: documentExportTotal(lines, String(row.currency)),
      });
    }
    const workbook = workbookFromRows(
      "documents",
      [
        { header: "number", key: "number" },
        { header: "status", key: "status" },
        { header: "currency", key: "currency" },
        { header: "total", key: "total" },
      ],
      documentExportRows(exportable),
    );
    const rendered = await spreadsheetRenderer.renderWorkbook(workbook, "csv");
    res.setHeader("content-type", rendered.contentType);
    res.send(Buffer.from(rendered.bytes));
  });

  app.get("/documents/:id/pdf", requireAuth, async (req, res) => {
    const row = await findDocumentById(db, String(req.params.id));
    if (!row) {
      sendError(res, 404, "NOT_FOUND", "Document not found");
      return;
    }
    const lines = await listDocumentLines(db, row.id);
    const total = documentExportTotal(lines, String(row.currency));
    const rendered = await pdfRenderer.render({
      html: documentPdfHtml({
        currency: String(row.currency),
        customerId: String(row.customerId),
        lines,
        number: String(row.number),
        status: String(row.status),
        total,
      }),
      title: String(row.number),
    });
    res.setHeader("content-type", rendered.contentType);
    res.send(Buffer.from(rendered.bytes));
  });

  app.post("/documents/:id/attachment", requireAuth, async (req, res) => {
    const fileId = typeof req.body?.fileId === "string" ? req.body.fileId : "";
    if (!fileId) {
      sendError(res, 400, "VALIDATION_ERROR", "fileId is required");
      return;
    }
    const row = await findDocumentById(db, String(req.params.id));
    if (!row) {
      sendError(res, 404, "NOT_FOUND", "Document not found");
      return;
    }
    const file = await fileManager.getFile(fileId);
    if (!file || file.status !== "ready") {
      sendError(res, 404, "NOT_FOUND", "File not found");
      return;
    }
    const updated = await patchDocumentAttachment(db, {
      attachmentRef: serializeFileRef(file.ref),
      id: row.id,
    });
    const lines = await listDocumentLines(db, row.id);
    res.json({
      ...updated,
      attachment: fileRefFromColumn(updated?.attachmentRef ?? null),
      lines,
    });
  });

  app.get("/documents/:id", requireAuth, async (req, res) => {
    const row = await findDocumentById(db, String(req.params.id));
    if (!row) {
      sendError(res, 404, "NOT_FOUND", "Document not found");
      return;
    }
    const lines = await listDocumentLines(db, row.id);
    res.json({
      ...row,
      attachment: fileRefFromColumn(
        typeof row.attachmentRef === "string" ? row.attachmentRef : null,
      ),
      lines,
    });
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
