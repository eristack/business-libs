// Tables, read from the SQL the CLI writes.
import type { FileOrigin } from "@eristack/cli";

export type Column = {
  name: string;
  type: string;
  primaryKey: boolean;
  notNull: boolean;
  unique: boolean;
  default: string | null;
  /** The layer that added this column, when it is not the table's own layer. */
  layer: string | null;
};

export type Table = {
  name: string;
  layer: string;
  columns: Column[];
  /** Columns that must be unique together, or have an index. */
  indexes: Array<{ name: string; columns: string[]; unique: boolean }>;
  file: string;
  line: number;
};

export const INIT_SQL = "packages/db/drizzle/pg/0000_init.sql";

function layerAt(origin: FileOrigin, line: number): string {
  return origin.inserted.find((item) => line >= item.from && line <= item.to)?.layer ?? origin.layer;
}

const quoted = (text: string) => [...text.matchAll(/"([^"]+)"/g)].map((match) => match[1]!);

/** Tables other parts of the app own, although one init file creates them all. */
const TABLE_LAYERS: Array<[RegExp, string]> = [
  [/^(app_users$|jwt_auth_|rbac_|epoch_|idempotency_|outbox_)/, "base"],
  [/^(app_documents|document_lines|doc_number_)/, "module-documents"],
];

export function parseTables(sql: string, origin: FileOrigin): Table[] {
  const tables = new Map<string, Table>();
  let current: Table | null = null;
  sql.split("\n").forEach((raw, index) => {
    const line = index + 1;
    const text = raw.trim();
    const create = /^CREATE TABLE "([^"]+)" \($/.exec(text);
    if (create) {
      const name = create[1]!;
      const written = layerAt(origin, line);
      current = {
        columns: [],
        file: INIT_SQL,
        indexes: [],
        layer:
          written === origin.layer
            ? (TABLE_LAYERS.find(([pattern]) => pattern.test(name))?.[1] ?? written)
            : written,
        line,
        name,
      };
      tables.set(name, current);
      return;
    }
    const index_ = /^CREATE (UNIQUE )?INDEX "([^"]+)" ON "([^"]+)" [^(]*\((.*)\)/.exec(text);
    if (index_) {
      tables.get(index_[3]!)?.indexes.push({
        columns: quoted(index_[4]!),
        name: index_[2]!,
        unique: Boolean(index_[1]),
      });
      return;
    }
    if (!current) return;
    if (text.startsWith(")")) {
      current = null;
      return;
    }
    const constraint = /^CONSTRAINT "([^"]+)" (UNIQUE|PRIMARY KEY)\s*\((.*)\)/.exec(text);
    if (constraint) {
      const columns = quoted(constraint[3]!);
      const only = columns.length === 1 && current.columns.find((item) => item.name === columns[0]);
      if (only && constraint[2] === "UNIQUE") only.unique = true;
      else if (constraint[2] === "PRIMARY KEY") {
        for (const column of current.columns) if (columns.includes(column.name)) column.primaryKey = true;
      } else current.indexes.push({ columns, name: constraint[1]!, unique: true });
      return;
    }
    const column = /^"([^"]+)" (.+?),?$/.exec(text);
    if (!column) return;
    const rest = column[2]!;
    const layer = layerAt(origin, line);
    const created = layerAt(origin, current.line);
    current.columns.push({
      default: /DEFAULT (.+?)(?: NOT NULL|$)/.exec(rest)?.[1] ?? null,
      layer: layer === created ? null : layer,
      name: column[1]!,
      notNull: /NOT NULL/.test(rest),
      primaryKey: /PRIMARY KEY/.test(rest),
      type: rest.replace(/ (PRIMARY KEY|DEFAULT|NOT NULL).*$/, ""),
      unique: / UNIQUE/.test(rest),
    });
  });
  return [...tables.values()];
}
