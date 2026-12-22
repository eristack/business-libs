import {
  InvalidAccessTokenError,
  InvalidCredentialsError,
  InvalidRefreshTokenError,
  JwtAuthError,
  RefreshTokenReuseError,
  SessionNotFoundError,
  UsernameTakenError,
} from "../core/errors.js";
import type { RestAuthConfig, RestErrorBody, RestResponse } from "./types.js";

export class JwtAuthIssueUnauthorizedConfigError extends JwtAuthError {
  constructor(
    message = "enableIssue requires authorizeIssue; POST /issue signs tokens for any subject",
  ) {
    super("JWT_AUTH_ISSUE_UNAUTHORIZED_CONFIG", message);
    this.name = "JwtAuthIssueUnauthorizedConfigError";
  }
}

export function assertIssueConfig(config: RestAuthConfig): void {
  if (config.enableIssue && typeof config.authorizeIssue !== "function") {
    throw new JwtAuthIssueUnauthorizedConfigError();
  }
}

export function toErrorResponse(error: unknown): RestResponse<RestErrorBody> {
  if (error instanceof RefreshTokenReuseError) {
    return {
      status: 401,
      body: { error: { code: error.code, message: error.message } },
    };
  }
  if (error instanceof InvalidRefreshTokenError) {
    return {
      status: 401,
      body: { error: { code: error.code, message: error.message } },
    };
  }
  if (error instanceof InvalidAccessTokenError) {
    return {
      status: 401,
      body: { error: { code: error.code, message: error.message } },
    };
  }
  if (error instanceof InvalidCredentialsError) {
    return {
      status: 401,
      body: { error: { code: error.code, message: error.message } },
    };
  }
  if (error instanceof UsernameTakenError) {
    return {
      status: 409,
      body: { error: { code: error.code, message: error.message } },
    };
  }
  if (error instanceof SessionNotFoundError) {
    return {
      status: 404,
      body: { error: { code: error.code, message: error.message } },
    };
  }
  if (error instanceof JwtAuthError) {
    return {
      status: 400,
      body: { error: { code: error.code, message: error.message } },
    };
  }

  return {
    status: 500,
    body: {
      error: {
        code: "INTERNAL_ERROR",
        message: error instanceof Error ? error.message : "Unexpected error",
      },
    },
  };
}
