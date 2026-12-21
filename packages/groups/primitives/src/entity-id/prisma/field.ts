import {
  formatPrismaFieldLine,
  type PrismaFieldModifiers,
} from "../../prisma/format-field-line.js";
import type { EntityIdColumnOptions } from "../drizzle/types.js";

export type EntityIdPrismaFieldOptions = EntityIdColumnOptions &
  PrismaFieldModifiers & {
    /** Prisma field name when it differs from the SQL `name` argument. */
    prismaName?: string;
  };

export function entityIdFieldLines(
  name: string,
  options?: EntityIdPrismaFieldOptions,
): string[] {
  const prismaName = options?.prismaName ?? name;
  const sqlName = options?.sqlName ?? name;
  return [
    formatPrismaFieldLine(
      prismaName,
      "String",
      sqlName,
      fieldModifiers(options),
    ),
  ];
}

function fieldModifiers(
  options?: EntityIdPrismaFieldOptions,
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