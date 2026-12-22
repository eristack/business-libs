import type { ErrorRequestHandler, Request } from "express";

import { mapTenantError } from "../core/errors.js";

export function tenantErrorHandler(opts?: {
  onError?: (err: unknown, req: Request) => void;
}): ErrorRequestHandler {
  return (err, req, res, next) => {
    const mapped = mapTenantError(err);
    if (!mapped) {
      next(err);
      return;
    }
    opts?.onError?.(err, req);
    if (res.headersSent) {
      next(err);
      return;
    }
    res.status(mapped.status).json(mapped.body);
  };
}
