import { moneyFieldLines } from "@eristack/primitives/money/prisma";
import type { QupsLineColumnOptions } from "../drizzle/line-columns.js";

function field(
  prismaName: string,
  sqlMap: string,
  opts?: { nullable?: boolean },
): string {
  const typeToken = opts?.nullable ? "String?" : "String";
  return `${prismaName} ${typeToken} @map("${sqlMap}")`;
}

/**
 * Prisma field-line snippets for app-owned detail models (invoice lines, …).
 * Paste into your model next to `itemId` and parent keys — same columns as
 * `qupsLineColumns(...)` from the Drizzle adapter.
 */
export function qupsLineFieldLines(options: QupsLineColumnOptions = {}): string[] {
  const includeProfileId = options.includeProfileId !== false;
  const includePosition = options.includePosition === true;
  const includeTimestamps = options.includeTimestamps === true;

  const lines: string[] = [];

  if (includeProfileId) {
    lines.push(field("profileId", "profile_id", { nullable: true }));
  }

  lines.push(
    field("truth", "truth"),
    field("quantity", "quantity"),
    field("quantityRatioNumerator", "quantity_ratio_numerator", {
      nullable: true,
    }),
    field("quantityRatioDenominator", "quantity_ratio_denominator", {
      nullable: true,
    }),
    field("currency", "currency"),
    ...moneyFieldLines("unitPrice", { mode: "amountOnly" }),
    ...moneyFieldLines("subtotal", { mode: "amountOnly" }),
    field("taxRatePercent", "tax_rate_percent", { nullable: true }),
    field("taxMode", "tax_mode", { nullable: true }),
    ...moneyFieldLines("tax", { mode: "amountOnly", nullable: true }),
    ...moneyFieldLines("net", { mode: "amountOnly", nullable: true }),
    ...moneyFieldLines("gross", { mode: "amountOnly", nullable: true }),
  );

  if (includePosition) {
    lines.push("position Int? @map(\"position\")");
  }

  if (includeTimestamps) {
    lines.push("createdAt Int @map(\"created_at\")", "updatedAt Int @map(\"updated_at\")");
  }

  return lines;
}

/** Block comment + field lines for `eristack-prisma schema sync` workflows. */
export function qupsLineFieldSnippet(options?: QupsLineColumnOptions): string {
  const body = qupsLineFieldLines(options).map((line) => `  ${line}`).join("\n");
  return `// Paste QUPS pricing columns into your line model:\n${body}`;
}