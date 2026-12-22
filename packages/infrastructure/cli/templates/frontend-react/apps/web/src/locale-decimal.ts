import { parseMoney } from "@eristack/primitives/money";
import { submitAmountOnlyFormValue } from "@eristack/primitives/money/react";

/**
 * form-ui has no locale decimal draft helper. Canonical API strings stay
 * dot-separated; id-ID / en-US typing is normalised here without Number().
 */
export function localeDecimalSeparator(locale: string): string {
  const parts = new Intl.NumberFormat(locale).formatToParts(1.1);
  return parts.find((part) => part.type === "decimal")?.value ?? ".";
}

export function canonicalDecimalDraft(raw: string, locale: string): string {
  const trimmed = raw.trim();
  if (trimmed === "") return "";
  const parts = new Intl.NumberFormat(locale).formatToParts(11111.1);
  const group = parts.find((part) => part.type === "group")?.value;
  const decimal = parts.find((part) => part.type === "decimal")?.value ?? ".";
  let next = trimmed;
  if (group) next = next.split(group).join("");
  if (decimal !== ".") next = next.split(decimal).join(".");
  return next;
}

export function canonicalMoneyAmount(
  raw: string,
  currency: string,
  locale: string,
): string {
  if (raw.trim() === "") return "";
  const canonical = canonicalDecimalDraft(raw, locale);
  try {
    return submitAmountOnlyFormValue(canonical, currency).amountString();
  } catch {
    return parseMoney(raw, currency, locale).amountString();
  }
}
