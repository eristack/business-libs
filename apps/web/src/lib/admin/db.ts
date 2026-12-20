import { neon } from "@neondatabase/serverless";

export interface SqlRunner {
  query(text: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
}

export function getSqlRunner(): SqlRunner | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  const sql = neon(url);
  return {
    async query(text, params) {
      const rows = await sql.query(text, params ?? []);
      return rows as Record<string, unknown>[];
    },
  };
}