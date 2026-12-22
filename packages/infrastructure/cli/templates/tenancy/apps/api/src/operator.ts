import { createHash, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { requireEnv, sendError } from "./errors.js";

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function tokensEqual(left: string, right: string): boolean {
  return timingSafeEqual(digest(left), digest(right));
}

export function requireOperator(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const expected = requireEnv("OPERATOR_TOKEN");
  const header = req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  if (!token || !tokensEqual(token, expected)) {
    sendError(res, 401, "UNAUTHORIZED", "Operator authentication required");
    return;
  }
  next();
}
