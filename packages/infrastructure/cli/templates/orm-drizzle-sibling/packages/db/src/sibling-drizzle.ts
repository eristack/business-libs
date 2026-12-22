import { openDrizzle, resolveAppDbDialect } from "@eristack/drizzle";
import { eq } from "drizzle-orm";
import { appSchema, documents } from "./schema.js";

/** Drizzle sibling client on the same database Prisma primary migrates. */
export async function bootSiblingDrizzle(sqlitePath = process.env.SQLITE_PATH) {
  const dialect = resolveAppDbDialect();
  const opened = await openDrizzle({
    schema: appSchema,
    dialect,
    sqlitePath,
    migrate: false,
  });
  return { ...opened, schema: appSchema, documents };
}

export async function readDocumentWithDrizzle(id: string) {
  const sibling = await bootSiblingDrizzle();
  try {
    const rows = await sibling.db
      .select()
      .from(sibling.documents)
      .where(eq(sibling.documents.id, id))
      .limit(1);
    return rows[0] ?? null;
  } finally {
    await sibling.close();
  }
}
