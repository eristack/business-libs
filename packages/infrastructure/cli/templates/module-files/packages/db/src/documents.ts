import { and, eq } from "drizzle-orm";
import type { DataGridSchema } from "@eristack/runtime/data-grid";
import { createDocNumber } from "@eristack/business/doc-number";
import {
  createDrizzleFormatStore,
  createDrizzleSequenceStore,
} from "@eristack/business/doc-number/drizzle";
import { withQupsColumns, type CalculatedLine } from "@eristack/business/qups";
import { generateEntityId } from "@eristack/primitives/entity-id";
import type { AppDbDialect } from "@eristack/drizzle";
import {
  appSchema,
  dialect,
  docNumberFormats,
  docNumberSequences,
  documentLines,
  documents,
} from "./schema.js";

export type DbLike = {
  select: (...args: never[]) => unknown;
  insert: (...args: never[]) => unknown;
  update: (...args: never[]) => unknown;
  delete: (...args: never[]) => unknown;
};

export const documentGridSchema = {
  fields: [
    { name: "number", type: "string", filterable: true, sortable: true, searchable: true },
    { name: "status", type: "enum", filterable: true, sortable: true, enumValues: ["cancelled", "draft", "published", "submitted"] },
    { name: "currency", type: "string", filterable: true, sortable: true },
    { name: "version", type: "number", filterable: true, sortable: true },
  ],
  defaultSorts: [{ field: "number", dir: "desc" }],
  defaultPageSize: 20,
  maxPageSize: 100,
} satisfies DataGridSchema;

export const documentLineGridSchema = {
  fields: [
    { name: "documentId", type: "string", filterable: true, sortable: true },
    { name: "quantity", type: "decimal", filterable: true, sortable: true },
    { name: "unitPriceAmount", type: "money", filterable: true, sortable: true },
    { name: "grossAmount", type: "money", filterable: true, sortable: true },
    { name: "currency", type: "string", filterable: true, sortable: true },
  ],
  defaultSorts: [{ field: "documentId", dir: "asc" }],
  defaultPageSize: 50,
  maxPageSize: 200,
} satisfies DataGridSchema;

export function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code: unknown }).code) : "";
  return code === "SQLITE_CONSTRAINT_UNIQUE" || code === "23505" || code === "SQLITE_CONSTRAINT";
}

export async function findDocumentById(db: any, id: string) {
  const rows = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function listDocuments(db: any) {
  return db.select().from(documents);
}

export async function patchDocumentAttachment(
  db: any,
  input: { id: string; attachmentRef: string },
) {
  const updated = await db
    .update(documents)
    .set({ attachmentRef: input.attachmentRef })
    .where(eq(documents.id, input.id))
    .returning();
  return updated[0] ?? null;
}

export async function findDocumentByIdempotencyKey(db: any, idempotencyKey: string) {
  const rows = await db
    .select()
    .from(documents)
    .where(eq(documents.idempotencyKey, idempotencyKey))
    .limit(1);
  return rows[0] ?? null;
}

export async function listDocumentLines(db: any, documentId: string) {
  const rows = await db
    .select()
    .from(documentLines)
    .where(eq(documentLines.documentId, documentId));
  return rows.map((row: Record<string, unknown>) => ({
    currency: String(row.currency),
    quantity: String(row.quantity),
    unitPrice: String(row.unitPriceAmount),
    subtotal: String(row.subtotalAmount),
    taxAmount: row.taxAmount == null ? null : String(row.taxAmount),
    total: String(row.grossAmount),
    truth: row.truth,
    lineNo: row.lineNo,
  }));
}

export async function insertDocument(
  db: any,
  document: {
    id: string;
    number: string;
    currency: string;
    status: string;
    version: number;
    lines: CalculatedLine[];
    customerId: string;
    idempotencyKey: string;
  },
) {
  await db.insert(documents).values({
    id: document.id,
    number: document.number,
    customerId: document.customerId,
    currency: document.currency,
    status: document.status,
    version: document.version,
    idempotencyKey: document.idempotencyKey,
  });
  for (const [index, line] of document.lines.entries()) {
    await db.insert(documentLines).values(
      withQupsColumns(
        {
          id: generateEntityId(),
          documentId: document.id,
          lineNo: index + 1,
        },
        line,
      ),
    );
  }
  return {
    currency: document.currency,
    id: document.id,
    lines: document.lines,
    number: document.number,
    status: document.status as "cancelled" | "draft" | "published" | "submitted",
    version: document.version,
  };
}

export async function patchDocumentRow(
  db: any,
  input: { id: string; expectedVersion: number; status?: string },
) {
  const updated = await db
    .update(documents)
    .set({
      version: input.expectedVersion + 1,
      ...(input.status ? { status: input.status } : {}),
    })
    .where(and(eq(documents.id, input.id), eq(documents.version, input.expectedVersion)))
    .returning();
  return updated[0] ?? null;
}

export async function ensureDocumentFormat(db: any, appDialect: AppDbDialect = dialect) {
  const docNumber = createDocNumber({
    formats: createDrizzleFormatStore({
      dialect: appDialect,
      db,
      table: docNumberFormats,
    }),
    sequences: createDrizzleSequenceStore({
      dialect: appDialect,
      db,
      table: docNumberSequences,
    }),
  });
  const existing = await docNumber.getFormat("document");
  if (existing) return existing;
  return docNumber.registerFormat({
    entityKey: "document",
    pattern: "DOC-{YYYY}-{SEQ:4}",
    reset: "yearly",
  });
}

export { appSchema };
