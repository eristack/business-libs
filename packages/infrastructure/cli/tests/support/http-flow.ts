import http from "node:http";
import https from "node:https";

export type HttpFlowResult = {
  documentId: string;
  documentNumber: string;
};

export type HttpFlowOptions = {
  host?: string;
  pathPrefix?: string;
  operatorToken?: string;
};

type JsonResponse = {
  status: number;
  ok: boolean;
  url: string;
  text: string;
  json: unknown;
};

function fail(message: string): never {
  throw new Error(message);
}

function parseJson(url: string, text: string): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    fail(`Expected JSON from ${url}, got: ${text.slice(0, 200)}`);
  }
}

async function readJson(response: Response): Promise<unknown> {
  return parseJson(response.url, await response.text());
}

function joinUrl(baseUrl: string, pathPrefix: string | undefined, route: string): string {
  const prefix = pathPrefix?.replace(/\/$/, "") ?? "";
  const suffix = route.startsWith("/") ? route : `/${route}`;
  return `${baseUrl.replace(/\/$/, "")}${prefix}${suffix}`;
}

/**
 * Node fetch cannot set Host. Tenant routing reads Host, so tests use
 * http.request / https.request when a Host header is required.
 */
export async function requestJson(
  urlString: string,
  init: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    host?: string;
  } = {},
): Promise<JsonResponse> {
  if (!init.host) {
    const response = await fetch(urlString, {
      method: init.method,
      headers: init.headers,
      body: init.body,
    });
    const text = await response.text();
    return {
      status: response.status,
      ok: response.ok,
      url: response.url,
      text,
      json: parseJson(response.url, text),
    };
  }

  const url = new URL(urlString);
  const transport = url.protocol === "https:" ? https : http;
  const headers = { ...(init.headers ?? {}), host: init.host };
  const text = await new Promise<string>((resolve, reject) => {
    const req = transport.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port,
        path: `${url.pathname}${url.search}`,
        method: init.method ?? "GET",
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        res.on("end", () => {
          (res as typeof res & { statusCode?: number }).statusCode;
          resolve(
            JSON.stringify({
              status: res.statusCode ?? 0,
              text: Buffer.concat(chunks).toString("utf8"),
            }),
          );
        });
      },
    );
    req.on("error", reject);
    if (init.body) req.write(init.body);
    req.end();
  });
  const packed = JSON.parse(text) as { status: number; text: string };
  return {
    status: packed.status,
    ok: packed.status >= 200 && packed.status < 300,
    url: urlString,
    text: packed.text,
    json: parseJson(urlString, packed.text),
  };
}

async function provisionTenant(
  baseUrl: string,
  key: string,
  operatorToken: string,
): Promise<void> {
  const denied = await requestJson(`${baseUrl}/admin/tenants`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ key, name: key }),
  });
  if (denied.status !== 401) {
    fail(`POST /admin/tenants without operator auth expected 401, got ${denied.status}`);
  }
  const created = await requestJson(`${baseUrl}/admin/tenants`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${operatorToken}`,
    },
    body: JSON.stringify({ key, name: key }),
  });
  if (created.status !== 201 && created.status !== 200) {
    fail(`POST /admin/tenants ${key} expected 201, got ${created.status}: ${created.text.slice(0, 400)}`);
  }
}

/**
 * Shared generated-app HTTP proof: health, register/login, two-currency
 * numbered document, Idempotency-Key replay, stale PATCH → 409.
 */
export async function runDocumentHttpFlow(
  baseUrl: string,
  options: HttpFlowOptions = {},
): Promise<HttpFlowResult> {
  const host = options.host;
  const prefix = options.pathPrefix;
  const health = await requestJson(joinUrl(baseUrl, prefix, "/health"), { host });
  if (health.status !== 200) {
    fail(`GET /health expected 200, got ${health.status}`);
  }

  const register = await requestJson(joinUrl(baseUrl, prefix, "/auth/register"), {
    method: "POST",
    host,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      username: "smoke",
      password: "smoke-password",
      displayName: "Smoke",
    }),
  });
  if (register.status !== 201) {
    fail(`POST /auth/register expected 201, got ${register.status}: ${register.text.slice(0, 400)}`);
  }

  const login = await requestJson(joinUrl(baseUrl, prefix, "/auth/login"), {
    method: "POST",
    host,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "smoke", password: "smoke-password" }),
  });
  if (login.status !== 200) {
    fail(`POST /auth/login expected 200, got ${login.status}: ${login.text.slice(0, 400)}`);
  }
  const tokens = login.json as { accessToken?: string };
  if (!tokens.accessToken) fail("POST /auth/login did not return accessToken");

  const signedOut = await requestJson(joinUrl(baseUrl, prefix, "/documents"), { host });
  const refusal = signedOut.json as { error?: { code?: string } } | null;
  if (signedOut.status !== 401 || refusal?.error?.code !== "MISSING_ACCESS_TOKEN") {
    fail(`GET /documents without a token expected 401 MISSING_ACCESS_TOKEN, got ${signedOut.status}: ${signedOut.text.slice(0, 200)}`);
  }

  const payload = {
    currency: "USD",
    customerId: "cust-1",
    lines: [
      { currency: "USD", quantity: "2", unitPrice: "19.99" },
      { currency: "IDR", quantity: "1", unitPrice: "15000.50" },
    ],
  };
  const headers = {
    "content-type": "application/json",
    authorization: `Bearer ${tokens.accessToken}`,
    "Idempotency-Key": "smoke-doc-1",
  };
  const created = await requestJson(joinUrl(baseUrl, prefix, "/documents"), {
    method: "POST",
    host,
    headers,
    body: JSON.stringify(payload),
  });
  if (created.status !== 200) {
    fail(`POST /documents expected 200, got ${created.status}: ${created.text.slice(0, 400)}`);
  }
  const document = created.json as {
    id: string;
    number: string;
    version: number;
    lines: Array<{ unitPrice: string; currency: string }>;
  };
  if (!/^DOC-/.test(document.number)) {
    fail(`Document number ${document.number} does not match /^DOC-/`);
  }
  if (document.lines.length !== 2) {
    fail(`Expected 2 document lines, got ${document.lines.length}`);
  }
  if (document.lines[0]?.unitPrice !== "19.99") {
    fail(`Expected unitPrice "19.99", got ${String(document.lines[0]?.unitPrice)}`);
  }
  if (typeof document.lines[0]?.unitPrice !== "string") {
    fail("unitPrice must stay a string");
  }
  if (document.lines[1]?.currency !== "IDR") {
    fail(`Expected second line currency IDR, got ${String(document.lines[1]?.currency)}`);
  }

  const replay = await requestJson(joinUrl(baseUrl, prefix, "/documents"), {
    method: "POST",
    host,
    headers,
    body: JSON.stringify(payload),
  });
  if (replay.status !== 200) {
    fail(`Idempotent replay expected 200, got ${replay.status}`);
  }
  const replayed = replay.json as { id: string; number: string };
  if (replayed.id !== document.id) {
    fail(`Replay id ${replayed.id} !== ${document.id}`);
  }
  if (replayed.number !== document.number) {
    fail(`Replay number ${replayed.number} !== ${document.number}`);
  }

  const stale = await requestJson(joinUrl(baseUrl, prefix, `/documents/${document.id}`), {
    method: "PATCH",
    host,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${tokens.accessToken}`,
    },
    body: JSON.stringify({ expectedVersion: 0, action: "submit" }),
  });
  if (stale.status !== 409) {
    fail(`Stale PATCH expected 409, got ${stale.status}`);
  }
  const staleBody = stale.json as { error?: { code?: string } };
  if (staleBody.error?.code !== "CONFLICT_VERSION") {
    fail(`Stale PATCH expected CONFLICT_VERSION, got ${String(staleBody.error?.code)}`);
  }

  await runStatusRules({
    url: joinUrl(baseUrl, prefix, `/documents/${document.id}`),
    host,
    accessToken: tokens.accessToken as string,
    version: document.version,
  });

  return { documentId: document.id, documentNumber: document.number };
}

/** A client names a step. It cannot choose the status, and it cannot skip a step. */
async function runStatusRules(input: {
  url: string;
  host?: string;
  accessToken: string;
  version: number;
}): Promise<void> {
  const patch = (body: Record<string, unknown>) =>
    requestJson(input.url, {
      method: "PATCH",
      host: input.host,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${input.accessToken}`,
      },
      body: JSON.stringify({ expectedVersion: input.version, ...body }),
    });
  const codeOf = (json: unknown) => (json as { error?: { code?: string } }).error?.code;

  const chosen = await patch({ status: "published" });
  if (chosen.status !== 400 || codeOf(chosen.json) !== "VALIDATION_ERROR") {
    fail(`PATCH with a status and no action expected 400, got ${chosen.status}: ${chosen.text.slice(0, 200)}`);
  }

  const skipped = await patch({ action: "publish", status: "published" });
  if (skipped.status !== 409 || codeOf(skipped.json) !== "BUSINESS_POLICY_DENIED") {
    fail(`Publishing a draft expected 409 BUSINESS_POLICY_DENIED, got ${skipped.status}: ${skipped.text.slice(0, 200)}`);
  }

  // What the web app sends when someone clicks Submit.
  const submitted = await patch({ action: "submit" });
  const after = submitted.json as { status?: string; version?: number };
  if (submitted.status !== 200 || after.status !== "submitted") {
    fail(`Submit expected 200 and "submitted", got ${submitted.status}: ${submitted.text.slice(0, 200)}`);
  }
  if (after.version !== input.version + 1) {
    fail(`Submit expected version ${input.version + 1}, got ${String(after.version)}`);
  }

  const read = await requestJson(input.url, {
    host: input.host,
    headers: { authorization: `Bearer ${input.accessToken}` },
  });
  const status = (read.json as { status?: string }).status;
  if (read.status !== 200 || status !== "submitted") {
    fail(`GET after submit expected "submitted", got ${read.status} ${String(status)}`);
  }
}

export async function runTenancyHttpFlow(
  apiBaseUrl: string,
  options: {
    operatorToken: string;
    baseDomain?: string;
    gatewayBaseUrl?: string;
    pathPrefix?: string;
  },
): Promise<void> {
  const baseDomain = options.baseDomain ?? "example.com";
  const publicBase = options.gatewayBaseUrl ?? apiBaseUrl;
  const pathPrefix = options.pathPrefix ?? (options.gatewayBaseUrl ? "/api" : "");

  await provisionTenant(apiBaseUrl, "acme", options.operatorToken);
  await provisionTenant(apiBaseUrl, "beta", options.operatorToken);

  const acmeHost = `acme.${baseDomain}`;
  const betaHost = `beta.${baseDomain}`;
  const created = await runDocumentHttpFlow(publicBase, {
    host: acmeHost,
    pathPrefix,
  });

  const betaList = await requestJson(joinUrl(publicBase, pathPrefix, "/documents"), {
    host: betaHost,
    headers: {
      authorization: `Bearer ${(
        await loginOnHost(publicBase, pathPrefix, betaHost)
      )}`,
    },
  });
  if (betaList.status !== 200) {
    fail(`GET /documents on beta expected 200, got ${betaList.status}: ${betaList.text.slice(0, 400)}`);
  }
  const betaBody = betaList.json as { rows?: Array<{ id: string }>; items?: Array<{ id: string }> };
  const betaRows = betaBody.rows ?? betaBody.items ?? [];
  if (betaRows.some((row) => row.id === created.documentId)) {
    fail("Document created in acme is visible in beta");
  }

  const acmeLogin = await requestJson(joinUrl(publicBase, pathPrefix, "/auth/login"), {
    method: "POST",
    host: acmeHost,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "smoke", password: "smoke-password" }),
  });
  const acmeToken = (acmeLogin.json as { accessToken?: string }).accessToken;
  if (!acmeToken) fail("acme login did not return accessToken");

  const stolen = await requestJson(joinUrl(publicBase, pathPrefix, "/documents"), {
    host: betaHost,
    headers: { authorization: `Bearer ${acmeToken}` },
  });
  if (stolen.status !== 401) {
    fail(`JWT for acme on beta expected 401, got ${stolen.status}: ${stolen.text.slice(0, 200)}`);
  }

  const unknown = await requestJson(joinUrl(publicBase, pathPrefix, "/documents"), {
    host: `unknown.${baseDomain}`,
  });
  if (unknown.status !== 404 && unknown.status !== 400) {
    fail(`Unknown tenant host expected 404 or 400, got ${unknown.status}: ${unknown.text.slice(0, 200)}`);
  }
}

async function loginOnHost(
  baseUrl: string,
  pathPrefix: string,
  host: string,
): Promise<string> {
  const register = await requestJson(joinUrl(baseUrl, pathPrefix, "/auth/register"), {
    method: "POST",
    host,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      username: "smoke",
      password: "smoke-password",
      displayName: "Smoke",
    }),
  });
  if (register.status !== 201 && register.status !== 409) {
    fail(`beta register expected 201 or 409, got ${register.status}: ${register.text.slice(0, 200)}`);
  }
  const login = await requestJson(joinUrl(baseUrl, pathPrefix, "/auth/login"), {
    method: "POST",
    host,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "smoke", password: "smoke-password" }),
  });
  if (login.status !== 200) {
    fail(`beta login expected 200, got ${login.status}: ${login.text.slice(0, 200)}`);
  }
  const token = (login.json as { accessToken?: string }).accessToken;
  if (!token) fail("beta login did not return accessToken");
  return token;
}

export async function runOAuthHttpFlow(baseUrl: string): Promise<void> {
  const redirectUri = `${baseUrl.replace(/\/$/, "")}/oauth/memory/callback`;
  const login = await fetch(
    `${baseUrl.replace(/\/$/, "")}/oauth/memory/login?redirect_uri=${encodeURIComponent(redirectUri)}`,
    { redirect: "manual" },
  );
  if (login.status !== 302) {
    fail(`GET /oauth/memory/login expected 302, got ${login.status}: ${(await login.text()).slice(0, 200)}`);
  }
  const location = login.headers.get("location");
  if (!location) fail("OAuth login did not return a Location header");
  const authorize = new URL(location);
  const code = authorize.searchParams.get("code");
  const state = authorize.searchParams.get("state");
  if (!code || !state) fail("OAuth IdP redirect missing code or state");
  const callback = await requestJson(
    `${baseUrl.replace(/\/$/, "")}/oauth/memory/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`,
  );
  if (callback.status !== 200) {
    fail(`GET /oauth/memory/callback expected 200, got ${callback.status}: ${callback.text.slice(0, 400)}`);
  }
  const tokens = callback.json as { accessToken?: string };
  if (!tokens.accessToken) fail("OAuth callback did not return accessToken");
}

export async function runMagicLinkHttpFlow(baseUrl: string): Promise<void> {
  const register = await requestJson(`${baseUrl}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      username: "magic",
      password: "magic-password",
      displayName: "Magic",
      email: "magic@example.test",
    }),
  });
  if (register.status !== 201) {
    fail(`POST /auth/register for magic-link expected 201, got ${register.status}: ${register.text.slice(0, 400)}`);
  }
  const requested = await requestJson(`${baseUrl}/auth/magic-link`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "magic@example.test" }),
  });
  if (requested.status !== 202) {
    fail(`POST /auth/magic-link expected 202, got ${requested.status}: ${requested.text.slice(0, 400)}`);
  }
  const captured = await requestJson(`${baseUrl}/auth/magic-link/capture`);
  if (captured.status !== 200) {
    fail(`GET /auth/magic-link/capture expected 200, got ${captured.status}: ${captured.text.slice(0, 200)}`);
  }
  const messages = (captured.json as { messages?: string[] }).messages ?? [];
  const last = messages.at(-1) ?? "";
  const token = /token=([A-Za-z0-9_-]+)/.exec(last)?.[1];
  if (!token) fail(`Magic-link email did not contain a token: ${last.slice(0, 200)}`);
  const redeem = await requestJson(`${baseUrl}/auth/magic-link/redeem`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (redeem.status !== 200) {
    fail(`POST /auth/magic-link/redeem expected 200, got ${redeem.status}: ${redeem.text.slice(0, 400)}`);
  }
  const tokens = redeem.json as { accessToken?: string };
  if (!tokens.accessToken) fail("Magic-link redeem did not return accessToken");
}

export async function runApiKeyHttpFlow(baseUrl: string): Promise<void> {
  const login = await requestJson(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "smoke", password: "smoke-password" }),
  });
  if (login.status !== 200) {
    fail(`API-key cell login expected 200, got ${login.status}: ${login.text.slice(0, 200)}`);
  }
  const accessToken = (login.json as { accessToken?: string }).accessToken;
  if (!accessToken) fail("API-key cell login did not return accessToken");
  const minted = await requestJson(`${baseUrl}/partner/keys`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ partnerId: "partner-1", label: "matrix" }),
  });
  if (minted.status !== 201) {
    fail(`POST /partner/keys expected 201, got ${minted.status}: ${minted.text.slice(0, 400)}`);
  }
  const key = (minted.json as { key?: string }).key;
  if (!key) fail("POST /partner/keys did not return key");
  const ok = await requestJson(`${baseUrl}/partner/ping`, {
    headers: { "x-api-key": key },
  });
  if (ok.status !== 200) {
    fail(`GET /partner/ping with valid key expected 200, got ${ok.status}: ${ok.text.slice(0, 200)}`);
  }
  const denied = await requestJson(`${baseUrl}/partner/ping`, {
    headers: { "x-api-key": "esk_wrongkeywrongkeywrongkey12" },
  });
  if (denied.status !== 401) {
    fail(`GET /partner/ping with wrong key expected 401, got ${denied.status}: ${denied.text.slice(0, 200)}`);
  }
}

export async function runAbacHttpFlow(
  baseUrl: string,
  documentId: string,
): Promise<void> {
  const login = await requestJson(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "smoke", password: "smoke-password" }),
  });
  const accessToken = (login.json as { accessToken?: string }).accessToken;
  if (!accessToken) fail("ABAC cell login did not return accessToken");
  const current = await requestJson(`${baseUrl}/documents/${documentId}`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (current.status !== 200) {
    fail(`GET /documents/:id expected 200, got ${current.status}`);
  }
  const version = (current.json as { version?: number }).version;
  if (!Number.isInteger(version)) fail("Document version missing");
  const cancelled = await requestJson(`${baseUrl}/documents/${documentId}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ expectedVersion: version, action: "cancel" }),
  });
  const closed = cancelled.json as { status?: string; version?: number };
  if (cancelled.status !== 200 || closed.status !== "cancelled") {
    fail(`PATCH cancel expected 200 and "cancelled", got ${cancelled.status}: ${cancelled.text.slice(0, 400)}`);
  }
  const denied = await requestJson(`${baseUrl}/documents/${documentId}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ expectedVersion: closed.version, action: "submit" }),
  });
  if (denied.status !== 409) {
    fail(`ABAC deny expected 409 (POLICY_DENIED is a 409 flavour), got ${denied.status}: ${denied.text.slice(0, 400)}`);
  }
  const body = denied.json as { error?: { code?: string } };
  if (body.error?.code !== "POLICY_DENIED") {
    fail(`ABAC deny expected POLICY_DENIED, got ${String(body.error?.code)}`);
  }
}

async function loginSmoke(baseUrl: string): Promise<string> {
  const login = await requestJson(`${baseUrl.replace(/\/$/, "")}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "smoke", password: "smoke-password" }),
  });
  if (login.status !== 200) {
    fail(`POST /auth/login expected 200, got ${login.status}: ${login.text.slice(0, 200)}`);
  }
  const accessToken = (login.json as { accessToken?: string }).accessToken;
  if (!accessToken) fail("POST /auth/login did not return accessToken");
  return accessToken;
}

async function publishDocument(
  baseUrl: string,
  accessToken: string,
  documentId: string,
  version: number,
): Promise<number> {
  const submitted = await requestJson(`${baseUrl}/documents/${documentId}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ expectedVersion: version, action: "submit" }),
  });
  const waiting = submitted.json as { status?: string; version?: number };
  if (submitted.status !== 200 || waiting.status !== "submitted") {
    fail(`PATCH submit expected 200 and "submitted", got ${submitted.status}: ${submitted.text.slice(0, 400)}`);
  }
  if (!Number.isInteger(waiting.version)) fail("Submit did not return version");
  const published = await requestJson(`${baseUrl}/documents/${documentId}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ expectedVersion: waiting.version, action: "publish" }),
  });
  const done = published.json as { status?: string; version?: number };
  if (published.status !== 200 || done.status !== "published") {
    fail(`PATCH publish expected 200 and "published", got ${published.status}: ${published.text.slice(0, 400)}`);
  }
  if (!Number.isInteger(done.version)) fail("Publish did not return version");
  return done.version as number;
}

async function createTwoCurrencyInvoice(
  baseUrl: string,
  accessToken: string,
  idempotencyKey: string,
): Promise<{ id: string; version: number }> {
  const created = await requestJson(`${baseUrl}/documents`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${accessToken}`,
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({
      currency: "USD",
      customerId: "cust-acct",
      lines: [
        { currency: "USD", quantity: "2", unitPrice: "19.99" },
        { currency: "IDR", quantity: "1", unitPrice: "15000.50" },
      ],
    }),
  });
  if (created.status !== 200) {
    fail(`POST /documents expected 200, got ${created.status}: ${created.text.slice(0, 400)}`);
  }
  const document = created.json as { id?: string; version?: number };
  if (!document.id || !Number.isInteger(document.version)) {
    fail("Created invoice missing id or version");
  }
  return { id: document.id, version: document.version as number };
}

/**
 * Accounting cell: publish a two-currency invoice, post, snapshots, verify,
 * closed-period reject, and Idempotency-Key replay.
 */
export async function runAccountingHttpFlow(baseUrl: string): Promise<void> {
  const accessToken = await loginSmoke(baseUrl);
  const invoice = await createTwoCurrencyInvoice(baseUrl, accessToken, "smoke-acct-1");
  const publishedVersion = await publishDocument(
    baseUrl,
    accessToken,
    invoice.id,
    invoice.version,
  );

  const postHeaders = {
    "content-type": "application/json",
    authorization: `Bearer ${accessToken}`,
    "Idempotency-Key": "smoke-acct-post-1",
  };
  const postBody = JSON.stringify({
    expectedVersion: publishedVersion,
    postingDate: "2026-12-22",
  });
  const posted = await requestJson(`${baseUrl}/documents/${invoice.id}/post`, {
    method: "POST",
    headers: postHeaders,
    body: postBody,
  });
  if (posted.status !== 200) {
    fail(`POST /documents/:id/post expected 200, got ${posted.status}: ${posted.text.slice(0, 400)}`);
  }

  const usd = await requestJson(
    `${baseUrl}/ledger/accounts/1100/snapshot?currency=USD`,
    { headers: { authorization: `Bearer ${accessToken}` } },
  );
  if (usd.status !== 200) {
    fail(`USD snapshot expected 200, got ${usd.status}: ${usd.text.slice(0, 400)}`);
  }
  const usdBody = usd.json as { balance?: string };
  if (typeof usdBody.balance !== "string") fail("USD snapshot balance must be a string");
  if (usdBody.balance !== "39.98") {
    fail(`USD AR snapshot expected "39.98", got ${String(usdBody.balance)}`);
  }

  const idr = await requestJson(
    `${baseUrl}/ledger/accounts/1100/snapshot?currency=IDR`,
    { headers: { authorization: `Bearer ${accessToken}` } },
  );
  if (idr.status !== 200) {
    fail(`IDR snapshot expected 200, got ${idr.status}: ${idr.text.slice(0, 400)}`);
  }
  const idrBody = idr.json as { balance?: string };
  if (typeof idrBody.balance !== "string") fail("IDR snapshot balance must be a string");
  if (idrBody.balance !== "15000.5" && idrBody.balance !== "15000.50") {
    fail(`IDR AR snapshot expected "15000.50", got ${String(idrBody.balance)}`);
  }

  const verified = await requestJson(`${baseUrl}/ledger/verify`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (verified.status !== 200) {
    fail(`GET /ledger/verify expected 200, got ${verified.status}: ${verified.text.slice(0, 400)}`);
  }
  if ((verified.json as { ok?: boolean }).ok !== true) {
    fail(`GET /ledger/verify expected ok true, got ${verified.text.slice(0, 400)}`);
  }

  const replay = await requestJson(`${baseUrl}/documents/${invoice.id}/post`, {
    method: "POST",
    headers: postHeaders,
    body: postBody,
  });
  if (replay.status !== 200) {
    fail(`Post replay expected 200, got ${replay.status}: ${replay.text.slice(0, 400)}`);
  }
  const usdReplay = await requestJson(
    `${baseUrl}/ledger/accounts/1100/snapshot?currency=USD`,
    { headers: { authorization: `Bearer ${accessToken}` } },
  );
  if ((usdReplay.json as { balance?: string }).balance !== "39.98") {
    fail("Replay of the same post request double-posted the USD ledger");
  }

  const closedInvoice = await createTwoCurrencyInvoice(
    baseUrl,
    accessToken,
    "smoke-acct-closed",
  );
  const closedVersion = await publishDocument(
    baseUrl,
    accessToken,
    closedInvoice.id,
    closedInvoice.version,
  );
  const closed = await requestJson(`${baseUrl}/documents/${closedInvoice.id}/post`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${accessToken}`,
      "Idempotency-Key": "smoke-acct-post-closed",
    },
    body: JSON.stringify({
      expectedVersion: closedVersion,
      postingDate: "2020-06-15",
    }),
  });
  if (closed.status !== 409) {
    fail(`Closed-period post expected 409, got ${closed.status}: ${closed.text.slice(0, 400)}`);
  }
  const closedBody = closed.json as { error?: { code?: string } };
  if (closedBody.error?.code !== "PERIOD_CLOSED") {
    fail(`Closed-period post expected PERIOD_CLOSED, got ${String(closedBody.error?.code)}`);
  }
}

const INVENTORY_ISSUE_COST: Record<string, string> = {
  fifo: "66",
  lifo: "90",
  fefo: "90",
  hifo: "90",
  lofo: "66",
  movingAverage: "78",
  weightedAverage: "78",
  standardCost: "84",
};

/**
 * Inventory cell: two receipts at different costs, one issue, string qty/value,
 * dual hash-chain verify, Idempotency-Key replay, and over-issue 409.
 */
/**
 * Messaging cell: publish a document, outbox row exists, deliver twice,
 * one delivery-log row, template vars escaped.
 */
export async function runMessagingHttpFlow(baseUrl: string): Promise<void> {
  const accessToken = await loginSmoke(baseUrl);
  const auth = { authorization: `Bearer ${accessToken}` };
  const customerId = "Acme <script>alert(1)</script> & Co";
  const created = await requestJson(`${baseUrl}/documents`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...auth,
      "Idempotency-Key": "smoke-msg-1",
    },
    body: JSON.stringify({
      currency: "USD",
      customerId,
      lines: [{ currency: "USD", quantity: "2", unitPrice: "19.99" }],
    }),
  });
  if (created.status !== 200) {
    fail(`POST /documents expected 200, got ${created.status}: ${created.text.slice(0, 400)}`);
  }
  const document = created.json as { id?: string; version?: number };
  if (!document.id || !Number.isInteger(document.version)) {
    fail("Messaging document missing id or version");
  }
  await publishDocument(baseUrl, accessToken, document.id, document.version as number);

  const outbox = await requestJson(`${baseUrl}/outbox`, { headers: auth });
  if (outbox.status !== 200) {
    fail(`GET /outbox expected 200, got ${outbox.status}: ${outbox.text.slice(0, 400)}`);
  }
  const outboxItems = (outbox.json as { items?: Array<{ messageType?: string; aggregateId?: string }> })
    .items;
  if (!Array.isArray(outboxItems)) fail("GET /outbox did not return items");
  const published = outboxItems.find(
    (row) =>
      row.messageType === "email.document.published" && row.aggregateId === document.id,
  );
  if (!published) fail("Publish did not enqueue email.document.published");

  const first = await requestJson(`${baseUrl}/outbox/deliver`, {
    method: "POST",
    headers: auth,
  });
  if (first.status !== 200) {
    fail(`POST /outbox/deliver expected 200, got ${first.status}: ${first.text.slice(0, 400)}`);
  }
  const second = await requestJson(`${baseUrl}/outbox/deliver`, {
    method: "POST",
    headers: auth,
  });
  if (second.status !== 200) {
    fail(`Second POST /outbox/deliver expected 200, got ${second.status}: ${second.text.slice(0, 400)}`);
  }

  const messages = await requestJson(`${baseUrl}/comms/messages`, { headers: auth });
  if (messages.status !== 200) {
    fail(`GET /comms/messages expected 200, got ${messages.status}: ${messages.text.slice(0, 400)}`);
  }
  const items = (messages.json as { items?: Array<Record<string, unknown>> }).items;
  if (!Array.isArray(items)) fail("GET /comms/messages did not return items");
  const publishedTo = `${customerId}@example.com`;
  const publishedRows = items.filter((row) => row.to === publishedTo);
  if (publishedRows.length !== 1) {
    fail(`Deliver twice expected one delivery-log row, got ${publishedRows.length}`);
  }
  const metadata = publishedRows[0]?.metadata as { html?: string } | undefined;
  const html = typeof metadata?.html === "string" ? metadata.html : "";
  if (!html.includes("Acme &lt;script&gt;alert(1)&lt;/script&gt; &amp; Co")) {
    fail(`Template vars were not escaped, html=${html.slice(0, 200)}`);
  }
  if (html.includes("<script>")) {
    fail("Escaped HTML still contains a raw script tag");
  }
}

/**
 * Files cell: presign upload, download bytes, PDF content type, CSV money strings.
 */
export async function runFilesHttpFlow(baseUrl: string): Promise<void> {
  const accessToken = await loginSmoke(baseUrl);
  const auth = { authorization: `Bearer ${accessToken}` };
  const created = await requestJson(`${baseUrl}/documents`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...auth,
      "Idempotency-Key": "smoke-files-1",
    },
    body: JSON.stringify({
      currency: "USD",
      customerId: "cust-files",
      lines: [{ currency: "USD", quantity: "2", unitPrice: "19.99" }],
    }),
  });
  if (created.status !== 200) {
    fail(`POST /documents expected 200, got ${created.status}: ${created.text.slice(0, 400)}`);
  }
  const document = created.json as { id?: string; number?: string };
  if (!document.id || !document.number) fail("Files document missing id or number");

  const payload = Buffer.from("hello-attachment");
  const presign = await requestJson(`${baseUrl}/files/uploads/presign`, {
    method: "POST",
    headers: { "content-type": "application/json", ...auth },
    body: JSON.stringify({
      originalName: "note.txt",
      mimeType: "text/plain",
      sizeBytes: payload.byteLength,
    }),
  });
  if (presign.status !== 201) {
    fail(`POST /files/uploads/presign expected 201, got ${presign.status}: ${presign.text.slice(0, 400)}`);
  }
  const session = presign.json as { fileId?: string; uploadUrl?: string };
  if (!session.fileId || !session.uploadUrl) fail("Presign did not return fileId and uploadUrl");

  const put = await fetch(session.uploadUrl, {
    method: "PUT",
    headers: { "content-type": "text/plain" },
    body: payload,
  });
  if (put.status !== 204 && put.status !== 200) {
    fail(`PUT uploadUrl expected 204, got ${put.status}: ${(await put.text()).slice(0, 200)}`);
  }

  const complete = await requestJson(`${baseUrl}/files/uploads/complete`, {
    method: "POST",
    headers: { "content-type": "application/json", ...auth },
    body: JSON.stringify({ fileId: session.fileId }),
  });
  if (complete.status !== 200) {
    fail(`POST /files/uploads/complete expected 200, got ${complete.status}: ${complete.text.slice(0, 400)}`);
  }

  const attached = await requestJson(`${baseUrl}/documents/${document.id}/attachment`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "Idempotency-Key": "smoke-files-attach-1",
      ...auth,
    },
    body: JSON.stringify({ fileId: session.fileId }),
  });
  if (attached.status !== 200) {
    fail(`POST attachment expected 200, got ${attached.status}: ${attached.text.slice(0, 400)}`);
  }
  const attachedBody = attached.json as { attachment?: { key?: string }; attachmentRef?: string };
  if (!attachedBody.attachment && !attachedBody.attachmentRef) {
    fail("Attachment response missing FileRef JSON");
  }

  const download = await requestJson(`${baseUrl}/files/${session.fileId}/download-url`, {
    headers: auth,
  });
  if (download.status !== 200) {
    fail(`GET download-url expected 200, got ${download.status}: ${download.text.slice(0, 400)}`);
  }
  const downloadUrl = (download.json as { url?: string }).url;
  if (!downloadUrl) fail("download-url did not return url");
  const downloaded = await fetch(downloadUrl);
  if (!downloaded.ok) {
    fail(`Download GET expected 200, got ${downloaded.status}`);
  }
  const bytes = Buffer.from(await downloaded.arrayBuffer());
  if (!bytes.equals(payload)) {
    fail(`Download bytes mismatch: ${bytes.toString("utf8")}`);
  }

  const pdf = await fetch(`${baseUrl}/documents/${document.id}/pdf`, { headers: auth });
  if (pdf.status !== 200) {
    fail(`GET /documents/:id/pdf expected 200, got ${pdf.status}`);
  }
  const pdfType = pdf.headers.get("content-type") ?? "";
  if (!pdfType.startsWith("application/pdf")) {
    fail(`PDF content-type expected application/pdf, got ${pdfType}`);
  }

  const csv = await fetch(`${baseUrl}/documents/export.csv`, { headers: auth });
  if (csv.status !== 200) {
    fail(`GET /documents/export.csv expected 200, got ${csv.status}`);
  }
  const csvType = csv.headers.get("content-type") ?? "";
  if (!csvType.includes("text/csv")) {
    fail(`CSV content-type expected text/csv, got ${csvType}`);
  }
  const csvText = await csv.text();
  const csvLines = csvText.trim().split(/\r?\n/);
  if (csvLines[0] !== "number,status,currency,total") {
    fail(`CSV headers expected number,status,currency,total, got ${csvLines[0]}`);
  }
  const dataRow = csvLines.find((line) => line.startsWith(`${document.number},`));
  if (!dataRow) fail(`CSV missing row for ${document.number}`);
  if (!dataRow.includes("39.98")) {
    fail(`CSV row must keep money as a string, got ${dataRow}`);
  }
  if (/"39\.98"/.test(dataRow) === false && !dataRow.endsWith("39.98") && !dataRow.includes(",39.98")) {
    fail(`CSV money cell missing, got ${dataRow}`);
  }
}

export async function runInventoryHttpFlow(
  baseUrl: string,
  costing = "fifo",
): Promise<void> {
  const expectedCost = INVENTORY_ISSUE_COST[costing];
  if (!expectedCost) fail(`Unknown costing method ${costing}`);
  const accessToken = await loginSmoke(baseUrl);
  const auth = { authorization: `Bearer ${accessToken}` };

  const item = await requestJson(`${baseUrl}/inventory/items`, {
    method: "POST",
    headers: { "content-type": "application/json", ...auth },
    body: JSON.stringify({
      id: "SKU-1",
      name: "Widget",
      uom: "pcs",
      standardUnitCost: "7",
    }),
  });
  if (item.status !== 201) {
    fail(`POST /inventory/items expected 201, got ${item.status}: ${item.text.slice(0, 400)}`);
  }

  const location = await requestJson(`${baseUrl}/inventory/locations`, {
    method: "POST",
    headers: { "content-type": "application/json", ...auth },
    body: JSON.stringify({ id: "WH-A", warehouseId: "WH-A" }),
  });
  if (location.status !== 201) {
    fail(
      `POST /inventory/locations expected 201, got ${location.status}: ${location.text.slice(0, 400)}`,
    );
  }

  async function receive(
    key: string,
    unitCost: string,
    receivedAt: string,
    expiresAt: string,
  ): Promise<void> {
    const created = await requestJson(`${baseUrl}/inventory/receipts`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...auth,
        "Idempotency-Key": key,
      },
      body: JSON.stringify({
        itemId: "SKU-1",
        locationId: "WH-A",
        lotId: "LOT-1",
        qty: "10",
        unit: "pcs",
        unitCost,
        currency: "USD",
        receivedAt,
        expiresAt,
        standardUnitCost: "7",
      }),
    });
    if (created.status !== 200) {
      fail(`POST /inventory/receipts expected 200, got ${created.status}: ${created.text.slice(0, 400)}`);
    }
    const body = created.json as { qtyBase?: string; unitCost?: string };
    if (typeof body.qtyBase !== "string" || typeof body.unitCost !== "string") {
      fail("Receipt qty and unitCost must stay strings");
    }
  }

  await receive("smoke-gr-1", "5", "2026-01-01T00:00:00.000Z", "2026-06-01T00:00:00.000Z");
  await receive("smoke-gr-2", "8", "2026-02-01T00:00:00.000Z", "2026-03-01T00:00:00.000Z");

  const issueHeaders = {
    "content-type": "application/json",
    ...auth,
    "Idempotency-Key": "smoke-gi-1",
  };
  const issueBody = JSON.stringify({
    itemId: "SKU-1",
    locationId: "WH-A",
    lotId: "LOT-1",
    qty: "12",
    unit: "pcs",
    currency: "USD",
  });
  const issued = await requestJson(`${baseUrl}/inventory/issues`, {
    method: "POST",
    headers: issueHeaders,
    body: issueBody,
  });
  if (issued.status !== 200) {
    fail(`POST /inventory/issues expected 200, got ${issued.status}: ${issued.text.slice(0, 400)}`);
  }
  const issue = issued.json as { qtyBase?: string; totalCost?: string };
  if (typeof issue.qtyBase !== "string" || typeof issue.totalCost !== "string") {
    fail("Issue qty and totalCost must stay strings");
  }
  if (issue.qtyBase !== "12") {
    fail(`Issue qtyBase expected "12", got ${String(issue.qtyBase)}`);
  }
  if (issue.totalCost !== expectedCost) {
    fail(`Issue totalCost expected "${expectedCost}" for ${costing}, got ${String(issue.totalCost)}`);
  }

  const onHand = await requestJson(
    `${baseUrl}/inventory/on-hand?itemId=SKU-1&locationId=WH-A&lotId=LOT-1`,
    { headers: auth },
  );
  if (onHand.status !== 200) {
    fail(`GET /inventory/on-hand expected 200, got ${onHand.status}: ${onHand.text.slice(0, 400)}`);
  }
  const onHandBody = onHand.json as { qty?: string };
  if (typeof onHandBody.qty !== "string") fail("On-hand qty must be a string");
  if (onHandBody.qty !== "8") {
    fail(`On-hand qty expected "8", got ${String(onHandBody.qty)}`);
  }

  const valuation = await requestJson(
    `${baseUrl}/inventory/valuation?itemId=SKU-1&lotId=LOT-1&currency=USD`,
    { headers: auth },
  );
  if (valuation.status !== 200) {
    fail(`GET /inventory/valuation expected 200, got ${valuation.status}: ${valuation.text.slice(0, 400)}`);
  }
  const valuationBody = valuation.json as { qty?: string; method?: string };
  if (typeof valuationBody.qty !== "string") fail("Valuation qty must be a string");
  if (valuationBody.qty !== "8") {
    fail(`Valuation qty expected "8", got ${String(valuationBody.qty)}`);
  }

  const verified = await requestJson(
    `${baseUrl}/inventory/verify?itemId=SKU-1&locationId=WH-A&lotId=LOT-1&currency=USD`,
    { headers: auth },
  );
  if (verified.status !== 200) {
    fail(`GET /inventory/verify expected 200, got ${verified.status}: ${verified.text.slice(0, 400)}`);
  }
  const verifyBody = verified.json as { ok?: boolean; qty?: boolean; value?: boolean };
  if (verifyBody.ok !== true || verifyBody.qty !== true || verifyBody.value !== true) {
    fail(`GET /inventory/verify expected dual chains ok, got ${verified.text.slice(0, 400)}`);
  }

  const replay = await requestJson(`${baseUrl}/inventory/issues`, {
    method: "POST",
    headers: issueHeaders,
    body: issueBody,
  });
  if (replay.status !== 200) {
    fail(`Issue replay expected 200, got ${replay.status}: ${replay.text.slice(0, 400)}`);
  }
  const onHandReplay = await requestJson(
    `${baseUrl}/inventory/on-hand?itemId=SKU-1&locationId=WH-A&lotId=LOT-1`,
    { headers: auth },
  );
  if ((onHandReplay.json as { qty?: string }).qty !== "8") {
    fail("Replay of the same issue request issued stock twice");
  }

  const oversell = await requestJson(`${baseUrl}/inventory/issues`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...auth,
      "Idempotency-Key": "smoke-gi-over",
    },
    body: JSON.stringify({
      itemId: "SKU-1",
      locationId: "WH-A",
      lotId: "LOT-1",
      qty: "9",
      unit: "pcs",
      currency: "USD",
    }),
  });
  if (oversell.status !== 409) {
    fail(`Over-issue expected 409, got ${oversell.status}: ${oversell.text.slice(0, 400)}`);
  }
  const oversellBody = oversell.json as { error?: { code?: string } };
  if (!oversellBody.error?.code) {
    fail(`Over-issue expected 409 envelope, got ${oversell.text.slice(0, 400)}`);
  }
}

async function postStubWebhook(
  baseUrl: string,
  secret: string,
  payload: {
    id: string;
    type: string;
    gatewayIntentId: string;
    status: string;
  },
): Promise<JsonResponse> {
  const rawBody = JSON.stringify(payload);
  const { createHmac } = await import("node:crypto");
  const signature = createHmac("sha256", secret).update(rawBody).digest("hex");
  return requestJson(`${baseUrl.replace(/\/$/, "")}/payments/webhooks/stub`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-stub-signature": signature,
    },
    body: rawBody,
  });
}

function outstandingAmount(
  body: { outstanding?: Array<{ currency?: string; amount?: string }> },
  currency: string,
): string {
  const row = body.outstanding?.find((item) => item.currency === currency);
  if (!row || typeof row.amount !== "string") {
    fail(`Outstanding ${currency} missing or not a string`);
  }
  return row.amount;
}

/**
 * Payments cell: two-currency invoice, partial payment, idempotent replay,
 * full payment marks paid, over-settlement 409, webhook replay does not double-apply.
 */
export async function runPaymentsHttpFlow(
  baseUrl: string,
  options: { webhookSecret?: string } = {},
): Promise<void> {
  const secret =
    options.webhookSecret?.trim() ||
    process.env.PAYMENTS_WEBHOOK_SECRET?.trim() ||
    "";
  if (!secret) fail("PAYMENTS_WEBHOOK_SECRET is required for the payments flow");
  const accessToken = await loginSmoke(baseUrl);
  const invoice = await createTwoCurrencyInvoice(baseUrl, accessToken, "smoke-pay-1");
  await publishDocument(baseUrl, accessToken, invoice.id, invoice.version);

  const unpaid = await requestJson(`${baseUrl}/documents/${invoice.id}`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (unpaid.status !== 200) {
    fail(`GET unpaid invoice expected 200, got ${unpaid.status}: ${unpaid.text.slice(0, 400)}`);
  }
  if ((unpaid.json as { paymentStatus?: string }).paymentStatus !== "unpaid") {
    fail(`Expected paymentStatus unpaid, got ${unpaid.text.slice(0, 400)}`);
  }

  const partialHeaders = {
    "content-type": "application/json",
    authorization: `Bearer ${accessToken}`,
    "Idempotency-Key": "smoke-pay-partial-usd",
  };
  const partialBody = JSON.stringify({
    amount: { currency: "USD", amount: "10.00" },
  });
  const partial = await requestJson(`${baseUrl}/documents/${invoice.id}/payments`, {
    method: "POST",
    headers: partialHeaders,
    body: partialBody,
  });
  if (partial.status !== 200) {
    fail(`Partial payment expected 200, got ${partial.status}: ${partial.text.slice(0, 400)}`);
  }
  const partialIntent = (partial.json as { intent?: { id?: string; gatewayIntentId?: string; amount?: { amount?: string } } }).intent;
  if (!partialIntent?.id || !partialIntent.gatewayIntentId) {
    fail("Partial payment did not return intent id and gatewayIntentId");
  }
  if (partialIntent.amount?.amount !== "10.00" && partialIntent.amount?.amount !== "10") {
    fail(`Partial payment amount must stay a string, got ${String(partialIntent.amount?.amount)}`);
  }

  const replay = await requestJson(`${baseUrl}/documents/${invoice.id}/payments`, {
    method: "POST",
    headers: partialHeaders,
    body: partialBody,
  });
  if (replay.status !== 200) {
    fail(`Payment replay expected 200, got ${replay.status}: ${replay.text.slice(0, 400)}`);
  }
  const replayIntent = (replay.json as { intent?: { id?: string } }).intent;
  if (replayIntent?.id !== partialIntent.id) {
    fail(`Payment replay id ${String(replayIntent?.id)} !== ${partialIntent.id}`);
  }

  const webhookPayload = {
    id: "evt-pay-partial-usd",
    type: "payment.succeeded",
    gatewayIntentId: partialIntent.gatewayIntentId,
    status: "succeeded",
  };
  const webhook = await postStubWebhook(baseUrl, secret, webhookPayload);
  if (webhook.status !== 200) {
    fail(`Partial webhook expected 200, got ${webhook.status}: ${webhook.text.slice(0, 400)}`);
  }
  const afterPartial = await requestJson(`${baseUrl}/documents/${invoice.id}`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  const partialDoc = afterPartial.json as {
    paymentStatus?: string;
    outstanding?: Array<{ currency?: string; amount?: string }>;
  };
  if (partialDoc.paymentStatus !== "partial") {
    fail(`Expected paymentStatus partial, got ${String(partialDoc.paymentStatus)}`);
  }
  if (outstandingAmount(partialDoc, "USD") !== "29.98") {
    fail(`USD outstanding expected "29.98", got ${outstandingAmount(partialDoc, "USD")}`);
  }

  const webhookReplay = await postStubWebhook(baseUrl, secret, webhookPayload);
  if (webhookReplay.status !== 200) {
    fail(`Webhook replay expected 200, got ${webhookReplay.status}: ${webhookReplay.text.slice(0, 400)}`);
  }
  const afterReplay = await requestJson(`${baseUrl}/documents/${invoice.id}`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (outstandingAmount(afterReplay.json as { outstanding?: Array<{ currency?: string; amount?: string }> }, "USD") !== "29.98") {
    fail("Webhook replay double-applied the USD settlement");
  }

  const unsigned = await requestJson(`${baseUrl}/payments/webhooks/stub`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      id: "evt-unsigned",
      type: "payment.succeeded",
      gatewayIntentId: partialIntent.gatewayIntentId,
      status: "succeeded",
    }),
  });
  if (unsigned.status !== 401) {
    fail(`Unsigned webhook expected 401, got ${unsigned.status}: ${unsigned.text.slice(0, 200)}`);
  }

  async function payAndSettle(currency: string, amount: string, key: string, eventId: string) {
    const created = await requestJson(`${baseUrl}/documents/${invoice.id}/payments`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${accessToken}`,
        "Idempotency-Key": key,
      },
      body: JSON.stringify({ amount: { currency, amount } }),
    });
    if (created.status !== 200) {
      fail(`Payment ${currency} ${amount} expected 200, got ${created.status}: ${created.text.slice(0, 400)}`);
    }
    const intent = (created.json as { intent?: { gatewayIntentId?: string } }).intent;
    if (!intent?.gatewayIntentId) fail(`Payment ${key} missing gatewayIntentId`);
    const settled = await postStubWebhook(baseUrl, secret, {
      id: eventId,
      type: "payment.succeeded",
      gatewayIntentId: intent.gatewayIntentId,
      status: "succeeded",
    });
    if (settled.status !== 200) {
      fail(`Webhook ${eventId} expected 200, got ${settled.status}: ${settled.text.slice(0, 400)}`);
    }
  }

  await payAndSettle("USD", "29.98", "smoke-pay-usd-rest", "evt-pay-usd-rest");
  await payAndSettle("IDR", "15000.50", "smoke-pay-idr-full", "evt-pay-idr-full");

  const paid = await requestJson(`${baseUrl}/documents/${invoice.id}`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if ((paid.json as { paymentStatus?: string }).paymentStatus !== "paid") {
    fail(`Expected paymentStatus paid, got ${paid.text.slice(0, 400)}`);
  }

  const over = await requestJson(`${baseUrl}/documents/${invoice.id}/payments`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${accessToken}`,
      "Idempotency-Key": "smoke-pay-over",
    },
    body: JSON.stringify({ amount: { currency: "USD", amount: "0.01" } }),
  });
  if (over.status !== 409) {
    fail(`Over-settlement expected 409, got ${over.status}: ${over.text.slice(0, 400)}`);
  }
  const overBody = over.json as { error?: { code?: string } };
  if (overBody.error?.code !== "SETTLEMENT_EXCEEDS_OUTSTANDING") {
    fail(`Over-settlement expected SETTLEMENT_EXCEEDS_OUTSTANDING, got ${String(overBody.error?.code)}`);
  }
}

export async function waitForHealth(baseUrl: string, timeoutMs = 60_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch {
      // still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  fail(`API at ${baseUrl} did not become healthy`);
}

export async function waitForHealthHost(
  baseUrl: string,
  host: string,
  pathPrefix = "",
  timeoutMs = 60_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  const url = joinUrl(baseUrl, pathPrefix, "/health");
  while (Date.now() < deadline) {
    try {
      const response = await requestJson(url, { host });
      if (response.ok) return;
    } catch {
      // still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  fail(`API at ${baseUrl} host ${host} did not become healthy`);
}
