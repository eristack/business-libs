import type { BackseatEngineResponse, HttpMethod } from "./engine-types.js";
import {
  BackseatErrorCodes,
  jsonError,
  type JsonErrorBody,
} from "../json-error.js";

/** Normalize mount prefix: trim, ensure leading `/`, strip trailing `/`. */
export function normalizeBasePath(basePath?: string, fallback = ""): string {
  const raw = (basePath ?? fallback).trim();
  if (!raw) return "";
  return raw.startsWith("/") ? raw.replace(/\/$/, "") : `/${raw}`.replace(/\/$/, "");
}

/** Join base mount + route segment (doc-number / jwt-auth style). */
export function joinRoutePath(base: string, segment: string): string {
  const left = base.replace(/\/$/, "");
  const right = segment.startsWith("/") ? segment : `/${segment}`;
  const joined = `${left}${right}`;
  return joined || "/";
}

export function validationError(
  message: string,
  details?: Record<string, unknown>,
): BackseatEngineResponse<JsonErrorBody> {
  return jsonError({
    status: 400,
    code: BackseatErrorCodes.VALIDATION_ERROR,
    message,
    details,
  });
}

export function policyDenied(
  message: string,
  details?: Record<string, unknown>,
): BackseatEngineResponse<JsonErrorBody> {
  return jsonError({
    status: 409,
    code: BackseatErrorCodes.POLICY_DENIED,
    message,
    details,
  });
}

/** PBAC deny — `BUSINESS_POLICY_DENIED` with policyId/reason on error object. */
export function businessPolicyDenied(
  policyId: string,
  reason?: string,
): BackseatEngineResponse {
  return {
    status: 409,
    body: {
      error: {
        code: BackseatErrorCodes.BUSINESS_POLICY_DENIED,
        message: reason
          ? `Business policy "${policyId}" denied: ${reason}`
          : `Business policy "${policyId}" denied`,
        policyId,
        ...(reason ? { reason } : {}),
      },
    },
  };
}

/** Return error response when value missing — does not throw. */
export function requireParam<T>(
  value: T | undefined | null,
  message: string,
): T | BackseatEngineResponse<JsonErrorBody> {
  if (value === undefined || value === null || value === "") {
    return validationError(message);
  }
  return value;
}

export function registerMountedRoutes(
  api: { registerRoute: (route: any) => void },
  basePath: string,
  routes: Array<{
    method: HttpMethod;
    segment: string;
    name?: string;
    handler: (ctx: any) => any | Promise<any>;
  }>,
): void {
  const base = normalizeBasePath(basePath);
  for (const route of routes) {
    api.registerRoute({
      method: route.method,
      path: joinRoutePath(base, route.segment),
      name: route.name,
      handler: async (ctx: any) => route.handler(ctx),
    });
  }
}

export { jsonError, versionConflict, BackseatErrorCodes } from "../json-error.js";
