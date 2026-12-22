export const CLI_ERROR_CODES = [
  "ANSWERS_INVALID",
  "CONSTRAINT_VIOLATED",
  "DIR_NOT_EMPTY",
  "EXPLAIN_UNKNOWN",
  "ADD_NOT_ADDITIVE",
  "ADD_CONFLICT",
] as const;

export type CliErrorCode = (typeof CLI_ERROR_CODES)[number];

export class CliError extends Error {
  readonly code: CliErrorCode;
  readonly reason: string;

  constructor(code: CliErrorCode, reason: string) {
    super(reason);
    this.name = "CliError";
    this.code = code;
    this.reason = reason;
  }
}

export type CliErrorEnvelope = {
  error: {
    code: CliErrorCode;
    message: string;
    reason: string;
  };
};

export function errorEnvelope(error: CliError): CliErrorEnvelope {
  return {
    error: {
      code: error.code,
      message: error.message,
      reason: error.reason,
    },
  };
}

export function isCliError(value: unknown): value is CliError {
  return value instanceof CliError;
}
