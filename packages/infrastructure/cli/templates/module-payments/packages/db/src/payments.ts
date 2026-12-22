import { eq } from "drizzle-orm";
import { documentSettlements } from "./schema.js";

export async function listDocumentSettlements(db: any, documentId: string) {
  return db
    .select()
    .from(documentSettlements)
    .where(eq(documentSettlements.documentId, documentId));
}

export async function findSettlementByIntentId(db: any, intentId: string) {
  const rows = await db
    .select()
    .from(documentSettlements)
    .where(eq(documentSettlements.intentId, intentId))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertDocumentSettlement(
  db: any,
  input: {
    id: string;
    documentId: string;
    intentId: string;
    currency: string;
    amount: string;
    createdAt: string;
  },
) {
  await db.insert(documentSettlements).values(input);
}
