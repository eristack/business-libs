import type {
  AnyColumnBuilder,
  AnyColumnGroupBuilder,
  AnyFieldBuilder,
  ColumnGroupBuilder,
  InferFieldType,
} from "../core/types.js";
import type { InstantFieldOptions } from "../core/timestamp-naming.js";
import type { ColumnIR, TableIR } from "./ir.js";
import type { TableDef } from "./normalize-table.js";

type UnionToIntersection<U> = (U extends unknown ? (k: U) => void : never) extends (
  k: infer I,
) => void
  ? I
  : never;

type SnakeToCamel<S extends string> = S extends `${infer Head}_${infer Tail}`
  ? `${Head}${Capitalize<SnakeToCamel<Tail>>}`
  : S;

type InstantAtProp<
  Name extends string,
  O extends InstantFieldOptions | undefined,
> = O extends { naming: { instantSuffix: infer S extends string } }
  ? SnakeToCamel<`${Name}${S}`>
  : `${Name}At`;

type WallLocalProp<
  Name extends string,
  O extends InstantFieldOptions | undefined,
> = O extends { naming: { wallLocalSuffix: infer S extends string } }
  ? SnakeToCamel<`${Name}${S}`>
  : `${Name}Local`;

type TimezoneProp<
  Name extends string,
  O extends InstantFieldOptions | undefined,
> = O extends { timezoneColumn: infer T extends string }
  ? SnakeToCamel<T>
  : O extends { naming: { timezoneSuffix: infer S extends string } }
    ? SnakeToCamel<`${Name}${S}`>
    : `${Name}Timezone`;

type StringPort<N extends boolean> = N extends true ? string | null : string;

type ExpandInstant<B extends AnyColumnGroupBuilder> = B extends ColumnGroupBuilder<
  "instant",
  infer N,
  infer Name,
  infer O
>
  ? {
      [P in InstantAtProp<Name, O>]: StringPort<N>;
    } & {
      [P in TimezoneProp<Name, O>]: StringPort<N>;
    }
  : never;

type ExpandWall<B extends AnyColumnGroupBuilder> = B extends ColumnGroupBuilder<
  "wall",
  infer N,
  infer Name,
  infer O
>
  ? {
      [P in WallLocalProp<Name, O>]: StringPort<N>;
    } & {
      [P in TimezoneProp<Name, O>]: StringPort<N>;
    }
  : never;

type InferOneRow<K extends PropertyKey, F extends AnyColumnBuilder> = F extends ColumnGroupBuilder<
  "instant",
  boolean,
  string,
  InstantFieldOptions | undefined
>
  ? ExpandInstant<F>
  : F extends ColumnGroupBuilder<"wall", boolean, string, InstantFieldOptions | undefined>
    ? ExpandWall<F>
    : F extends AnyFieldBuilder
      ? { [P in K]: InferFieldType<F> }
      : never;

type Simplify<T> = { [K in keyof T]: T[K] } & {};

type InferColumnsRow<C extends Record<string, AnyColumnBuilder>> = Simplify<
  UnionToIntersection<{ [K in keyof C]: InferOneRow<K, C[K]> }[keyof C]>
>;

type HasDefault<S extends { default?: unknown }> = [S] extends [{ default: infer D }]
  ? [D] extends [undefined]
    ? false
    : true
  : false;

type OptionalInsertKey<F extends AnyFieldBuilder> = F["_nullable"] extends true
  ? true
  : HasDefault<F["_state"]> extends true
    ? true
    : F["_kind"] extends "id"
      ? true
      : false;

type InferOneInsert<K extends PropertyKey, F extends AnyColumnBuilder> = F extends ColumnGroupBuilder<
  "instant",
  infer N,
  infer Name,
  infer O
>
  ? N extends true
    ? { [P in InstantAtProp<Name, O>]?: StringPort<N> } & {
        [P in TimezoneProp<Name, O>]?: StringPort<N>;
      }
    : ExpandInstant<F>
  : F extends ColumnGroupBuilder<"wall", infer N, infer Name, infer O>
    ? N extends true
      ? { [P in WallLocalProp<Name, O>]?: StringPort<N> } & {
          [P in TimezoneProp<Name, O>]?: StringPort<N>;
        }
      : ExpandWall<F>
    : F extends AnyFieldBuilder
      ? OptionalInsertKey<F> extends true
        ? { [P in K]?: InferFieldType<F> }
        : { [P in K]: InferFieldType<F> }
      : never;

type InferColumnsInsert<C extends Record<string, AnyColumnBuilder>> = Simplify<
  UnionToIntersection<{ [K in keyof C]: InferOneInsert<K, C[K]> }[keyof C]>
>;

export type InferRow<T> = T extends TableDef<infer C>
  ? C extends Record<string, AnyColumnBuilder>
    ? InferColumnsRow<C>
    : never
  : T extends TableIR
    ? InferRowFromIr<T>
    : never;

type InferRowFromIr<T extends TableIR> = {
  [C in T["columns"][number] as C["propertyName"]]: ColumnPortType<C>;
};

type ColumnPortType<C extends ColumnIR> = C["kind"] extends "id"
  ? C["nullable"] extends true
    ? string | null
    : string
  : C["kind"] extends "text"
    ? C["nullable"] extends true
      ? string | null
      : string
    : C["kind"] extends "int"
      ? C["nullable"] extends true
        ? number | null
        : number
      : C["kind"] extends "bigint"
        ? C["nullable"] extends true
          ? bigint | null
          : bigint
        : C["kind"] extends "bool"
          ? C["nullable"] extends true
            ? boolean | null
            : boolean
          : C["kind"] extends "timestamp"
            ? C["mode"] extends "date"
              ? C["nullable"] extends true
                ? Date | null
                : Date
              : C["mode"] extends "iso"
                ? C["nullable"] extends true
                  ? string | null
                  : string
                : C["nullable"] extends true
                  ? number | null
                  : number
            : C["kind"] extends "decimal"
              ? C["nullable"] extends true
                ? string | null
                : string
              : C["kind"] extends "json"
                ? unknown
                : never;

export type InferInsert<T> = T extends TableDef<infer C>
  ? C extends Record<string, AnyColumnBuilder>
    ? InferColumnsInsert<C>
    : never
  : T extends TableIR
    ? Partial<InferRowFromIr<T>>
    : never;

export type InferTableSet<T extends { tables: Record<string, TableDef> }> = {
  [K in keyof T["tables"]]: {
    row: InferRow<T["tables"][K]>;
    insert: InferInsert<T["tables"][K]>;
  };
};
