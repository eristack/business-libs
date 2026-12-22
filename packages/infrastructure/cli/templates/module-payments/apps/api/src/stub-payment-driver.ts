import { createHmac } from "node:crypto";
import { checksumEquals, normalizeChecksumHex } from "@eristack/primitives/checksum";
import type { PaymentDriver } from "@eristack/payments/payment-manager";
import { createMemoryPaymentDriver } from "@eristack/payments/payment-manager/testing";

function rawBodyBytes(rawBody: string | Buffer | Record<string, unknown>): string {
  if (typeof rawBody === "string") return rawBody;
  if (Buffer.isBuffer(rawBody)) return rawBody.toString("utf8");
  return JSON.stringify(rawBody);
}

export function stubWebhookSignature(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

/** No-network stub driver. Webhook authenticity uses HMAC-SHA256 of the raw body. */
export function createStubPaymentDriver(options: { webhookSecret: string }): PaymentDriver {
  const inner = createMemoryPaymentDriver("stub");
  return {
    ...inner,
    gateway: "stub",
    verifyWebhook({ rawBody, headers }) {
      const signature = headers.get("x-stub-signature");
      if (!signature) return false;
      try {
        const expected = stubWebhookSignature(rawBodyBytes(rawBody), options.webhookSecret);
        return checksumEquals(
          normalizeChecksumHex(signature),
          normalizeChecksumHex(expected),
        );
      } catch {
        return false;
      }
    },
  };
}
