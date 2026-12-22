import type { JwtAuth } from "@eristack/access/jwt-auth";
import { jsonError } from "@eristack/runtime/store";
import type { BackseatHandlerContext } from "@eristack/backseat";

export type Authed = { subject: string };

function header(
  headers: Record<string, string> | undefined,
  name: string,
): string | undefined {
  if (!headers) return undefined;
  const lower = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lower) return value;
  }
  return undefined;
}

export function requestHeader(
  ctx: BackseatHandlerContext,
  name: string,
): string | undefined {
  return header(ctx.req.headers, name);
}

export async function requireSubject(
  jwtAuth: JwtAuth,
  ctx: BackseatHandlerContext,
): Promise<Authed | ReturnType<typeof jsonError>> {
  const raw = requestHeader(ctx, "authorization") ?? "";
  const token = raw.toLowerCase().startsWith("bearer ") ? raw.slice(7).trim() : "";
  if (!token) {
    return jsonError({
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Authentication required",
    });
  }
  try {
    const verified = await jwtAuth.verifyAccessToken(token);
    return { subject: verified.subject };
  } catch {
    return jsonError({
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Invalid or expired access token",
    });
  }
}

export function isAuthFailure(
  value: Authed | ReturnType<typeof jsonError>,
): value is ReturnType<typeof jsonError> {
  return "status" in value && value.status === 401;
}
