export const SECRET = "gateway-secret";
export const BASE = "demo.example.com";
export const MES_ORIGIN = "https://erista-mes.vercel.app";
export const BOOKS_ORIGIN = "https://erista-books.vercel.app";
export const LANDING_ORIGIN = "https://erista-landing.vercel.app";
export const ADMIN_ORIGIN = "https://erista-admin.vercel.app";

export type RecordedCall = {
  url: string;
  method: string;
  headers: Headers;
  bodyText: string | null;
  redirect: RequestRedirect | undefined;
};

export function createRecorder(
  respond: (request: Request) => Response | Promise<Response> = () =>
    new Response("ok", { status: 200, headers: { "x-upstream": "1" } }),
): { fetch: typeof fetch; calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const bodyText =
      request.method === "GET" || request.method === "HEAD"
        ? null
        : await request.text();
    calls.push({
      url: request.url,
      method: request.method,
      headers: request.headers,
      bodyText,
      redirect: init?.redirect,
    });
    return respond(request);
  };
  return { fetch: fetchImpl, calls };
}

export function gatewayRequest(
  path: string,
  init: RequestInit & { host?: string } = {},
): Request {
  const host = init.host ?? `acme.${BASE}`;
  const headers = new Headers(init.headers);
  if (!headers.has("host")) headers.set("host", host);
  const { host: _host, ...rest } = init;
  return new Request(`https://${host}${path}`, { ...rest, headers });
}

export function headerRecord(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}
