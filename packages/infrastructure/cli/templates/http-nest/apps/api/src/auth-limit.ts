import { createRateLimiter } from "@eristack/runtime/rate-limit";
import type { NextFunction, Request, Response } from "express";

/** 30 calls a minute per address on every /auth route. */
export function createAuthLimit() {
  const authLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });
  return (req: Request, res: Response, next: NextFunction): void => {
    if (authLimiter.check(req.ip ?? "local").allowed) {
      next();
      return;
    }
    res.status(429).json({
      error: { code: "RATE_LIMITED", message: "Too many auth attempts" },
    });
  };
}
