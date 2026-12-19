import Decimal from "decimal.js";
import type { Percent, PercentInput } from "./types.js";

export class PercentParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PercentParseError";
  }
}

/** Non-negative decimal literals only — rejects hex, NaN, Infinity, scientific notation. */
const NON_NEGATIVE_DECIMAL = /^\d+(?:\.\d+)?$/;

function assertDecimalString(raw: string, label: string): void {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new PercentParseError(`Percent input cannot be empty`);
  }
  if (trimmed.startsWith("-")) {
    throw new PercentParseError("Percent ratio cannot be negative");
  }
  if (!NON_NEGATIVE_DECIMAL.test(trimmed)) {
    throw new PercentParseError(`Invalid percent ${label}`);
  }
}

function decimalFromString(raw: string, label: string): Decimal {
  assertDecimalString(raw, label);
  try {
    return new Decimal(raw.trim());
  } catch {
    throw new PercentParseError(`Invalid percent ${label}`);
  }
}

function normalizeRatio(ratio: Decimal): Percent {
  if (!ratio.isFinite()) {
    throw new PercentParseError("Percent ratio must be a finite decimal");
  }
  if (ratio.isNegative()) {
    throw new PercentParseError("Percent ratio cannot be negative");
  }
  return { ratio: ratio.toFixed() };
}

/** Parse "11%", "0.11", or basis points via PercentInput. */
export function parsePercent(input: PercentInput | string): Percent {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) {
      throw new PercentParseError("Percent input cannot be empty");
    }
    try {
      if (trimmed.endsWith("%")) {
        const n = trimmed.slice(0, -1).trim();
        if (!n) throw new PercentParseError('Percent symbol missing value before "%"');
        return normalizeRatio(decimalFromString(n, `"${input}"`).div(100));
      }
      return normalizeRatio(decimalFromString(trimmed, `"${input}"`));
    } catch (err) {
      if (err instanceof PercentParseError) throw err;
      throw new PercentParseError(`Invalid percent "${input}"`);
    }
  }
  switch (input.kind) {
    case "ratio":
      return normalizeRatio(decimalFromString(input.value, `{ kind: "ratio", value: "${input.value}" }`));
    case "percent":
      return normalizeRatio(decimalFromString(input.value, `{ kind: "percent", value: "${input.value}" }`).div(100));
    case "basisPoints":
      return normalizeRatio(
        decimalFromString(input.value, `{ kind: "basisPoints", value: "${input.value}" }`).div(10_000),
      );
    default: {
      const _exhaustive: never = input;
      throw new PercentParseError(`Unknown percent input ${String(_exhaustive)}`);
    }
  }
}

export function fromBasisPoints(bps: string): Percent {
  return parsePercent({ kind: "basisPoints", value: bps });
}

export function fromPercentSymbol(value: string): Percent {
  return parsePercent({ kind: "percent", value });
}

export function toBasisPoints(p: Percent): string {
  return new Decimal(p.ratio).times(10_000).toFixed(0);
}

export function toPercentSymbol(p: Percent): string {
  return `${new Decimal(p.ratio).times(100).toFixed()}%`;
}

/** amount * ratio — both decimal strings. */
export function percentOf(amount: string, percent: Percent): string {
  return new Decimal(amount).times(percent.ratio).toFixed();
}

export function plusPercent(amount: string, percent: Percent): string {
  return new Decimal(amount).times(new Decimal(1).plus(percent.ratio)).toFixed();
}

export function minusPercent(amount: string, percent: Percent): string {
  return new Decimal(amount).times(new Decimal(1).minus(percent.ratio)).toFixed();
}

export function addPercents(a: Percent, b: Percent): Percent {
  return { ratio: new Decimal(a.ratio).plus(b.ratio).toFixed() };
}
