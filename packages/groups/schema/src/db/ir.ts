import type { FieldDefaultValue, FieldKind, TimestampMode } from "../core/types.js";

export const TABLE_IR_VERSION = 1 as const;

export interface ColumnIR {
  readonly propertyName: string;
  readonly sqlName: string;
  readonly kind: FieldKind;
  readonly nullable: boolean;
  readonly unique: boolean;
  readonly primaryKey: boolean;
  readonly maxLength?: number;
  readonly varchar?: boolean;
  readonly precision?: number;
  readonly scale?: number;
  readonly mode?: TimestampMode;
  readonly default?: FieldDefaultValue;
  readonly description?: string;
  /** Drizzle `.$type<…>` text; omitted → `unknown`. */
  readonly tsType?: string;
  readonly mysqlFsp?: 3;
}

export interface IndexIR {
  readonly name: string;
  readonly columns: readonly string[];
  readonly unique: boolean;
}

export interface TableIR {
  readonly schemaVersion: typeof TABLE_IR_VERSION;
  readonly name: string;
  readonly description?: string;
  readonly columns: readonly ColumnIR[];
  /** Property names that form the SQL primary key (empty when none). */
  readonly primaryKey: readonly string[];
  /** Prisma @@id columns when SQL has no PK; null when `primaryKey` is non-empty. */
  readonly prismaIdentifier: readonly string[] | null;
  readonly indexes: readonly IndexIR[];
  /** SQL has no primary key; Prisma uses `prismaIdentifier` only. */
  readonly noPrimaryKey?: true;
}

export interface TableSetIR {
  readonly schemaVersion: typeof TABLE_IR_VERSION;
  readonly area: string;
  readonly naming:
    | { mode: "prefix"; param: string; default: string }
    | { mode: "tableName"; default: string };
  readonly tables: Readonly<Record<string, TableIR>>;
}