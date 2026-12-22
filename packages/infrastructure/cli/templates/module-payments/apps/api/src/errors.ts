import type { Response } from "express";
import { BusinessPolicyDeniedError } from "@eristack/access/pbac";
import { ForbiddenError } from "@eristack/access/rbac";
import {
  IdempotencyConflictError,
  InvalidPaymentInputError,
  PaymentIntentNotFoundError,
  UnknownGatewayError,
  WebhookVerificationError,
} from "@eristack/payments/payment-manager";
import { StaleEpochError } from "@eristack/runtime/epoch";
import { versionConflict } from "@eristack/runtime/store";
import {
  ConflictVersionError,
  DocumentNotSettleableError,
  OverSettlementError,
  UnknownSettlementCurrencyError,
} from "@{{project.name}}/domain";

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>,
): void {
  res.status(status).json({
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}

/** Map domain and library throws onto the canonical JSON envelope. */
export function mapDomainError(error: unknown, res: Response): boolean {
  if (error instanceof ConflictVersionError) {
    const mapped = versionConflict(error.message);
    res.status(mapped.status).json(mapped.body);
    return true;
  }
  if (error instanceof BusinessPolicyDeniedError) {
    res.status(409).json({
      error: {
        code: "BUSINESS_POLICY_DENIED",
        message: error.message,
        policyId: error.policyId,
        reason: error.reason,
      },
    });
    return true;
  }
  if (error instanceof ForbiddenError) {
    sendError(res, 403, "FORBIDDEN", error.message);
    return true;
  }
  if (error instanceof StaleEpochError) {
    res.setHeader("X-Epoch-Current", String(error.current));
    sendError(res, 409, "STALE_EPOCH", error.message);
    return true;
  }
  if (error instanceof DocumentNotSettleableError) {
    sendError(res, 409, error.code, error.message);
    return true;
  }
  if (error instanceof OverSettlementError) {
    sendError(res, 409, error.code, error.message);
    return true;
  }
  if (error instanceof UnknownSettlementCurrencyError) {
    sendError(res, 400, error.code, error.message);
    return true;
  }
  if (error instanceof WebhookVerificationError) {
    sendError(res, 401, error.code, error.message);
    return true;
  }
  if (error instanceof PaymentIntentNotFoundError) {
    sendError(res, 404, error.code, error.message);
    return true;
  }
  if (error instanceof UnknownGatewayError) {
    sendError(res, 400, error.code, error.message);
    return true;
  }
  if (error instanceof InvalidPaymentInputError) {
    sendError(res, 400, error.code, error.message);
    return true;
  }
  if (error instanceof IdempotencyConflictError) {
    sendError(res, 409, error.code, error.message);
    return true;
  }
  return false;
}
