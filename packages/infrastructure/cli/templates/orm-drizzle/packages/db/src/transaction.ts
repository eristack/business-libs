import type { AppDbDialect } from "@eristack/drizzle";
import type { AppDatabase } from "./client.js";

/**
 * SQLite (better-sqlite3) cannot run async callbacks inside `db.transaction()`.
 * Postgres uses Drizzle's async transaction.
 */
export async function withTransaction<T>(
  db: AppDatabase,
  dialect: AppDbDialect,
  work: (tx: AppDatabase) => Promise<T>,
): Promise<T> {
  if (dialect === "sqlite") {
    const client = (
      db as unknown as { $client: { exec: (statement: string) => void } }
    ).$client;
    client.exec("BEGIN");
    try {
      const result = await work(db);
      client.exec("COMMIT");
      return result;
    } catch (error) {
      client.exec("ROLLBACK");
      throw error;
    }
  }
  return (
    db as unknown as {
      transaction: (
        fn: (tx: AppDatabase) => Promise<T>,
      ) => Promise<T>;
    }
  ).transaction(async (tx) => work(tx));
}
