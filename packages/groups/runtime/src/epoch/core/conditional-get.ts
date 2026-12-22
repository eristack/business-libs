import type { Epoch, EpochScope } from "./types.js";

export type ConditionalGetHeaders =
  | Record<string, string | undefined>
  | { get(name: string): string | null | undefined };

export type ConditionalGetInput = {
  headers?: ConditionalGetHeaders;
  epoch: Pick<Epoch, "currentMany">;
  scopes: readonly EpochScope[];
  body: unknown;
  extraHeaders?: Record<string, string>;
};

export type ConditionalGetResult = {
  status: 200 | 304;
  body: unknown;
  headers: Record<string, string>;
};

/** Cache-Control for master-data GETs that also send ETag / Vary. */
export const MASTER_CACHE_HEADERS = {
  "Cache-Control": "private, max-age=300",
} as const;

function headerValue(
  headers: ConditionalGetHeaders | undefined,
  name: string,
): string {
  if (!headers) return "";
  if (typeof (headers as { get?: unknown }).get === "function") {
    return (headers as { get(name: string): string | null | undefined }).get(
      name,
    ) ?? "";
  }
  const want = name.toLowerCase();
  for (const [key, value] of Object.entries(
    headers as Record<string, string | undefined>,
  )) {
    if (key.toLowerCase() === want) return value ?? "";
  }
  return "";
}

/**
 * Non-cryptographic 53-bit string hash (cyrb53). Enough for an HTTP validator;
 * runs in Node and in the browser. Not a substitute for `@eristack/primitives/checksum`.
 */
function hashString(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * ETag = epoch versions + hash of the exact body. A 304 is only possible when
 * the response for THIS caller would be byte-identical, so a cached answer
 * cannot be replayed to a different user. Hash the **post-redaction** body
 * (permission- and assignment-scoped). Epoch versions keep the tag changing
 * on writes even when the body looks the same. Always sets `Vary: Authorization`.
 */
export async function conditionalGet(
  input: ConditionalGetInput,
): Promise<ConditionalGetResult> {
  const { epoch, scopes, body, extraHeaders } = input;
  const versions = await epoch.currentMany([...scopes]);
  const epochs = scopes
    .map((scope) => `${scope}:${versions[scope] ?? 0}`)
    .join(",");
  const etag = `"${epochs}:${hashString(JSON.stringify(body))}"`;
  const headers = {
    ETag: etag,
    Vary: "Authorization",
    ...extraHeaders,
  };
  const inm = headerValue(input.headers, "if-none-match");
  if (inm && inm === etag) {
    return { status: 304, body: null, headers };
  }
  return { status: 200, body, headers };
}
