import { parseTenantKey, type TenantKey } from "./keys.js";

export type TenantRequestLike = {
  host?: string;
  headers: Record<string, string | string[] | undefined>;
};

export type TenantSource = (
  req: TenantRequestLike,
) => TenantKey | null | Promise<TenantKey | null>;

export function readHeader(
  headers: TenantRequestLike["headers"],
  name: string,
): string | undefined {
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() !== wanted) continue;
    if (Array.isArray(value)) return value[0];
    return value;
  }
  return undefined;
}

function tryParseTenantKey(
  raw: string,
  reserved?: string[],
): TenantKey | null {
  try {
    return parseTenantKey(raw, reserved ? { reserved } : undefined);
  } catch {
    return null;
  }
}

function stripPort(host: string): string {
  const colon = host.lastIndexOf(":");
  if (colon === -1) return host;
  const port = host.slice(colon + 1);
  if (port.length === 0 || !/^\d+$/.test(port)) return host;
  return host.slice(0, colon);
}

export function fromHost(opts: {
  baseDomain: string;
  reserved?: string[];
}): TenantSource {
  const baseDomain = opts.baseDomain.toLowerCase();
  const suffix = `.${baseDomain}`;

  return (req) => {
    const rawHost = req.host ?? readHeader(req.headers, "host");
    if (rawHost == null || rawHost.length === 0) return null;
    const host = stripPort(rawHost.toLowerCase());
    if (!host.endsWith(suffix)) return null;
    const label = host.slice(0, host.length - suffix.length);
    if (label.length === 0 || label.includes(".")) return null;
    return tryParseTenantKey(label, opts.reserved);
  };
}

export function fromHeader(opts: {
  name: string;
  allowInProduction?: boolean;
}): TenantSource {
  if (
    process.env.NODE_ENV === "production" &&
    opts.allowInProduction !== true
  ) {
    throw new Error(
      "fromHeader is disabled in production unless allowInProduction is true",
    );
  }

  return (req) => {
    const raw = readHeader(req.headers, opts.name);
    if (raw == null || raw.length === 0) return null;
    return tryParseTenantKey(raw);
  };
}

export function createTenantResolver(
  sources: TenantSource[],
  opts?: { fallback?: TenantKey },
): { resolve(req: TenantRequestLike): Promise<TenantKey | null> } {
  return {
    async resolve(req) {
      for (const source of sources) {
        const key = await source(req);
        if (key != null) return key;
      }
      return opts?.fallback ?? null;
    },
  };
}
