import type { Money } from "../core/amount/money.js";
import type { MoneyAdapterOptions } from "../drizzle/types.js";
import type { PackMoneyOptions } from "../drizzle/pack.js";
import {
  packCurrencyCode,
  packMoney,
  packMoneyAmount,
  unpackCurrencyCode,
  unpackMoney,
  unpackMoneyAmount,
} from "../drizzle/pack.js";

export type PrismaMoneyCodecOptions = MoneyAdapterOptions &
  PackMoneyOptions & {
    mode?: "paired" | "amountOnly";
    currencyProperty?: string;
    currency?: string;
  };

export function toPrismaMoney(
  logicalName: string,
  money: Money,
  options?: PrismaMoneyCodecOptions,
): Record<string, string> {
  const mode = options?.mode ?? "paired";
  if (mode === "amountOnly") {
    return packMoneyAmount(logicalName, money, options);
  }
  return packMoney(logicalName, money, options);
}

export function fromPrismaMoney(
  logicalName: string,
  row: Record<string, unknown>,
  options?: PrismaMoneyCodecOptions,
): Money | null {
  const mode = options?.mode ?? "paired";
  if (mode === "amountOnly") {
    return unpackMoneyAmount(logicalName, row, options);
  }
  return unpackMoney(logicalName, row, options);
}

export function toPrismaCurrencyCode(
  code: string,
  options?: MoneyAdapterOptions & { logicalName?: string },
): Record<string, string> {
  return packCurrencyCode(code, options);
}

export function fromPrismaCurrencyCode(
  row: Record<string, unknown>,
  options?: MoneyAdapterOptions & { logicalName?: string },
): string | null {
  return unpackCurrencyCode(row, options);
}