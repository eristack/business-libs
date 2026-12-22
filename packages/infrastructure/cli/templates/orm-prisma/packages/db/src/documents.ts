import type { DataGridSchema } from "@eristack/runtime/data-grid";
import { createDocNumber } from "@eristack/business/doc-number";
import {
  createPrismaFormatStore,
  createPrismaSequenceStore,
} from "@eristack/business/doc-number/prisma";
import { withQupsColumns, type CalculatedLine } from "@eristack/business/qups";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { isUniqueViolation as prismaUniqueViolation } from "@eristack/prisma";
import type { AppPrisma } from "./client.js";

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
  if (prismaUniqueViolation(error)) return true;
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code: unknown }).code) : "";
  return code === "SQLITE_CONSTRAINT_UNIQUE" || code === "23505" || code === "SQLITE_CONSTRAINT";
}

function amountString(value: unknown): string {
  if (value == null) return "";
  return String(value);
}

export async function findDocumentById(prisma: AppPrisma, id: string) {
  return prisma.eristackAppDocuments.findUnique({ where: { id } });
}

export async function findDocumentByIdempotencyKey(
  prisma: AppPrisma,
  idempotencyKey: string,
) {
  return prisma.eristackAppDocuments.findUnique({ where: { idempotencyKey } });
}

export async function listDocumentLines(prisma: AppPrisma, documentId: string) {
  const rows = await prisma.appDocumentLine.findMany({
    where: { documentId },
    orderBy: { lineNo: "asc" },
  });
  return rows.map((row: {
    currency: string;
    quantity: unknown;
    unitPriceAmount: unknown;
    subtotalAmount: unknown;
    taxAmount: unknown;
    grossAmount: unknown;
    truth: string;
    lineNo: number;
  }) => ({
    currency: String(row.currency),
    quantity: String(row.quantity),
    unitPrice: amountString(row.unitPriceAmount),
    subtotal: amountString(row.subtotalAmount),
    taxAmount: row.taxAmount == null ? null : amountString(row.taxAmount),
    total: amountString(row.grossAmount),
    truth: row.truth,
    lineNo: row.lineNo,
  }));
}

export async function insertDocument(
  prisma: AppPrisma,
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
  await prisma.eristackAppDocuments.create({
    data: {
      id: document.id,
      number: document.number,
      customerId: document.customerId,
      currency: document.currency,
      status: document.status,
      version: document.version,
      idempotencyKey: document.idempotencyKey,
    },
  });
  for (const [index, line] of document.lines.entries()) {
    const columns = withQupsColumns(
      {
        id: generateEntityId(),
        documentId: document.id,
        lineNo: index + 1,
      },
      line,
    );
    await prisma.appDocumentLine.create({
      data: {
        id: columns.id,
        documentId: columns.documentId,
        lineNo: columns.lineNo,
        truth: columns.truth,
        quantity: columns.quantity,
        quantityRatioNumerator: columns.quantityRatioNumerator,
        quantityRatioDenominator: columns.quantityRatioDenominator,
        currency: columns.currency,
        unitPriceAmount: columns.unitPriceAmount,
        subtotalAmount: columns.subtotalAmount,
        taxAmount: columns.taxAmount,
        netAmount: columns.netAmount,
        grossAmount: columns.grossAmount,
        taxRatePercent: columns.taxRatePercent,
        taxMode: columns.taxMode,
      },
    });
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
  prisma: AppPrisma,
  input: { id: string; expectedVersion: number; status?: string },
) {
  const updated = await prisma.eristackAppDocuments.updateMany({
    where: { id: input.id, version: input.expectedVersion },
    data: {
      version: input.expectedVersion + 1,
      ...(input.status ? { status: input.status } : {}),
    },
  });
  if (updated.count === 0) return null;
  return findDocumentById(prisma, input.id);
}

export async function ensureDocumentFormat(prisma: AppPrisma) {
  const docNumber = createDocNumber({
    formats: createPrismaFormatStore(prisma as never),
    sequences: createPrismaSequenceStore(prisma as never),
  });
  const existing = await docNumber.getFormat("document");
  if (existing) return existing;
  return docNumber.registerFormat({
    entityKey: "document",
    pattern: "DOC-{YYYY}-{SEQ:4}",
    reset: "yearly",
  });
}
