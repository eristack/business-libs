import { Money, parseRoundedAmount } from "@eristack/primitives/money";

/** Remove minus signs while the user types (UI-only guard; server still validates). */
export function stripNegativeDecimalDraft(raw: string): string {
  return raw.replace(/-/g, "");
}

/** Digits and decimal separators only, no minus. */
export function sanitizeNonNegativeDecimalDraft(raw: string): string {
  return stripNegativeDecimalDraft(raw).replace(/[^\d.,]/g, "");
}

/**
 * Canonical dot-decimal string from user input, or null when ambiguous/invalid.
 * Idle cells may render locale grouping (`1.234,5` / `1,234.5`) while edit drafts
 * are seeded with the wire form (`1234.5`): a lone separator is the decimal mark
 * and repeated ones are thousands grouping; with both present, the last one is
 * the decimal mark.
 */
export function normalizeDecimalSeparators(raw: string): string | null {
  const value = raw.replace(/\s/g, "");
  if (!value) return null;
  if (!/^[\d.,]+$/.test(value)) return null;
  const dots = value.split(".").length - 1;
  const commas = value.split(",").length - 1;
  let canonical: string;
  if (dots > 0 && commas > 0) {
    const decimal = value.lastIndexOf(".") > value.lastIndexOf(",") ? "." : ",";
    const group = decimal === "." ? "," : ".";
    if (value.split(decimal).length - 1 !== 1) return null;
    canonical = value.split(group).join("").replace(decimal, ".");
  } else if (commas > 0) {
    canonical = commas === 1 ? value.replace(",", ".") : value.replace(/,/g, "");
  } else if (dots > 1) {
    canonical = value.replace(/\./g, "");
  } else {
    canonical = value;
  }
  if (canonical.startsWith(".")) canonical = `0${canonical}`;
  if (canonical.endsWith(".")) canonical = canonical.slice(0, -1);
  return /^\d+(\.\d+)?$/.test(canonical) ? canonical : null;
}

function localeSeparators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).formatToParts(1000);
  return {
    group: parts.find((part) => part.type === "group")?.value ?? ",",
    decimal: parts.find((part) => part.type === "decimal")?.value ?? ".",
  };
}

function groupIntegerDigits(digits: string, group: string): string {
  let out = "";
  for (let i = 0; i < digits.length; i += 1) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += group;
    out += digits[i];
  }
  return out;
}

function addOneToDigits(digits: string): string {
  const chars = digits.split("");
  for (let i = chars.length - 1; i >= 0; i -= 1) {
    if (chars[i] !== "9") {
      chars[i] = String.fromCharCode(chars[i]!.charCodeAt(0) + 1);
      return chars.join("");
    }
    chars[i] = "0";
  }
  return `1${chars.join("")}`;
}

/** Round a canonical decimal string to `maxFractionDigits` (half away from zero on the digit). */
function roundCanonical(canonical: string, maxFractionDigits: number): string {
  const [intPart = "0", fracPart = ""] = canonical.split(".");
  if (fracPart.length <= maxFractionDigits) {
    return fracPart ? `${intPart}.${fracPart}` : intPart;
  }
  const keep = fracPart.slice(0, maxFractionDigits);
  const nextDigit = fracPart.charCodeAt(maxFractionDigits) - 48;
  if (nextDigit < 5) {
    return maxFractionDigits === 0 ? intPart : `${intPart}.${keep}`;
  }
  if (maxFractionDigits === 0) {
    return addOneToDigits(intPart);
  }
  const bumped = addOneToDigits(keep);
  if (bumped.length > keep.length) {
    return `${addOneToDigits(intPart)}.${bumped.slice(1)}`;
  }
  return `${intPart}.${bumped}`;
}

function trimFractionZeros(value: string): string {
  if (!value.includes(".")) return value;
  return value.replace(/\.?0+$/, "").replace(/\.$/, "") || "0";
}

export type FormatDecimalDisplayOptions = {
  /** BCP 47 locale for grouping and decimal marks. Default `id-ID`. */
  locale?: string;
  maxFractionDigits?: number;
};

/**
 * Locale display for a stored decimal string. Operates on digits only — never
 * `Number()` — so huge values keep every integer digit. Returns the input
 * unchanged when unparseable.
 */
export function formatDecimalDisplay(
  raw: string,
  maxFractionDigitsOrOptions: number | FormatDecimalDisplayOptions = 4,
): string {
  const options: FormatDecimalDisplayOptions =
    typeof maxFractionDigitsOrOptions === "number"
      ? { maxFractionDigits: maxFractionDigitsOrOptions }
      : maxFractionDigitsOrOptions;
  const locale = options.locale ?? "id-ID";
  const maxFractionDigits = options.maxFractionDigits ?? 4;

  const trimmed = raw.trim();
  if (!trimmed) return "";
  const canonical = normalizeDecimalSeparators(trimmed);
  if (canonical === null) return trimmed;

  const rounded = trimFractionZeros(roundCanonical(canonical, maxFractionDigits));
  const [intRaw = "0", fracPart = ""] = rounded.split(".");
  const intPart = intRaw.replace(/^0+(?=\d)/, "") || "0";
  const { group, decimal } = localeSeparators(locale);
  const grouped = groupIntegerDigits(intPart, group);
  return fracPart ? `${grouped}${decimal}${fracPart}` : grouped;
}

export type NormalizeCurrencyAmountOptions = {
  allowEmpty?: boolean;
  max?: string;
  min?: string;
};

/** Parse locale/wire input, drop negatives, optionally clamp to min/max (same currency). */
export function normalizeCurrencyAmountInput(
  raw: string,
  currency: string,
  options: NormalizeCurrencyAmountOptions = {},
): string {
  const trimmed = stripNegativeDecimalDraft(raw.trim());
  if (!trimmed) {
    return options.allowEmpty ? "" : "0";
  }

  const canonical = normalizeDecimalSeparators(trimmed.replace(/[^\d.,]/g, ""));
  if (canonical === null) {
    return options.allowEmpty ? "" : "0";
  }
  let money: Money;
  try {
    money = parseRoundedAmount(canonical, currency);
  } catch {
    return options.allowEmpty ? "" : "0";
  }

  const minMoney = Money.of(options.min ?? "0", currency);
  if (money.isNegative() || money.isLessThan(minMoney)) {
    money = minMoney;
  }

  if (options.max) {
    try {
      const maxMoney = Money.of(options.max, currency);
      if (money.isGreaterThan(maxMoney)) {
        money = maxMoney;
      }
    } catch {
      // ignore invalid max
    }
  }

  return money.toJSON().amount;
}
