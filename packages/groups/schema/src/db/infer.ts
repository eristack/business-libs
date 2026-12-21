import type { AnyFieldBuilder, InferFieldType } from "../core/types.js";
import type { ColumnIR, TableIR } from "./ir.js";
import type { TableDef } from "./normalize-table.js";

type InferColumnsRow<C extends Record<string, AnyFieldBuilder>> = {
  [K in keyof C]: InferFieldType<C[K]>;
};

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

type InferColumnsInsert<C extends Record<string, AnyFieldBuilder>> = {
  [K in keyof C as OptionalInsertKey<C[K]> extends true ? K : never]?: InferFieldType<C[K]>;
} & {
  [K in keyof C as OptionalInsertKey<C[K]> extends true ? never : K]: InferFieldType<C[K]>;
};

export type InferRow<T> = T extends TableDef<infer C>
  ? C extends Record<string, AnyFieldBuilder>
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
  ? C extends Record<string, AnyFieldBuilder>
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