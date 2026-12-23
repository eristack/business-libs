import { parseDocumentNumber } from "./format.js";
import type { ParsedDocumentNumber, ResetPeriod } from "./types.js";

function periodKeyFromParts(
  reset: ResetPeriod,
  parts: Record<string, string>,
): string {
  if (reset === "never") return "*";
  if (!parts.YYYY) return "";
  if (reset === "yearly") return parts.YYYY;
  if (reset === "daily") {
    return parts.MM && parts.DD ? `${parts.YYYY}-${parts.MM}-${parts.DD}` : "";
  }
  return parts.MM ? `${parts.YYYY}-${parts.MM}` : "";
}

export type MaxSequenceParse = (
  pattern: string,
  value: string,
) => ParsedDocumentNumber;

/**
 * Highest issued sequence in each period. One global max would reuse numbers
 * in older months after a reset.
 */
export function maxSequenceByPeriod(
  pattern: string,
  reset: ResetPeriod,
  docs: Array<{ docNumber?: string }>,
  parse: MaxSequenceParse = parseDocumentNumber,
): Map<string, number> {
  const maxByPeriod = new Map<string, number>();
  for (const doc of docs) {
    const value = String(doc.docNumber ?? "");
    if (!value) continue;
    try {
      const parsed = parse(pattern, value);
      const periodKey = periodKeyFromParts(reset, parsed.parts);
      if (!periodKey) continue;
      maxByPeriod.set(
        periodKey,
        Math.max(maxByPeriod.get(periodKey) ?? 0, parsed.sequence),
      );
    } catch {
      // Ignore numbers that no longer match the format.
    }
  }
  return maxByPeriod;
}
