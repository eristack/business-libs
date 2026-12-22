import { Money } from "@eristack/primitives/money";

export type ExportableDocument = {
  currency: string;
  number: string;
  status: string;
  total: string;
};

/** Sum line gross amounts in the document currency as a money string. */
export function documentExportTotal(
  lines: Array<{ currency: string; total: string }>,
  currency: string,
): string {
  const matching = lines.filter((line) => line.currency === currency);
  if (matching.length === 0) return Money.zero(currency).amountString();
  return Money.sum(
    matching.map((line) => Money.of(line.total, line.currency)),
    currency,
  ).amountString();
}

export function documentPdfHtml(input: {
  currency: string;
  customerId: string;
  lines: Array<{ quantity: string; total: string; unitPrice: string }>;
  number: string;
  status: string;
  total: string;
}): string {
  const rows = input.lines
    .map(
      (line) =>
        `<tr><td>${line.quantity}</td><td>${line.unitPrice}</td><td>${line.total}</td></tr>`,
    )
    .join("");
  return `<html><body><h1>${input.number}</h1><p>${input.customerId} ${input.status}</p><table>${rows}</table><p>${input.total} ${input.currency}</p></body></html>`;
}

export function documentExportRows(documents: ExportableDocument[]): string[][] {
  return documents.map((document) => [
    document.number,
    document.status,
    document.currency,
    document.total,
  ]);
}
