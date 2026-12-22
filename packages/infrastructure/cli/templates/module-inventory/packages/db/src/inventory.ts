import { eq } from "drizzle-orm";
import {
  invIssues,
  invItems,
  invLocations,
  invReceipts,
} from "./schema.js";

export async function insertItem(
  db: any,
  input: {
    id: string;
    name: string;
    uom: string;
    standardUnitCost: string | null;
  },
) {
  await db.insert(invItems).values(input);
  return input;
}

export async function findItemById(db: any, id: string) {
  const rows = await db.select().from(invItems).where(eq(invItems.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function insertLocation(
  db: any,
  input: {
    id: string;
    warehouseId: string;
    binId: string | null;
    locationId: string;
  },
) {
  await db.insert(invLocations).values(input);
  return input;
}

export async function findLocationById(db: any, id: string) {
  const rows = await db
    .select()
    .from(invLocations)
    .where(eq(invLocations.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function findReceiptByIdempotencyKey(db: any, idempotencyKey: string) {
  const rows = await db
    .select()
    .from(invReceipts)
    .where(eq(invReceipts.idempotencyKey, idempotencyKey))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertReceipt(
  db: any,
  input: {
    id: string;
    itemId: string;
    locationRowId: string;
    lotId: string;
    qty: string;
    unit: string;
    qtyBase: string;
    unitCost: string;
    currency: string;
    expiresAt: string | null;
    receivedAt: string;
    idempotencyKey: string;
  },
) {
  await db.insert(invReceipts).values(input);
  return input;
}

export async function findIssueByIdempotencyKey(db: any, idempotencyKey: string) {
  const rows = await db
    .select()
    .from(invIssues)
    .where(eq(invIssues.idempotencyKey, idempotencyKey))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertIssue(
  db: any,
  input: {
    id: string;
    itemId: string;
    locationRowId: string;
    lotId: string;
    qty: string;
    unit: string;
    qtyBase: string;
    currency: string;
    totalCost: string;
    idempotencyKey: string;
  },
) {
  await db.insert(invIssues).values(input);
  return input;
}
