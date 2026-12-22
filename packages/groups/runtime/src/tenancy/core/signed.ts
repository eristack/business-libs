import { createHmac, timingSafeEqual } from "node:crypto";

import { parseTenantKey, type TenantKey } from "./keys.js";
import {
  readHeader,
  type TenantRequestLike,
  type TenantSource,
} from "./sources.js";

const TENANT_HEADER = "x-eristack-tenant";
const TENANT_SIG_HEADER = "x-eristack-tenant-sig";
const DEFAULT_MAX_SKEW_MS = 300_000;

function assertSecret(secret: string): void {
  if (secret.length === 0) throw new Error("tenant signing secret must not be empty");
}

function hmacHex(secret: string, tenant: string, tsMs: number): string {
  return createHmac("sha256", secret)
    .update(`${tenant}|${tsMs}`)
    .digest("hex");
}

function equalHex(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function signTenantHeaders(input: {
  secret: string;
  tenant: TenantKey;
  nowMs?: number;
}): { "x-eristack-tenant": string; "x-eristack-tenant-sig": string } {
  assertSecret(input.secret);
  const tsMs = input.nowMs ?? Date.now();
  const hex = hmacHex(input.secret, input.tenant, tsMs);
  return {
    "x-eristack-tenant": input.tenant,
    "x-eristack-tenant-sig": `${tsMs}.${hex}`,
  };
}

export function fromSignedHeader(opts: {
  secret: string;
  maxSkewMs?: number;
  now?: () => number;
}): TenantSource {
  assertSecret(opts.secret);
  const maxSkewMs = opts.maxSkewMs ?? DEFAULT_MAX_SKEW_MS;
  const now = opts.now ?? Date.now;

  return (req: TenantRequestLike) => {
    const rawTenant = readHeader(req.headers, TENANT_HEADER);
    const rawSig = readHeader(req.headers, TENANT_SIG_HEADER);
    if (rawTenant == null || rawSig == null) return null;

    let tenant: TenantKey;
    try {
      tenant = parseTenantKey(rawTenant);
    } catch {
      return null;
    }

    const dot = rawSig.indexOf(".");
    if (dot <= 0 || dot === rawSig.length - 1) return null;
    const tsRaw = rawSig.slice(0, dot);
    const hex = rawSig.slice(dot + 1);
    if (!/^\d+$/.test(tsRaw) || hex.length === 0) return null;
    const tsMs = Number(tsRaw);
    if (!Number.isFinite(tsMs)) return null;

    const expected = hmacHex(opts.secret, tenant, tsMs);
    if (!equalHex(hex, expected)) return null;
    if (Math.abs(now() - tsMs) > maxSkewMs) return null;
    return tenant;
  };
}
