import type pg from "pg";

export interface ColumnMeta {
  readonly name: string;
  readonly data_type: string;
  readonly udt_name: string;
  readonly is_nullable: string;
  readonly character_maximum_length: number | null;
  readonly datetime_precision: number | null;
}

export async function fetchColumns(
  client: pg.Client,
  schema: string,
  table: string,
): Promise<ColumnMeta[]> {
  const res = await client.query<ColumnMeta>(
    `SELECT column_name as name, data_type, udt_name, is_nullable,
            character_maximum_length, datetime_precision
     FROM information_schema.columns
     WHERE table_schema = $1 AND table_name = $2
     ORDER BY ordinal_position`,
    [schema, table],
  );
  return res.rows;
}

export async function fetchPrimaryKey(
  client: pg.Client,
  schema: string,
  table: string,
): Promise<string[]> {
  const res = await client.query<{ column_name: string }>(
    `SELECT kcu.column_name
     FROM information_schema.table_constraints tc
     JOIN information_schema.key_column_usage kcu
       ON tc.constraint_name = kcu.constraint_name
       AND tc.table_schema = kcu.table_schema
     WHERE tc.constraint_type = 'PRIMARY KEY'
       AND tc.table_schema = $1 AND tc.table_name = $2
     ORDER BY kcu.ordinal_position`,
    [schema, table],
  );
  return res.rows.map((r) => r.column_name);
}

export interface UniqueIndexMeta {
  readonly name: string;
  readonly columns: string[];
  readonly unique: boolean;
}

export async function fetchIndexes(
  client: pg.Client,
  schema: string,
  table: string,
): Promise<UniqueIndexMeta[]> {
  const res = await client.query<{
    indexname: string;
    indexdef: string;
    indisunique: boolean;
  }>(
    `SELECT i.relname as indexname, pg_get_indexdef(ix.indexrelid) as indexdef, ix.indisunique
     FROM pg_class t
     JOIN pg_namespace n ON n.oid = t.relnamespace
     JOIN pg_index ix ON t.oid = ix.indrelid
     JOIN pg_class i ON i.oid = ix.indexrelid
     WHERE n.nspname = $1 AND t.relname = $2
       AND NOT ix.indisprimary`,
    [schema, table],
  );
  return res.rows.map((row) => {
    const colMatch = row.indexdef.match(/\(([^)]+)\)/);
    const inner = colMatch?.[1];
    const cols = inner
      ? inner.split(",").map((c) => c.trim().replace(/"/g, ""))
      : [];
    return { name: row.indexname, columns: cols, unique: row.indisunique };
  });
}

function columnKey(c: ColumnMeta): string {
  return JSON.stringify([
    c.name,
    c.data_type,
    c.udt_name,
    c.is_nullable,
    c.character_maximum_length,
    c.datetime_precision,
  ]);
}

function indexKey(i: UniqueIndexMeta): string {
  return JSON.stringify({ columns: [...i.columns].sort(), unique: i.unique });
}

export function diffTableMetadata(
  table: string,
  prismaSide: {
    columns: ColumnMeta[];
    pk: string[];
    indexes: UniqueIndexMeta[];
  },
  drizzleSide: {
    columns: ColumnMeta[];
    pk: string[];
    indexes: UniqueIndexMeta[];
  },
): string[] {
  const diffs: string[] = [];
  const aCols = new Map(prismaSide.columns.map((c) => [c.name, c]));
  const bCols = new Map(drizzleSide.columns.map((c) => [c.name, c]));
  for (const name of new Set([...aCols.keys(), ...bCols.keys()])) {
    const ac = aCols.get(name);
    const bc = bCols.get(name);
    if (!ac) {
      diffs.push(`${table}: column ${name} missing in Prisma schema`);
      continue;
    }
    if (!bc) {
      diffs.push(`${table}: column ${name} missing in Drizzle schema`);
      continue;
    }
    if (columnKey(ac) !== columnKey(bc)) {
      diffs.push(
        `${table}: column ${name} mismatch prisma=${columnKey(ac)} drizzle=${columnKey(bc)}`,
      );
    }
  }
  if (prismaSide.pk.join() !== drizzleSide.pk.join()) {
    diffs.push(
      `${table}: PK mismatch prisma=[${prismaSide.pk}] drizzle=[${drizzleSide.pk}]`,
    );
  }
  const aIdx = prismaSide.indexes.map(indexKey).sort();
  const bIdx = drizzleSide.indexes.map(indexKey).sort();
  if (JSON.stringify(aIdx) !== JSON.stringify(bIdx)) {
    diffs.push(
      `${table}: indexes mismatch prisma=${JSON.stringify(aIdx)} drizzle=${JSON.stringify(bIdx)}`,
    );
  }
  return diffs;
}