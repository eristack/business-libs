import type { JwtAuth } from "@eristack/access/jwt-auth";
import { createDocNumber, type DocNumberApi } from "@eristack/business/doc-number";
import {
  createBackseatFormatStore,
  createBackseatSequenceStore,
} from "@eristack/backseat/modules/doc-number";
import { executeBackseatList } from "@eristack/backseat/modules/data-grid";
import type { Backseat } from "@eristack/backseat";
import { createDataGrid } from "@eristack/runtime/data-grid";
import { toDataGridBody } from "@eristack/runtime/data-grid/rest";
import { jsonError, versionConflict } from "@eristack/runtime/store";
import {
  ConflictVersionError,
  createDocument,
  createDocumentPbac,
  transitionDocument,
  type DocumentHeader,
  type DocumentLineInput,
} from "@{{project.name}}/domain";
import { documentGridSchema } from "../schema.js";
import { isAuthFailure, requestHeader, requireSubject } from "./auth.js";

export const DOCUMENTS = "documents";

export type StoredDocument = DocumentHeader & {
  customerId: string;
  idempotencyKey: string;
};

function asDocument(doc: Record<string, unknown>): StoredDocument {
  return doc as unknown as StoredDocument;
}

export function createBackseatDocNumber(api: Backseat): DocNumberApi {
  return createDocNumber({
    formats: createBackseatFormatStore(api.store),
    sequences: createBackseatSequenceStore(api.store),
  });
}

export async function ensureDocumentFormat(docNumber: DocNumberApi): Promise<void> {
  const existing = await docNumber.getFormat("document");
  if (existing) return;
  await docNumber.registerFormat({
    entityKey: "document",
    pattern: "DOC-{YYYY}-{SEQ:4}",
    reset: "yearly",
  });
}

async function findByIdempotencyKey(
  api: Backseat,
  idempotencyKey: string,
): Promise<StoredDocument | null> {
  const rows = await api.store.list(DOCUMENTS, { where: { idempotencyKey } });
  const row = rows[0];
  return row ? asDocument(row) : null;
}

export async function insertStoredDocument(
  api: Backseat,
  document: StoredDocument,
): Promise<StoredDocument> {
  await api.store.create(DOCUMENTS, document as unknown as Record<string, unknown>);
  return document;
}

export function registerDocumentRoutes(
  api: Backseat,
  jwtAuth: JwtAuth,
  docNumber: DocNumberApi,
): void {
  const pbac = createDocumentPbac();
  const grid = createDataGrid(documentGridSchema);

  api.registerRoute({
    method: "GET",
    path: "/documents",
    name: "documents.list",
    handler: async (ctx) => {
      const auth = await requireSubject(jwtAuth, ctx);
      if (isAuthFailure(auth)) return auth;
      const query = grid.parse(ctx.req.query ?? {});
      const result = await executeBackseatList({
        store: api.store,
        collection: DOCUMENTS,
        schema: documentGridSchema,
        query,
        toRow: (doc) => ({
          id: String(doc.id),
          number: String(doc.number),
          status: String(doc.status),
          currency: String(doc.currency),
          version: Number(doc.version),
        }),
      });
      return { status: 200, body: toDataGridBody(result) };
    },
  });

  api.registerRoute({
    method: "GET",
    path: "/documents/:id",
    name: "documents.get",
    handler: async (ctx) => {
      const auth = await requireSubject(jwtAuth, ctx);
      if (isAuthFailure(auth)) return auth;
      const row = await ctx.store.get(DOCUMENTS, ctx.params.id);
      if (!row) {
        return jsonError({ status: 404, code: "NOT_FOUND", message: "Document not found" });
      }
      return { status: 200, body: asDocument(row) };
    },
  });

  api.registerRoute({
    method: "POST",
    path: "/documents",
    name: "documents.create",
    handler: async (ctx) => {
      const auth = await requireSubject(jwtAuth, ctx);
      if (isAuthFailure(auth)) return auth;
      const idempotencyKey = requestHeader(ctx, "idempotency-key")?.trim() ?? "";
      if (!idempotencyKey) {
        return jsonError({
          status: 400,
          code: "VALIDATION_ERROR",
          message: "Idempotency-Key is required",
        });
      }
      const existing = await findByIdempotencyKey(api, idempotencyKey);
      if (existing) return { status: 200, body: existing };

      const body = ctx.json<{
        currency?: string;
        customerId?: string;
        lines?: DocumentLineInput[];
        scope?: string;
      }>();
      const currency = typeof body.currency === "string" ? body.currency : "USD";
      const customerId =
        typeof body.customerId === "string" ? body.customerId : "walk-in";
      const lines = Array.isArray(body.lines) ? body.lines : [];
      await ensureDocumentFormat(docNumber);
      const created = await createDocument(
        { currency, lines, scope: body.scope },
        {
          docNumber,
          runInTransaction: async (work) =>
            api.store.atomic(async () =>
              work({
                insert: (document) =>
                  insertStoredDocument(api, {
                    ...document,
                    customerId,
                    idempotencyKey,
                  }),
              }),
            ),
        },
      );
      const stored = await ctx.store.get(DOCUMENTS, created.id);
      return { status: 200, body: stored ? asDocument(stored) : created };
    },
  });

  api.registerRoute({
    method: "PATCH",
    path: "/documents/:id",
    name: "documents.patch",
    handler: async (ctx) => {
      const auth = await requireSubject(jwtAuth, ctx);
      if (isAuthFailure(auth)) return auth;
      const body = ctx.json<{
        expectedVersion?: number;
        action?: string;
        status?: string;
      }>();
      const expectedVersion = Number(body.expectedVersion);
      if (!Number.isInteger(expectedVersion)) {
        return jsonError({
          status: 400,
          code: "VALIDATION_ERROR",
          message: "expectedVersion is required",
        });
      }
      const current = await ctx.store.get(DOCUMENTS, ctx.params.id);
      if (!current) {
        return jsonError({ status: 404, code: "NOT_FOUND", message: "Document not found" });
      }
      const document = asDocument(current);
      try {
        if (document.version !== expectedVersion) {
          throw new ConflictVersionError();
        }
        let next: DocumentHeader = document;
        if (typeof body.action === "string") {
          next = await transitionDocument(pbac, document, body.action, expectedVersion);
        } else if (typeof body.status === "string") {
          next = {
            ...document,
            status: body.status as DocumentHeader["status"],
            version: document.version + 1,
          };
        } else {
          next = { ...document, version: document.version + 1 };
        }
        const stored: StoredDocument = {
          ...document,
          ...next,
        };
        await ctx.store.update(
          DOCUMENTS,
          document.id,
          stored as unknown as Record<string, unknown>,
        );
        return { status: 200, body: stored };
      } catch (error) {
        if (error instanceof ConflictVersionError) {
          return versionConflict();
        }
        const code =
          error && typeof error === "object" && "code" in error
            ? String((error as { code: string }).code)
            : "";
        if (code === "POLICY_DENIED" || code === "BUSINESS_POLICY_DENIED") {
          return jsonError({
            status: 409,
            code,
            message: error instanceof Error ? error.message : "Denied",
          });
        }
        throw error;
      }
    },
  });
}
