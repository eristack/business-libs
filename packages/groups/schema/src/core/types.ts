/** Normalized field kind — generator mapping source of truth. */
export type FieldKind =
  | "id"
  | "text"
  | "int"
  | "bigint"
  | "bool"
  | "timestamp"
  | "json"
  | "decimal";

/** Logical timestamp pair; expanded to two physical columns in TableIR. */
export type ColumnGroupKind = "instant" | "wall";

export type TimestampMode = "date" | "iso" | "epoch-ms";

export const REFERENTIAL_ACTIONS = [
  "no action",
  "cascade",
  "set null",
  "restrict",
  "set default",
] as const;

export type ReferentialAction = (typeof REFERENTIAL_ACTIONS)[number];

/** `"table.column"`, `"area.table.column"`, or an object form. `table` is the table-set key. */
export type ReferenceTarget =
  | string
  | { readonly table: string; readonly column: string; readonly area?: string };

export interface ReferenceOptions {
  readonly onDelete?: ReferentialAction;
  readonly onUpdate?: ReferentialAction;
  /** Explicit constraint name; otherwise `{table}_{cols}_{target}_{targetCols}_fk` (Drizzle's default). */
  readonly name?: string;
  /** Prisma relation field name on this model (default: FK column minus `Id`). */
  readonly field?: string;
  /** Prisma back-relation field name on the target model (default: derived from the source model). */
  readonly back?: string;
}

export interface ColumnReference extends ReferenceOptions {
  readonly target: ReferenceTarget;
}

/** JSON-serialisable default values for column defaults. */
export type FieldDefaultValue = string | number | boolean | null | FieldDefaultValue[] | { [key: string]: FieldDefaultValue };

/** Immutable normalized field description (after builders are frozen in a table). */
export interface FieldSpec {
  readonly kind: FieldKind;
  readonly nullable: boolean;
  readonly unique: boolean;
  readonly primaryKey: boolean;
  readonly sqlName: string;
  readonly maxLength?: number;
  /** When true with `maxLength`, PostgreSQL uses `varchar(n)` (MySQL always uses varchar when bounded). */
  readonly varchar?: boolean;
  readonly precision?: number;
  readonly scale?: number;
  readonly mode?: TimestampMode;
  readonly default?: FieldDefaultValue;
  readonly description?: string;
  /** JSON column TS type text for Drizzle `$type<…>` (from `json({ tsType })`). */
  readonly tsType?: string;
  /** MySQL `datetime({ fsp })` when mode is `string`/`iso`. */
  readonly mysqlFsp?: 3;
  readonly references?: ColumnReference;
}

type NullableIf<N extends boolean, T> = N extends true ? T | null : T;

export type InferFieldType<F> = F extends FieldBuilder<infer K, infer N, infer M, infer J>
  ? InferFieldTypeFromKind<K, N, M, J>
  : never;

type InferFieldTypeFromKind<
  K extends FieldKind,
  N extends boolean,
  M extends TimestampMode | undefined,
  J,
> = K extends "id"
  ? NullableIf<N, string>
  : K extends "text"
    ? NullableIf<N, string>
    : K extends "decimal"
      ? NullableIf<N, string>
      : K extends "int"
      ? NullableIf<N, number>
      : K extends "bigint"
        ? NullableIf<N, bigint>
        : K extends "bool"
          ? NullableIf<N, boolean>
          : K extends "timestamp"
            ? M extends "date"
              ? NullableIf<N, Date>
              : M extends "iso"
                ? NullableIf<N, string>
                : M extends "epoch-ms"
                  ? NullableIf<N, number>
                  : never
            : K extends "json"
              ? NullableIf<N, J>
              : never;

/** @internal */
export interface MutableFieldState {
  kind: FieldKind;
  nullable: boolean;
  unique: boolean;
  primaryKey: boolean;
  sqlName?: string;
  maxLength?: number;
  varchar?: boolean;
  precision?: number;
  scale?: number;
  mode?: TimestampMode;
  default?: FieldDefaultValue;
  description?: string;
  tsType?: string;
  mysqlFsp?: 3;
  references?: ColumnReference;
}

/** Widened field builder for table column records (preserves per-column inference). */
export type AnyFieldBuilder = FieldBuilder<FieldKind, boolean, TimestampMode | undefined, unknown>;

/** @internal */
export interface MutableColumnGroupState {
  kind: ColumnGroupKind;
  logicalName: string;
  nullable: boolean;
  options?: import("./timestamp-naming.js").InstantFieldOptions;
  description?: string;
}

/** Opaque `instant()` / `wall()` builder — one logical property, two SQL columns. */
export interface ColumnGroupBuilder<
  K extends ColumnGroupKind = ColumnGroupKind,
  N extends boolean = false,
  Name extends string = string,
  O extends import("./timestamp-naming.js").InstantFieldOptions | undefined = undefined,
> {
  readonly _kind: K;
  readonly _nullable: N;
  readonly _logicalName: Name;
  readonly _options: O;
  /** @internal */
  readonly _state: MutableColumnGroupState;

  nullable(): ColumnGroupBuilder<K, true, Name, O>;
  notNull(): ColumnGroupBuilder<K, false, Name, O>;
  describe(description: string): ColumnGroupBuilder<K, N, Name, O>;
}

export type AnyColumnGroupBuilder = ColumnGroupBuilder<
  ColumnGroupKind,
  boolean,
  string,
  import("./timestamp-naming.js").InstantFieldOptions | undefined
>;

/** Field builder or timestamp column-group builder accepted in `defineTable` columns. */
export type AnyColumnBuilder = AnyFieldBuilder | AnyColumnGroupBuilder;

export function isColumnGroupBuilder(value: AnyColumnBuilder): value is AnyColumnGroupBuilder {
  return value._kind === "instant" || value._kind === "wall";
}

/** Opaque field builder — use `id()`, `text()`, … and chain modifiers. */
export interface FieldBuilder<
  K extends FieldKind = FieldKind,
  N extends boolean = false,
  M extends TimestampMode | undefined = undefined,
  J = unknown,
> {
  readonly _kind: K;
  readonly _nullable: N;
  readonly _mode: M;
  readonly _json: J;
  /** @internal */
  readonly _state: MutableFieldState;

  nullable(): FieldBuilder<K, true, M, J>;
  default(value: FieldDefaultValue): FieldBuilder<K, N, M, J>;
  unique(): FieldBuilder<K, N, M, J>;
  primaryKey(): FieldBuilder<K, N, M, J>;
  column(sqlName: string): FieldBuilder<K, N, M, J>;
  describe(description: string): FieldBuilder<K, N, M, J>;
  /** Single-column foreign key. Composite keys go in the table's `foreignKeys`. */
  references(target: ReferenceTarget, options?: ReferenceOptions): FieldBuilder<K, N, M, J>;
}

export function toFieldSpec(state: MutableFieldState, sqlName: string): FieldSpec {
  return {
    kind: state.kind,
    nullable: state.nullable,
    unique: state.unique,
    primaryKey: state.primaryKey,
    sqlName: state.sqlName ?? sqlName,
    ...(state.maxLength !== undefined ? { maxLength: state.maxLength } : {}),
    ...(state.varchar === true ? { varchar: true as const } : {}),
    ...(state.precision !== undefined ? { precision: state.precision } : {}),
    ...(state.scale !== undefined ? { scale: state.scale } : {}),
    ...(state.mode !== undefined ? { mode: state.mode } : {}),
    ...(state.default !== undefined ? { default: state.default } : {}),
    ...(state.description !== undefined ? { description: state.description } : {}),
    ...(state.tsType !== undefined ? { tsType: state.tsType } : {}),
    ...(state.mysqlFsp !== undefined ? { mysqlFsp: state.mysqlFsp } : {}),
    ...(state.references !== undefined ? { references: state.references } : {}),
  };
}