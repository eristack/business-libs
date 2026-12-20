import {
  formatPrismaFieldLine,
  type PrismaFieldModifiers,
} from "../../prisma/format-field-line.js";
import type { MoneyAdapterOptions, MoneyFieldMode } from "../drizzle/types.js";
import {
  resolveMoneyColumnNames,
  resolveSharedCurrencyColumnNames,
} from "../drizzle/naming.js";

export type MoneyPrismaFieldOptions = MoneyAdapterOptions &
  PrismaFieldModifiers & {
    mode?: MoneyFieldMode;
  };

function fieldModifiers(
  options?: MoneyPrismaFieldOptions,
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

export function moneyFieldLines(
  logicalName: string,
  options?: MoneyPrismaFieldOptions,
): string[] {
  const mode = options?.mode ?? "paired";
  const names = resolveMoneyColumnNames(logicalName, {
    mode,
    naming: options?.naming,
    scope: options?.scope,
  });
  const modifiers = fieldModifiers(options);

  if (mode === "paired") {
    if (!names.currencyProperty || !names.currencySql) {
      throw new Error("Paired money field requires currency column names");
    }
    return [
      formatPrismaFieldLine(
        names.amountProperty,
        "String",
        names.amountSql,
        modifiers,
      ),
      formatPrismaFieldLine(
        names.currencyProperty,
        "String",
        names.currencySql,
        modifiers,
      ),
    ];
  }

  return [
    formatPrismaFieldLine(
      names.amountProperty,
      "String",
      names.amountSql,
      modifiers,
    ),
  ];
}

export function moneyCurrencyFieldLines(
  logicalName = "currency",
  options?: MoneyAdapterOptions & PrismaFieldModifiers,
): string[] {
  const names = resolveSharedCurrencyColumnNames(logicalName, options);
  return [
    formatPrismaFieldLine(
      names.property,
      "String",
      names.sql,
      fieldModifiers(options),
    ),
  ];
}