import { DEFAULT_RESERVED_TENANT_LABELS } from "../core/keys.js";
import { signTenantHeaders } from "../core/signed.js";
import { fromHost } from "../core/sources.js";
import { parseGatewayPath } from "./path.js";

const APP_NAME_PATTERN = /^[a-z][a-z0-9-]{0,30}$/;
const TENANT_LABEL_PATTERN = /^[a-z][a-z0-9-]{1,30}$/;
const DEFAULT_TIMEOUT_MS = 25_000;

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

export type TenantGatewayOptions = {
  baseDomain: string;
  apps: Record<string, string>;
  landing?: string;
  reserved?: Record<string, string>;
  secret: string;
  fetch?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
};

type FetchInit = RequestInit & { duplex?: "half" };

function stripPort(host: string): string {
  const colon = host.lastIndexOf(":");
  if (colon === -1) return host;
  const port = host.slice(colon + 1);
  if (port.length === 0 || !/^\d+$/.test(port)) return host;
  return host.slice(0, colon);
}

function isTenantLabelShape(raw: string): boolean {
  return (
    TENANT_LABEL_PATTERN.test(raw) && !raw.includes("--") && !raw.endsWith("-")
  );
}

function normalizeUpstream(raw: string, label: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`${label} must be an absolute http(s) URL`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`${label} must be an absolute http(s) URL`);
  }
  return raw.endsWith("/") ? raw.slice(0, -1) : raw;
}

function normalizeApps(apps: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, upstream] of Object.entries(apps)) {
    if (name.length === 0) {
      throw new Error("app name must not be empty");
    }
    if (!APP_NAME_PATTERN.test(name)) {
      throw new Error(`invalid app name: ${name}`);
    }
    out[name] = normalizeUpstream(upstream, `app "${name}" upstream`);
  }
  return out;
}

function normalizeReserved(
  reserved: Record<string, string> | undefined,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (reserved == null) return out;
  for (const [label, upstream] of Object.entries(reserved)) {
    if (!isTenantLabelShape(label)) {
      throw new Error(`invalid reserved label: ${label}`);
    }
    out[label] = normalizeUpstream(upstream, `reserved "${label}" upstream`);
  }
  return out;
}

function notFound(): Response {
  return new Response("Not found", {
    status: 404,
    headers: { "content-type": "text/plain" },
  });
}

function jsonError(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function readRawHost(request: Request): string {
  return request.headers.get("host") ?? new URL(request.url).host;
}

function hostLabel(host: string, baseDomain: string): string | null {
  const suffix = `.${baseDomain}`;
  if (!host.endsWith(suffix)) return null;
  const label = host.slice(0, host.length - suffix.length);
  if (label.length === 0 || label.includes(".")) return null;
  return label;
}

function copyRequestHeaders(request: Request): Headers {
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_HEADERS.has(lower)) return;
    if (lower === "host" || lower === "content-length") return;
    if (lower.startsWith("x-eristack-tenant")) return;
    headers.append(key, value);
  });
  return headers;
}

function copyResponseHeaders(upstream: Response): Headers {
  const headers = new Headers();
  const cookies = upstream.headers.getSetCookie();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_HEADERS.has(lower)) return;
    if (lower === "set-cookie") return;
    // fetch (undici) has already decoded the body; these headers describe the encoded bytes.
    // Passing them on makes browsers try to gunzip plain text. The platform re-compresses.
    if (lower === "content-encoding" || lower === "content-length") return;
    headers.append(key, value);
  });
  for (const cookie of cookies) {
    headers.append("set-cookie", cookie);
  }
  return headers;
}

function rewriteLocation(
  location: string,
  upstreamOrigin: string,
  publicBase: string,
): string {
  if (location === upstreamOrigin) return publicBase;
  if (location.startsWith(`${upstreamOrigin}/`) || location.startsWith(`${upstreamOrigin}?`)) {
    return `${publicBase}${location.slice(upstreamOrigin.length)}`;
  }
  return location;
}

function buildUpstreamUrl(
  upstream: string,
  path: string,
  search: string,
): URL | null {
  const origin = new URL(upstream).origin;
  const target = new URL(`${path}${search}`, `${origin}/`);
  if (target.origin !== origin) return null;
  return target;
}

function isTimeoutError(error: unknown, signal: AbortSignal): boolean {
  if (!signal.aborted) return false;
  const reason = signal.reason;
  if (reason instanceof Error && reason.name === "TimeoutError") return true;
  if (error instanceof Error && error.name === "TimeoutError") return true;
  if (error instanceof Error && error.name === "AbortError") return true;
  return signal.aborted;
}

async function forward(input: {
  request: Request;
  fetchFn: typeof fetch;
  timeoutMs: number;
  upstream: string;
  path: string;
  search: string;
  rawHost: string;
  proto: string;
  prefix: string | null;
  tenantHeaders: { "x-eristack-tenant": string; "x-eristack-tenant-sig": string } | null;
}): Promise<Response> {
  const target = buildUpstreamUrl(input.upstream, input.path, input.search);
  if (target == null) return notFound();

  const headers = copyRequestHeaders(input.request);
  headers.set("x-forwarded-host", input.rawHost);
  headers.set("x-forwarded-proto", input.proto);
  if (input.prefix != null) {
    headers.set("x-forwarded-prefix", input.prefix);
  }
  if (input.tenantHeaders != null) {
    headers.set("x-eristack-tenant", input.tenantHeaders["x-eristack-tenant"]);
    headers.set(
      "x-eristack-tenant-sig",
      input.tenantHeaders["x-eristack-tenant-sig"],
    );
  }

  const method = input.request.method;
  const init: FetchInit = {
    method,
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(input.timeoutMs),
  };
  if (method !== "GET" && method !== "HEAD") {
    init.body = input.request.body;
    init.duplex = "half";
  }

  let upstreamResponse: Response;
  try {
    upstreamResponse = await input.fetchFn(target, init);
  } catch (error) {
    if (isTimeoutError(error, init.signal as AbortSignal)) {
      return jsonError(504, "UPSTREAM_TIMEOUT");
    }
    return jsonError(502, "UPSTREAM_UNREACHABLE");
  }

  const responseHeaders = copyResponseHeaders(upstreamResponse);
  const location = responseHeaders.get("location");
  if (location != null) {
    const publicBase =
      input.prefix == null
        ? `${input.proto}://${input.rawHost}`
        : `${input.proto}://${input.rawHost}${input.prefix}`;
    responseHeaders.set(
      "location",
      rewriteLocation(location, new URL(input.upstream).origin, publicBase),
    );
  }

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  });
}

export function createTenantGateway(
  opts: TenantGatewayOptions,
): (request: Request) => Promise<Response> {
  if (opts.secret.length === 0) {
    throw new Error("tenant signing secret must not be empty");
  }

  const baseDomain = opts.baseDomain.toLowerCase();
  const apps = normalizeApps(opts.apps);
  const reserved = normalizeReserved(opts.reserved);
  const landing =
    opts.landing == null
      ? undefined
      : normalizeUpstream(opts.landing, "landing upstream");
  const fetchFn = opts.fetch ?? globalThis.fetch;
  const now = opts.now ?? Date.now;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const resolveTenant = fromHost({
    baseDomain,
    reserved: [...DEFAULT_RESERVED_TENANT_LABELS, ...Object.keys(reserved)],
  });

  return async (request: Request): Promise<Response> => {
    const rawHost = readRawHost(request);
    const host = stripPort(rawHost.toLowerCase());
    const url = new URL(request.url);
    const protoHeader = request.headers.get("x-forwarded-proto");
    // Only two values are meaningful; never reflect an arbitrary client-supplied string.
    const forwardedProto = protoHeader?.split(",")[0]?.trim().toLowerCase();
    const proto =
      forwardedProto === "http" || forwardedProto === "https"
        ? forwardedProto
        : url.protocol.replace(/:$/, "");

    const label = hostLabel(host, baseDomain);
    if (label != null && Object.prototype.hasOwnProperty.call(reserved, label)) {
      const reservedUpstream = reserved[label];
      if (reservedUpstream == null) return notFound();
      return forward({
        request,
        fetchFn,
        timeoutMs,
        upstream: reservedUpstream,
        path: url.pathname,
        search: url.search,
        rawHost,
        proto,
        prefix: null,
        tenantHeaders: null,
      });
    }

    const tenant = await resolveTenant({ host: rawHost, headers: {} });
    if (tenant == null) return notFound();

    const parsed = parseGatewayPath(url.pathname, apps);
    if (parsed == null) return notFound();

    if (parsed === "landing") {
      if (landing == null) return notFound();
      return forward({
        request,
        fetchFn,
        timeoutMs,
        upstream: landing,
        path: "/",
        search: url.search,
        rawHost,
        proto,
        prefix: null,
        tenantHeaders: signTenantHeaders({
          secret: opts.secret,
          tenant,
          nowMs: now(),
        }),
      });
    }

    if ("redirect" in parsed) {
      return new Response(null, {
        status: 308,
        headers: { location: `${parsed.redirect}${url.search}` },
      });
    }

    const appUpstream = apps[parsed.app];
    if (appUpstream == null) return notFound();
    return forward({
      request,
      fetchFn,
      timeoutMs,
      upstream: appUpstream,
      path: parsed.rest,
      search: url.search,
      rawHost,
      proto,
      prefix: `/${parsed.app}`,
      tenantHeaders: signTenantHeaders({
        secret: opts.secret,
        tenant,
        nowMs: now(),
      }),
    });
  };
}
