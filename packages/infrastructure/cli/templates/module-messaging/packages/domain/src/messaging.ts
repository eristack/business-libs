import { renderEmailTemplate } from "@eristack/messaging/email-template";
import { Money } from "@eristack/primitives/money";

export const DOCUMENT_PUBLISHED_MESSAGE_TYPE = "email.document.published";

export const DOCUMENT_PUBLISHED_HTML =
  "<p>Document {{number}} for {{customerId}} totals {{total}} {{currency}}.</p>";

export const DOCUMENT_PUBLISHED_TEXT =
  "Document {{number}} for {{customerId}} totals {{total}} {{currency}}.";

export type DocumentPublishedVars = {
  number: string;
  customerId: string;
  total: string;
  currency: string;
};

/** Sum line gross amounts as a money string. */
export function documentTotalAmount(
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

export function renderDocumentPublishedEmail(vars: DocumentPublishedVars): {
  subject: string;
  html: string;
  text: string;
} {
  const record: Record<string, string> = {
    currency: vars.currency,
    customerId: vars.customerId,
    number: vars.number,
    total: vars.total,
  };
  return {
    html: renderEmailTemplate(DOCUMENT_PUBLISHED_HTML, record, { escapeHtml: true }),
    subject: renderEmailTemplate("Document {{number}} published", record),
    text: renderEmailTemplate(DOCUMENT_PUBLISHED_TEXT, record),
  };
}
