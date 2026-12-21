import {
  createMysqlQupsTables,
  createPgsqlQupsTables,
  createSqliteQupsTables,
} from "./tables.generated.js";
import type { DrizzleDialect } from "./types.js";

/**
 * Optional **catalog** tables (profiles / field defs).
 * Detail **lines are not owned here** — inject `qupsLineColumns` into your
 * invoice/order/GR line table instead.
 */
export function createQupsProfileTables(
  dialect: DrizzleDialect,
  prefix = "qups",
) {
  const tables =
    dialect === "pgsql"
      ? createPgsqlQupsTables(prefix)
      : dialect === "mysql"
        ? createMysqlQupsTables(prefix)
        : createSqliteQupsTables(prefix);
  return {
    profiles: tables.profiles,
    fields: tables.fields,
    profileModifierKinds: tables.profileModifierKinds,
  };
}

/**
 * Optional side tables for stacked modifiers / dynamic field values,
 * keyed by your app line id (`line_id`).
 */
export function createQupsLineSideTables(
  dialect: DrizzleDialect,
  prefix = "qups",
) {
  const tables =
    dialect === "pgsql"
      ? createPgsqlQupsTables(prefix)
      : dialect === "mysql"
        ? createMysqlQupsTables(prefix)
        : createSqliteQupsTables(prefix);
  return {
    modifiers: tables.modifiers,
    fieldValues: tables.fieldValues,
  };
}

/** @deprecated Use createQupsProfileTables + createQupsLineSideTables + qupsLineColumns */
export function createQupsTables(dialect: DrizzleDialect, prefix = "qups") {
  return {
    ...createQupsProfileTables(dialect, prefix),
    ...createQupsLineSideTables(dialect, prefix),
  };
}

export type QupsProfileTables = ReturnType<typeof createQupsProfileTables>;
export type QupsLineSideTables = ReturnType<typeof createQupsLineSideTables>;
export type QupsTables = QupsProfileTables & QupsLineSideTables;