import type { Response } from "express";
import { BusinessPolicyDeniedError } from "@eristack/access/pbac";
import { ForbiddenError } from "@eristack/access/rbac";
import { StaleEpochError } from "@eristack/runtime/epoch";
import { versionConflict } from "@eristack/runtime/store";
import {
  ConflictVersionError,
  InsufficientStockError,
  InventoryValidationError,
  isInsufficientStockMessage,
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
  if (error instanceof InsufficientStockError) {
    sendError(res, 409, error.code, error.message);
    return true;
  }
  if (error instanceof InventoryValidationError) {
    sendError(res, 400, error.code, error.message);
    return true;
  }
  if (error instanceof Error && isInsufficientStockMessage(error.message)) {
    sendError(res, 409, "BUSINESS_POLICY_DENIED", error.message);
    return true;
  }
  return false;
}
