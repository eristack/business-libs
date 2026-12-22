import type { Express } from "express";
import express from "express";
import type { AuthedRequest } from "@eristack/access/jwt-auth/express";
import { wrapIdempotentHandler } from "@eristack/runtime/idempotency/express";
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
  documentExportRows,
  documentExportTotal,
  documentPdfHtml,
} from "@{{project.name}}/domain";
import {
  appSchema,
  findDocumentById,
  listDocumentLines,
  listDocuments,
  patchDocumentAttachment,
} from "@{{project.name}}/db";
import { sendError } from "./errors.js";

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


export function bootFiles(db: any) {
const memory = createHttpMemoryDriver();
const fileManager = createFileManager({
  driver: memory.driver,
  store: createDrizzleFileRecordStore({ db, tables: appSchema.files }),
});
const pdfRenderer = createPdfRenderer(createStubPdfDriver());
const spreadsheetRenderer = createSpreadsheetRenderer(createStubSpreadsheetDriver());
  return { memory, fileManager, pdfRenderer, spreadsheetRenderer };
}

export function registerFilesEarlyRoutes(
  app: Express,
  ctx: {
    db: any;
    requireAuth: any;
    idempotencyGuard: any;
    memory: ReturnType<typeof createHttpMemoryDriver>;
    fileManager: ReturnType<typeof createFileManager>;
    pdfRenderer: ReturnType<typeof createPdfRenderer>;
    spreadsheetRenderer: ReturnType<typeof createSpreadsheetRenderer>;
  },
): void {
  const { db, requireAuth, idempotencyGuard, memory, fileManager, pdfRenderer, spreadsheetRenderer } = ctx;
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

app.post(
  "/documents/:id/attachment",
  requireAuth,
  wrapIdempotentHandler(
    {
      guard: idempotencyGuard,
      scopeFromReq: (req) => ({
        scope: `user:${(req as AuthedRequest).auth!.subject}:POST /documents/${String(req.params.id)}/attachment`,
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
      const fileId = typeof req.body?.fileId === "string" ? req.body.fileId : "";
      if (!fileId) {
        throw Object.assign(new Error("fileId is required"), {
          status: 400,
          code: "VALIDATION_ERROR",
        });
      }
      const row = await findDocumentById(db, String(req.params.id));
      if (!row) {
        throw Object.assign(new Error("Document not found"), {
          status: 404,
          code: "NOT_FOUND",
        });
      }
      const file = await fileManager.getFile(fileId);
      if (!file || file.status !== "ready") {
        throw Object.assign(new Error("File not found"), {
          status: 404,
          code: "NOT_FOUND",
        });
      }
      const updated = await patchDocumentAttachment(db, {
        attachmentRef: serializeFileRef(file.ref),
        id: row.id,
      });
      const lines = await listDocumentLines(db, row.id);
      return {
        ...updated,
        attachment: fileRefFromColumn(updated?.attachmentRef ?? null),
        lines,
      };
    },
  ),
);
}

export function attachDocumentFile(row: { attachmentRef?: unknown }): unknown {
  return fileRefFromColumn(
    typeof row.attachmentRef === "string" ? row.attachmentRef : null,
  );
}
