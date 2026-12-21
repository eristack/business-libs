import { createSqlRunner, type SqlRunner } from "@/lib/db/connect";

export type { SqlRunner };

export function getSqlRunner(): SqlRunner | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return createSqlRunner(url);
}
