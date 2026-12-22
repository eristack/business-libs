import { createIdempotencyClientFetch } from "@eristack/runtime/idempotency/client";
import { authClient } from "./auth.js";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function authorizedFetch(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const send = async () => {
    const token = await authClient.ensureAccessToken();
    const headers = new Headers(init.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(input, { ...init, headers, credentials: "include" });
  };

  let response = await send();
  if (response.status === 401) {
    try {
      await authClient.refresh();
      response = await send();
    } catch {
      await authClient.logout().catch(() => undefined);
    }
  }
  return response;
}

const idempotentFetch = createIdempotencyClientFetch({
  fetch: (input, init) => authorizedFetch(String(input), init),
});

export async function apiJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await authorizedFetch(path, init);
  const body = (await response.json().catch(() => null)) as
    | T
    | { error?: { code?: string; message?: string } }
    | null;
  if (!response.ok) {
    const err = body as { error?: { code?: string; message?: string } } | null;
    throw new ApiError(
      err?.error?.message ?? `Request failed (${response.status})`,
      response.status,
      err?.error?.code,
    );
  }
  return body as T;
}

export async function apiPostIdempotent<T>(path: string, body: unknown): Promise<T> {
  const response = await idempotentFetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const parsed = (await response.json().catch(() => null)) as
    | T
    | { error?: { code?: string; message?: string } }
    | null;
  if (!response.ok) {
    const err = parsed as { error?: { code?: string; message?: string } } | null;
    throw new ApiError(
      err?.error?.message ?? `Request failed (${response.status})`,
      response.status,
      err?.error?.code,
    );
  }
  return parsed as T;
}

export { authorizedFetch };
