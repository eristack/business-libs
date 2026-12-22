import type {
  ColumnGroupKind,
  FieldDefaultValue,
  FieldKind,
  ReferentialAction,
  TimestampMode,
} from "../core/types.js";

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
  /** Present when this column was expanded from `instant()` / `wall()`. */
  readonly origin?: {
    readonly kind: ColumnGroupKind;
    readonly logicalName: string;
  };
}

/** One ordered index entry; present on `IndexIR.entries` only when an index is not plain ascending columns. */
export type IndexEntryIR =
  | { readonly column: string; readonly order?: "desc"; readonly expression?: never }
  | { readonly expression: string; readonly column?: never; readonly order?: never };

export interface IndexIR {
  readonly name: string;
  /** Property names of the plain/ordered column entries, in order (expressions excluded). */
  readonly columns: readonly string[];
  readonly unique: boolean;
  /** Ordered entries incl. expressions and `desc`; omitted for plain ascending column indexes. */
  readonly entries?: readonly IndexEntryIR[];
  /** Partial index predicate; `{property}` placeholders. */
  readonly where?: string;
}

export interface ForeignKeyReferenceIR {
  /** Target table-set area; omitted when the target is in the same set. */
  readonly area?: string;
  /** Target table-set key. */
  readonly table: string;
  /** Target property names, positionally matching `ForeignKeyIR.columns`. */
  readonly columns: readonly string[];
}

export interface ForeignKeyIR {
  /** Constraint name. Empty only before relations are resolved. */
  readonly name: string;
  /** True when the author named the constraint; otherwise `name` is the ORM default. */
  readonly explicitName?: true;
  readonly columns: readonly string[];
  readonly references: ForeignKeyReferenceIR;
  readonly onDelete?: ReferentialAction;
  readonly onUpdate?: ReferentialAction;
  /** Prisma relation field name override on the source model. */
  readonly field?: string;
  /** Prisma back-relation field name override on the target model. */
  readonly back?: string;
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
  /** Omitted when the table has no foreign keys. */
  readonly foreignKeys?: readonly ForeignKeyIR[];
  /** SQL has no primary key; Prisma uses `prismaIdentifier` only. */
  readonly noPrimaryKey?: true;
}

export interface TableSetIR {
  readonly schemaVersion: typeof TABLE_IR_VERSION;
  readonly area: string;
  readonly naming:
    | { mode: "prefix"; param: string; default: string }
    | { mode: "tableName"; default: string }
    /** App-owned set: fixed table names, one factory returning every table. */
    | { mode: "fixed" };
  readonly tables: Readonly<Record<string, TableIR>>;
}

/** Ordered entries of an index, whether or not it carries explicit `entries`. */
export function indexEntries(idx: IndexIR): readonly IndexEntryIR[] {
  return idx.entries ?? idx.columns.map((column): IndexEntryIR => ({ column }));
}
