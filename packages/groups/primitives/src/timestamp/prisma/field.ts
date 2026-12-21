import {
  formatPrismaFieldLine,
  type PrismaFieldModifiers,
} from "../../prisma/format-field-line.js";
import type {
  DrizzleDialect,
  TimestampAdapterOptions,
} from "../drizzle/types.js";
import {
  resolveInstantColumnNames,
  resolveSharedTimezoneColumnNames,
  resolveWallColumnNames,
} from "../drizzle/naming.js";

export type TimestampPrismaFieldOptions = TimestampAdapterOptions &
  PrismaFieldModifiers & {
    dialect?: DrizzleDialect;
  };

function fieldModifiers(
  options?: TimestampPrismaFieldOptions,
): PrismaFieldModifiers | undefined {
  if (!options) return undefined;
  const { nullable, default: defaultExpr, id, unique } = options;
  if (
    nullable === undefined &&
    defaultExpr === undefined &&
    id === undefined &&
    unique === undefined
  ) {
    return undefined;
  }
  return { nullable, default: defaultExpr, id, unique };
}

function instantPrismaScalarType(dialect: DrizzleDialect): string {
  return dialect === "sqlite" ? "String" : "DateTime";
}

export function instantFieldLines(
  logicalName: string,
  options?: TimestampPrismaFieldOptions,
): string[] {
  const dialect = options?.dialect ?? "sqlite";
  const names = resolveInstantColumnNames(logicalName, options);
  const modifiers = fieldModifiers(options);
  const instantType = instantPrismaScalarType(dialect);
  return [
    formatPrismaFieldLine(
      names.instantProperty,
      instantType,
      names.instantSql,
      modifiers,
    ),
    formatPrismaFieldLine(
      names.timezoneProperty,
      "String",
      names.timezoneSql,
      modifiers,
    ),
  ];
}

export function wallFieldLines(
  logicalName: string,
  options?: TimestampPrismaFieldOptions,
): string[] {
  const names = resolveWallColumnNames(logicalName, options);
  const modifiers = fieldModifiers(options);
  return [
    formatPrismaFieldLine(
      names.localProperty,
      "String",
      names.localSql,
      modifiers,
    ),
    formatPrismaFieldLine(
      names.timezoneProperty,
      "String",
      names.timezoneSql,
      modifiers,
    ),
  ];
}

export function timeZoneFieldLines(
  logicalName = "timezone",
  options?: TimestampAdapterOptions & PrismaFieldModifiers,
): string[] {
  const names = resolveSharedTimezoneColumnNames(logicalName, options);
  return [
    formatPrismaFieldLine(
      names.property,
      "String",
      names.sql,
      fieldModifiers(options),
    ),
  ];
}

/** @deprecated Prefer `instantFieldLines` */
export const timestampFieldLines = instantFieldLines;