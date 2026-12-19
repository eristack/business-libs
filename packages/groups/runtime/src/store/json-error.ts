export type StoreHandlerResponse<T = unknown> = {
  status: number;
  body: T;
  headers?: Record<string, string>;
};

/**
 * Conventional HTTP error codes aligned with Express adapters (apps may add domain codes).
 * @deprecated Moves to @eristack/runtime/store with the group migration; import path unchanged until then.
 */
export const BackseatErrorCodes = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  FORBIDDEN_PERMISSION: "FORBIDDEN_PERMISSION",
  FORBIDDEN_SCOPE: "FORBIDDEN_SCOPE",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT_VERSION: "CONFLICT_VERSION",
  POLICY_DENIED: "POLICY_DENIED",
  BUSINESS_POLICY_DENIED: "BUSINESS_POLICY_DENIED",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type BackseatErrorCode =
  (typeof BackseatErrorCodes)[keyof typeof BackseatErrorCodes] | string;

/** @deprecated Moves to @eristack/runtime/store with the group migration; import path unchanged until then. */
export type JsonErrorBody = {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    [key: string]: unknown;
  };
};

/** @deprecated Moves to @eristack/runtime/store with the group migration; import path unchanged until then. */
export type JsonErrorInput = {
  status: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
};

/**
 * Standard error envelope for Backseat handlers — same shape as Express/PBAC 409 responses.
 * Return from handlers or throw {@link BackseatError} subclasses caught by `handle()`.
 * @deprecated Moves to @eristack/runtime/store with the group migration; import path unchanged until then.
 */
export function jsonError(input: JsonErrorInput): StoreHandlerResponse<JsonErrorBody> {
  return {
    status: input.status,
    headers: { "Content-Type": "application/json" },
    body: {
      error: {
        code: input.code,
        message: input.message,
        ...(input.details ? { details: input.details } : {}),
      },
    },
  };
}

/** @deprecated Moves to @eristack/runtime/store with the group migration; import path unchanged until then. */
export function versionConflict(
  message = "Document version conflict",
  details?: Record<string, unknown>,
): StoreHandlerResponse<JsonErrorBody> {
  return jsonError({
    status: 409,
    code: BackseatErrorCodes.CONFLICT_VERSION,
    message,
    details,
  });
}
