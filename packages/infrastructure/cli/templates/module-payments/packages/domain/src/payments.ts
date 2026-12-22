import { Money, moneyFromJSON, moneyToJSON, type MoneyJSON } from "@eristack/primitives/money";

export type PaymentStatus = "paid" | "partial" | "unpaid";

export type CurrencyAmount = {
  currency: string;
  amount: string;
};

export type SettlementAmount = {
  currency: string;
  amount: string;
};

export class DocumentNotSettleableError extends Error {
  readonly code = "BUSINESS_POLICY_DENIED";
  readonly status = 409;

  constructor() {
    super("Only a published document can be settled");
    this.name = "DocumentNotSettleableError";
  }
}

export class OverSettlementError extends Error {
  readonly code = "SETTLEMENT_EXCEEDS_OUTSTANDING";
  readonly status = 409;

  constructor() {
    super("Payment exceeds the outstanding amount for this currency");
    this.name = "OverSettlementError";
  }
}

export class UnknownSettlementCurrencyError extends Error {
  readonly code = "VALIDATION_ERROR";
  readonly status = 400;

  constructor(currency: string) {
    super(`Document has no total in ${currency}`);
    this.name = "UnknownSettlementCurrencyError";
  }
}

function roundedAmount(money: Money): string {
  return money
    .roundTo(money.currency.defaultFractionDigits, "HALF_EVEN")
    .toJSON().amount;
}

function zero(currency: string): Money {
  return Money.of("0", currency);
}

/** Sum line totals per currency. Amounts stay decimal strings. */
export function totalsByCurrency(
  lines: Array<{ currency: string; total: string }>,
): CurrencyAmount[] {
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
      amount: roundedAmount(Money.sum(amounts, currency)),
    }));
}

/** Sum same-currency settlements. Amounts stay decimal strings. */
export function settledByCurrency(settlements: SettlementAmount[]): CurrencyAmount[] {
  const grouped = new Map<string, Money[]>();
  for (const row of settlements) {
    const amount = Money.of(row.amount, row.currency);
    const bucket = grouped.get(row.currency) ?? [];
    bucket.push(amount);
    grouped.set(row.currency, bucket);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currency, amounts]) => ({
      currency,
      amount: roundedAmount(Money.sum(amounts, currency)),
    }));
}

/**
 * Outstanding per currency = total minus same-currency settlements.
 * Uses Money; never JS number math.
 */
export function outstandingByCurrency(
  totals: CurrencyAmount[],
  settlements: SettlementAmount[],
): CurrencyAmount[] {
  const settled = new Map(
    settledByCurrency(settlements).map((row) => [row.currency, row.amount]),
  );
  return totals.map((total) => {
    const paid = Money.of(settled.get(total.currency) ?? "0", total.currency);
    const remaining = Money.of(total.amount, total.currency).subtract(paid);
    return {
      currency: total.currency,
      amount: roundedAmount(remaining),
    };
  });
}

export function paymentStatusFromOutstanding(
  totals: CurrencyAmount[],
  outstanding: CurrencyAmount[],
): PaymentStatus {
  const anyTotal = totals.some((row) => !Money.of(row.amount, row.currency).isZero());
  const anyOutstanding = outstanding.some(
    (row) => !Money.of(row.amount, row.currency).isZero(),
  );
  const anySettled = totals.some((total) => {
    const remaining = outstanding.find((row) => row.currency === total.currency);
    if (!remaining) return false;
    return Money.of(remaining.amount, remaining.currency).compareTo(
      Money.of(total.amount, total.currency),
    ) < 0;
  });
  if (!anyTotal || !anyOutstanding) return anySettled || !anyOutstanding ? "paid" : "unpaid";
  if (!anySettled) return "unpaid";
  return "partial";
}

export function parsePaymentAmount(input: unknown): MoneyJSON {
  if (!input || typeof input !== "object") {
    throw Object.assign(new Error("amount must be Money JSON { currency, amount }"), {
      status: 400,
      code: "VALIDATION_ERROR",
    });
  }
  const row = input as { currency?: unknown; amount?: unknown };
  if (typeof row.currency !== "string" || typeof row.amount !== "string") {
    throw Object.assign(new Error("amount.currency and amount.amount must be strings"), {
      status: 400,
      code: "VALIDATION_ERROR",
    });
  }
  return moneyToJSON(moneyFromJSON({ currency: row.currency, amount: row.amount }));
}

export function assertPublishedForSettlement(status: string): void {
  if (status !== "published") {
    throw new DocumentNotSettleableError();
  }
}

export function assertSettlementFits(
  outstanding: CurrencyAmount[],
  payment: MoneyJSON,
): void {
  const row = outstanding.find((item) => item.currency === payment.currency);
  if (!row) {
    throw new UnknownSettlementCurrencyError(payment.currency);
  }
  const remaining = Money.of(row.amount, row.currency);
  const amount = moneyFromJSON(payment);
  if (amount.compareTo(zero(payment.currency)) <= 0) {
    throw Object.assign(new Error("Payment amount must be positive"), {
      status: 400,
      code: "VALIDATION_ERROR",
    });
  }
  if (amount.compareTo(remaining) > 0) {
    throw new OverSettlementError();
  }
}

export function documentPaymentSnapshot(input: {
  lines: Array<{ currency: string; total: string }>;
  settlements: SettlementAmount[];
}): {
  totals: CurrencyAmount[];
  outstanding: CurrencyAmount[];
  paymentStatus: PaymentStatus;
} {
  const totals = totalsByCurrency(input.lines);
  const outstanding = outstandingByCurrency(totals, input.settlements);
  return {
    totals,
    outstanding,
    paymentStatus: paymentStatusFromOutstanding(totals, outstanding),
  };
}
