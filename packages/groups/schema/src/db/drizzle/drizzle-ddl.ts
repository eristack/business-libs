import type { DrizzleDialectId } from "./types.js";

/** @internal shared with baseline capture script semantics */
export function stableSql(stmts: readonly string[]): string {
  const tables: string[] = [];
  const indexes: string[] = [];
  const other: string[] = [];
  for (const raw of stmts) {
    const s = raw.trim();
    if (/^CREATE TABLE\b/i.test(s)) tables.push(s);
    else if (/^CREATE (UNIQUE )?INDEX\b/i.test(s)) indexes.push(s);
    else other.push(s);
  }
  tables.sort();
  indexes.sort();
  other.sort();
  const ordered = [...tables, ...indexes, ...other].map((s) => (s.endsWith(";") ? s : `${s};`));
  return `${ordered.join("\n\n")}\n`;
}

export async function drizzleDdl(
  tables: Record<string, unknown>,
  dialect: DrizzleDialectId,
): Promise<string> {
  const kitPath = "drizzle-kit/api";
  const {
    generateDrizzleJson,
    generateMigration,
    generateMySQLDrizzleJson,
    generateMySQLMigration,
    generateSQLiteDrizzleJson,
    generateSQLiteMigration,
  } = await import(kitPath);

  let stmts: string[];
  if (dialect === "pgsql") {
    const cur = generateDrizzleJson(tables);
    const prev = generateDrizzleJson({});
    stmts = await generateMigration(prev, cur);
  } else if (dialect === "mysql") {
    const cur = await generateMySQLDrizzleJson(tables);
    const prev = await generateMySQLDrizzleJson({});
    stmts = await generateMySQLMigration(prev, cur);
  } else {
    const cur = await generateSQLiteDrizzleJson(tables);
    const prev = await generateSQLiteDrizzleJson({});
    stmts = await generateSQLiteMigration(prev, cur);
  }
  return stableSql(stmts);
}