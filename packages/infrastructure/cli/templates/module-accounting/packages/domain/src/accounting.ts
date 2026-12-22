import { buildBalancedPostingPair } from "@eristack/business/financial-ledger";
import {
  assertPeriodOpen,
  findPeriodForDate,
  PeriodMissingError,
  requirePeriodForDate,
  type FiscalCalendarDefinition,
} from "@eristack/primitives/fiscal-calendar";
import { Money } from "@eristack/primitives/money";
import { wallOf } from "@eristack/primitives/timestamp";

export const AR_ACCOUNT_ID = "1100";
export const REVENUE_ACCOUNT_ID = "4000";
export const FISCAL_CALENDAR_ID = "company";
export const FISCAL_TIMEZONE = "Asia/Jakarta";
export const CLOSED_FISCAL_YEAR = 2020;

export type ChartAccount = {
  id: string;
  name: string;
  type: "asset" | "liability" | "equity" | "revenue" | "expense";
};

export const DEFAULT_CHART: ChartAccount[] = [
  { id: AR_ACCOUNT_ID, name: "Accounts receivable", type: "asset" },
  { id: REVENUE_ACCOUNT_ID, name: "Sales revenue", type: "revenue" },
];

export type PostableLine = {
  currency: string;
  total: string;
};

export class DocumentNotPublishedError extends Error {
  readonly code = "BUSINESS_POLICY_DENIED";
  readonly status = 409;

  constructor() {
    super("Only a published document can be posted to the ledger");
    this.name = "DocumentNotPublishedError";
  }
}

export class DocumentAlreadyPostedError extends Error {
  readonly code = "CONFLICT_UNIQUE";
  readonly status = 409;

  constructor() {
    super("Document is already posted to the ledger");
    this.name = "DocumentAlreadyPostedError";
  }
}

/** Sum line totals per currency. Amounts stay decimal strings. */
export function totalsByCurrency(
  lines: PostableLine[],
): Array<{ currency: string; amount: string }> {
  const grouped = new Map<string, Money[]>();
  for (const line of lines) {
    const amount = Money.of(line.total, line.currency);
    const bucket = grouped.get(line.currency) ?? [];
    bucket.push(amount);
    grouped.set(line.currency, bucket);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currency, amounts]) => ({
      currency,
      amount: Money.sum(amounts, currency)
        .roundTo(Money.of("0", currency).currency.defaultFractionDigits, "HALF_EVEN")
        .toJSON().amount,
    }));
}

export function assertPublished(status: string): void {
  if (status !== "published") {
    throw new DocumentNotPublishedError();
  }
}

export function assertPostingPeriodOpen(
  calendar: FiscalCalendarDefinition,
  postingDate: string,
): void {
  const wall = wallOf(`${postingDate}T00:00:00`, calendar.timezone);
  const period = findPeriodForDate(calendar, wall);
  if (!period) {
    throw new PeriodMissingError(calendar.id, postingDate);
  }
  assertPeriodOpen(requirePeriodForDate(calendar, wall));
}

export function invoicePostingPairs(input: {
  documentId: string;
  postingDate: string;
  totals: Array<{ currency: string; amount: string }>;
}) {
  return input.totals.map((row) =>
    buildBalancedPostingPair({
      debitAccountId: AR_ACCOUNT_ID,
      creditAccountId: REVENUE_ACCOUNT_ID,
      amount: row.amount,
      currency: row.currency,
      entryType: "invoice",
      entryTypeId: input.documentId,
      linkId: input.documentId,
      occurredAt: `${input.postingDate}T00:00:00.000Z`,
      meta: { documentId: input.documentId, postingDate: input.postingDate },
    }),
  );
}
