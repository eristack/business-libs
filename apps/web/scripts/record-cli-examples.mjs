/**
 * Records one real request and response for every route the /cli API tab lists
 * for a full Express + Drizzle app. Writes src/generated/cli-examples.json.
 *
 *   node --experimental-strip-types --no-warnings scripts/record-cli-examples.mjs
 */
import { spawn, spawnSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import http from "node:http";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { LAYER_ORDER } from "@eristack/cli";
import {
  loadCatalog,
  loadStandards,
  readLayerSource,
  templateLayerExists,
} from "@eristack/cli/node";

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, "..");
const repo = path.resolve(web, "../..");
const cliRoot = path.join(repo, "packages/infrastructure/cli");
const outFile = path.join(web, "src/generated/cli-examples.json");

const ANSWERS = {
  archetype: "custom",
  authorization: "rbac-abac",
  buildOrder: "backend-first",
  costing: "fifo",
  deploy: "node",
  frontend: "react",
  gateway: "none",
  http: "express",
  modules: ["documents", "accounting", "inventory", "payments", "messaging", "files"],
  orm: "drizzle",
  project: { extraLocales: [], name: "acme-erp", scope: null },
  sibling: "none",
  signIn: ["oauth-client", "magic-link", "api-keys"],
  tenancy: "single",
};

const SECRETS = {
  access: "record-access-secret-record-access-secret",
  apiPepper: "record-api-key-pepper-record-api-key",
  payments: "record-payments-webhook-secret-record",
};

function log(text) {
  process.stderr.write(text.endsWith("\n") ? text : `${text}\n`);
}

function run(cwd, command, args, env = {}) {
  log(`$ ${command} ${args.join(" ")}  (cwd=${cwd})`);
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed (${result.status})\n${result.stdout}\n${result.stderr}`);
  }
  return result;
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("no port"));
        return;
      }
      const port = address.port;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

function request(urlString, init = {}) {
  const url = new URL(urlString);
  const headers = { ...(init.headers ?? {}) };
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        headers,
        hostname: url.hostname,
        method: init.method ?? "GET",
        path: `${url.pathname}${url.search}`,
        port: url.port,
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          const headerOut = {};
          for (const [key, value] of Object.entries(res.headers)) {
            if (typeof value === "string") headerOut[key] = value;
          }
          resolve({
            body: buf,
            headers: headerOut,
            status: res.statusCode ?? 0,
            text: buf.toString("utf8"),
          });
        });
      },
    );
    req.on("error", reject);
    if (init.body) req.write(init.body);
    req.end();
  });
}

function parseBody(text, contentType) {
  if (!text) return undefined;
  if (contentType?.includes("application/json") || text.startsWith("{") || text.startsWith("[")) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
}

const SECRET_FIELDS = {
  accessToken: "<access token>",
  refreshToken: "<refresh token>",
  token: "<magic link token>",
  password: "<password>",
  currentPassword: "<password>",
  newPassword: "<password>",
  clientSecret: "<client secret>",
  client_secret: "<client secret>",
};

function redact(value, secrets) {
  if (typeof value === "string") {
    let next = value;
    for (const [secret, label] of secrets) {
      if (secret && next.includes(secret)) next = next.split(secret).join(label);
    }
    return next;
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, secrets));
  if (value && typeof value === "object") {
    const out = {};
    const apiKey = "keyId" in value && typeof value.key === "string";
    for (const [key, child] of Object.entries(value)) {
      if (apiKey && key === "key") out[key] = "<api key>";
      else if (SECRET_FIELDS[key] && typeof child === "string") out[key] = SECRET_FIELDS[key];
      else out[key] = redact(child, secrets);
    }
    return out;
  }
  return value;
}

function shorten(status, headers, text, buf) {
  const type = headers["content-type"] ?? "";
  if (type.includes("application/pdf") || type.includes("text/csv") || type.includes("octet-stream")) {
    if (type.includes("pdf")) return "<pdf>";
    if (type.includes("csv")) return text.split(/\r?\n/).slice(0, 2).join("\n") || "<csv>";
    return `<${buf.length} bytes>`;
  }
  if (buf.length > 8_000) return `<${buf.length} bytes>`;
  return parseBody(text, type);
}

async function loadPageApp() {
  const { buildApp } = await import(pathToFileURL(path.join(web, "src/lib/cli/app.ts")).href);
  const { DEFAULT_PICKS } = await import(pathToFileURL(path.join(web, "src/lib/cli/picks.ts")).href);
  const { decisions, standards } = loadStandards();
  const ids = LAYER_ORDER.filter((id) => templateLayerExists(id));
  const source = {
    catalog: loadCatalog(),
    layers: Object.fromEntries(ids.map((id) => [id, readLayerSource(id)])),
  };
  const picks = {
    ...DEFAULT_PICKS,
    authorization: "rbac-abac",
    deploy: "node",
    modules: ["accounting", "inventory", "payments", "messaging", "files"],
    signIn: ["oauth-client", "magic-link", "api-keys"],
  };
  return buildApp({ decisions: { ...decisions, examples: [] }, standards }, source, picks);
}

function fillPath(routePath, state) {
  return routePath
    .replace(":sessionId", state.sessionId ?? "missing")
    .replace(":provider", "memory")
    .replace(":gateway", "stub")
    .replace(":id", state.pathId ?? "missing");
}

function pathIdFor(route, state) {
  if (route.path.startsWith("/documents")) return state.documentId;
  if (route.path.startsWith("/files")) return state.fileId;
  if (route.path.startsWith("/payments/intents")) return state.intentId;
  if (route.path.startsWith("/ledger/accounts")) return "1100";
  return state.documentId;
}

const CALL_ORDER = [
  "GET /health",
  "GET /health/live",
  "GET /health/ready",
  "POST /auth/register",
  "POST /auth/login",
  "GET /auth/sessions",
  "POST /documents",
  "GET /documents",
  "GET /documents/:id",
  "GET /document-lines",
  "PATCH /documents/:id",
  "POST /inventory/items",
  "POST /inventory/locations",
  "POST /inventory/receipts",
  "POST /inventory/issues",
  "GET /inventory/on-hand",
  "GET /inventory/valuation",
  "GET /inventory/verify",
  "POST /files/uploads/presign",
  "PUT /files/blob",
  "POST /files/uploads/complete",
  "GET /files",
  "GET /files/:id",
  "GET /files/:id/download-url",
  "GET /files/blob",
  "POST /documents/:id/attachment",
  "GET /documents/:id/pdf",
  "GET /documents/export.csv",
  "POST /documents/:id/post",
  "GET /ledger/accounts/:id/snapshot",
  "GET /ledger/verify",
  "POST /documents/:id/payments",
  "GET /payments/intents/:id",
  "POST /payments/webhooks/:gateway",
  "GET /outbox",
  "POST /outbox/deliver",
  "GET /comms/messages",
  "POST /auth/magic-link",
  "GET /auth/magic-link/capture",
  "POST /auth/magic-link/redeem",
  "GET /oauth/:provider/login",
  "GET /oauth/:provider/callback",
  "POST /oauth/:provider/callback",
  "POST /partner/keys",
  "GET /partner/ping",
  "POST /auth/change-password",
  "POST /auth/refresh",
  "DELETE /auth/sessions/:sessionId",
  "POST /auth/logout",
  "POST /auth/logout-all",
  "DELETE /files/:id",
];

async function waitForHealth(baseUrl, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await request(`${baseUrl}/health`);
      if (response.status === 200) return;
    } catch {
      // still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`API at ${baseUrl} did not become healthy`);
}

async function main() {
  const tempRoot = path.join(repo, ".tmp-smoke", `cli-examples-${randomBytes(4).toString("hex")}`);
  mkdirSync(tempRoot, { recursive: true });
  let child;
  const skipped = [];
  try {
    const answersFile = path.join(tempRoot, "answers.json");
    writeFileSync(answersFile, `${JSON.stringify(ANSWERS, null, 2)}\n`);
    const appDir = path.join(tempRoot, "app");
    const cliJs = path.join(cliRoot, "dist/cli.js");
    if (!existsSync(cliJs)) throw new Error("CLI dist/cli.js is missing");
    run(tempRoot, process.execPath, [
      cliJs,
      "init",
      appDir,
      "--answers",
      answersFile,
      "--yes",
      "--json",
      "--no-install",
      "--no-git",
      "--link-workspace",
      repo,
    ]);
    run(appDir, "pnpm", ["install", "--no-frozen-lockfile"]);

    const port = await freePort();
    const env = {
      APP_DB_DIALECT: "sqlite",
      APP_PUBLIC_URL: `http://127.0.0.1:${port}`,
      API_KEY_PEPPER: SECRETS.apiPepper,
      COMMS_USE_MEMORY: "1",
      DATABASE_URL: "",
      JWT_ACCESS_SECRET: SECRETS.access,
      MAGIC_LINK_CAPTURE: "1",
      OAUTH_USE_MEMORY_IDP: "1",
      PAYMENTS_WEBHOOK_SECRET: SECRETS.payments,
      PORT: String(port),
      SQLITE_PATH: path.join(tempRoot, "app.sqlite"),
    };
    child = spawn("pnpm", ["--filter", "@acme-erp/api", "start"], {
      cwd: appDir,
      env: { ...process.env, ...env },
      stdio: "pipe",
    });
    let bootLog = "";
    child.stderr?.on("data", (chunk) => {
      bootLog += String(chunk);
    });
    child.stdout?.on("data", (chunk) => {
      bootLog += String(chunk);
    });
    const baseUrl = `http://127.0.0.1:${port}`;
    try {
      await waitForHealth(baseUrl);
    } catch (error) {
      throw new Error(`${error instanceof Error ? error.message : String(error)}\n${bootLog}`);
    }

    const pageApp = await loadPageApp();
    const routes = pageApp.routes;
    const byId = new Map(routes.map((route) => [route.id, route]));
    const ordered = [
      ...CALL_ORDER.map((id) => byId.get(id)).filter(Boolean),
      ...routes.filter((route) => !CALL_ORDER.includes(route.id)),
    ];

    const recorded = {};
    const secrets = [];
    const state = {
      accessToken: "",
      apiKey: "",
      blobKey: "",
      documentId: "",
      documentVersion: 1,
      fileId: "",
      intentId: "",
      oauthCode: "",
      oauthState: "",
      password: "toko-maju-password",
      refreshToken: "",
      sessionId: "",
      uploadUrl: "",
      username: "sari.maju",
    };

    const rememberSecrets = (body) => {
      if (!body || typeof body !== "object") return;
      if (typeof body.accessToken === "string") {
        state.accessToken = body.accessToken;
        secrets.push([body.accessToken, "<access token>"]);
      }
      if (typeof body.refreshToken === "string") {
        state.refreshToken = body.refreshToken;
        secrets.push([body.refreshToken, "<refresh token>"]);
      }
      if (typeof body.key === "string" && body.keyId) {
        state.apiKey = body.key;
        secrets.push([body.key, "<api key>"]);
      }
    };

    async function call(route, spec) {
      const pathName = spec.path;
      const headers = { ...(spec.headers ?? {}) };
      const raw = spec.rawBody;
      const body = spec.body;
      if (body !== undefined && !headers["content-type"] && !headers["Content-Type"]) {
        headers["content-type"] = "application/json";
      }
      const response = await request(`${baseUrl}${pathName}`, {
        body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
        headers,
        method: route.method,
      });
      const parsed = shorten(response.status, response.headers, response.text, response.body);
      rememberSecrets(typeof parsed === "object" ? parsed : null);
      const storedHeaders = {};
      for (const [name, value] of Object.entries(headers)) {
        const lower = name.toLowerCase();
        if (lower === "authorization") {
          storedHeaders[name] = value.includes("operator") ? "Bearer <operator token>" : "Bearer <access token>";
        } else if (lower === "x-api-key") storedHeaders[name] = "<api key>";
        else if (lower === "x-stub-signature") storedHeaders[name] = "<webhook signature>";
        else storedHeaders[name] = value;
      }
      const storedBody =
        body === undefined
          ? undefined
          : redact(
              typeof body === "object" ? { ...body, ...(body.password ? { password: "<password>" } : {}) } : body,
              secrets,
            );
      recorded[route.id] = {
        request: {
          path: pathName,
          ...(Object.keys(storedHeaders).length > 0 ? { headers: storedHeaders } : {}),
          ...(storedBody !== undefined ? { body: storedBody } : raw !== undefined ? { body: "<bytes>" } : {}),
        },
        response: {
          status: response.status,
          ...(parsed !== undefined ? { body: redact(parsed, secrets) } : {}),
        },
      };
      return { parsed, response };
    }

    const auth = () => ({ authorization: `Bearer ${state.accessToken}` });

    for (const route of ordered) {
      try {
        state.pathId = pathIdFor(route, state);
        if (route.id === "POST /auth/register") {
          await call(route, {
            body: {
              displayName: "Sari Maju",
              email: "sari@toko-maju.example",
              password: state.password,
              username: state.username,
            },
            path: route.path,
          });
          continue;
        }
        if (route.id === "POST /auth/login") {
          const result = await call(route, {
            body: { password: state.password, username: state.username },
            path: route.path,
          });
          rememberSecrets(result.parsed);
          continue;
        }
        if (route.id === "GET /auth/sessions") {
          const result = await call(route, { headers: auth(), path: route.path });
          const sessions = result.parsed?.sessions ?? result.parsed?.items ?? result.parsed;
          const first = Array.isArray(sessions) ? sessions[0] : null;
          if (first?.id) state.sessionId = first.id;
          else if (first?.sessionId) state.sessionId = first.sessionId;
          continue;
        }
        if (route.id === "POST /documents") {
          const result = await call(route, {
            body: {
              currency: "USD",
              customerId: "cust-toko-maju",
              lines: [
                { currency: "USD", quantity: "2", unitPrice: "19.99" },
                { currency: "IDR", quantity: "1", unitPrice: "15000.50" },
              ],
            },
            headers: { ...auth(), "Idempotency-Key": "toko-maju-doc-1" },
            path: route.path,
          });
          if (result.parsed?.id) state.documentId = result.parsed.id;
          if (result.parsed?.version) state.documentVersion = result.parsed.version;
          continue;
        }
        if (route.id === "PATCH /documents/:id") {
          const submit = await call(route, {
            body: { action: "submit", expectedVersion: state.documentVersion },
            headers: auth(),
            path: `/documents/${state.documentId}`,
          });
          if (submit.parsed?.version) state.documentVersion = submit.parsed.version;
          const publish = await request(`${baseUrl}/documents/${state.documentId}`, {
            body: JSON.stringify({ action: "publish", expectedVersion: state.documentVersion }),
            headers: { ...auth(), "content-type": "application/json" },
            method: "PATCH",
          });
          const published = parseBody(publish.text, publish.headers["content-type"]);
          if (published?.version) state.documentVersion = published.version;
          continue;
        }
        if (route.id === "POST /inventory/items") {
          await call(route, {
            body: { id: "SKU-KAIN", name: "Kain katun", standardUnitCost: "7", uom: "pcs" },
            headers: auth(),
            path: route.path,
          });
          continue;
        }
        if (route.id === "POST /inventory/locations") {
          await call(route, {
            body: { id: "WH-TOKO", warehouseId: "WH-TOKO" },
            headers: auth(),
            path: route.path,
          });
          continue;
        }
        if (route.id === "POST /inventory/receipts") {
          await call(route, {
            body: {
              currency: "USD",
              expiresAt: "2026-12-01T00:00:00.000Z",
              itemId: "SKU-KAIN",
              locationId: "WH-TOKO",
              lotId: "LOT-MAJU",
              qty: "10",
              receivedAt: "2026-01-15T00:00:00.000Z",
              unit: "pcs",
              unitCost: "5.00",
            },
            headers: { ...auth(), "Idempotency-Key": "toko-maju-gr-1" },
            path: route.path,
          });
          continue;
        }
        if (route.id === "POST /inventory/issues") {
          await call(route, {
            body: {
              currency: "USD",
              itemId: "SKU-KAIN",
              locationId: "WH-TOKO",
              lotId: "LOT-MAJU",
              qty: "2",
              unit: "pcs",
            },
            headers: { ...auth(), "Idempotency-Key": "toko-maju-gi-1" },
            path: route.path,
          });
          continue;
        }
        if (route.id === "GET /inventory/on-hand") {
          await call(route, {
            headers: auth(),
            path: "/inventory/on-hand?itemId=SKU-KAIN&locationId=WH-TOKO&lotId=LOT-MAJU",
          });
          continue;
        }
        if (route.id === "GET /inventory/valuation") {
          await call(route, {
            headers: auth(),
            path: "/inventory/valuation?itemId=SKU-KAIN&lotId=LOT-MAJU&currency=USD",
          });
          continue;
        }
        if (route.id === "GET /inventory/verify") {
          await call(route, {
            headers: auth(),
            path: "/inventory/verify?itemId=SKU-KAIN&locationId=WH-TOKO&lotId=LOT-MAJU&currency=USD",
          });
          continue;
        }
        if (route.id === "POST /files/uploads/presign") {
          const payload = Buffer.from("nota-toko-maju");
          const result = await call(route, {
            body: { mimeType: "text/plain", originalName: "nota.txt", sizeBytes: payload.byteLength },
            headers: auth(),
            path: route.path,
          });
          state.fileId = result.parsed?.fileId ?? "";
          state.uploadUrl = result.parsed?.uploadUrl ?? "";
          try {
            state.blobKey = new URL(state.uploadUrl).searchParams.get("key") ?? "";
          } catch {
            state.blobKey = "";
          }
          continue;
        }
        if (route.id === "PUT /files/blob") {
          await call(route, {
            headers: { "content-type": "text/plain" },
            path: `/files/blob?key=${encodeURIComponent(state.blobKey)}`,
            rawBody: "nota-toko-maju",
          });
          continue;
        }
        if (route.id === "POST /files/uploads/complete") {
          await call(route, {
            body: { fileId: state.fileId },
            headers: auth(),
            path: route.path,
          });
          continue;
        }
        if (route.id === "GET /files/blob") {
          await call(route, { path: `/files/blob?key=${encodeURIComponent(state.blobKey)}` });
          continue;
        }
        if (route.id === "POST /documents/:id/attachment") {
          await call(route, {
            body: { fileId: state.fileId },
            headers: { ...auth(), "Idempotency-Key": "toko-maju-attach-1" },
            path: `/documents/${state.documentId}/attachment`,
          });
          continue;
        }
        if (route.id === "POST /documents/:id/post") {
          await call(route, {
            body: { expectedVersion: state.documentVersion, postingDate: "2026-12-22" },
            headers: { ...auth(), "Idempotency-Key": "toko-maju-post-1" },
            path: `/documents/${state.documentId}/post`,
          });
          continue;
        }
        if (route.id === "GET /ledger/accounts/:id/snapshot") {
          await call(route, {
            headers: auth(),
            path: "/ledger/accounts/1100/snapshot?currency=USD",
          });
          continue;
        }
        if (route.id === "POST /documents/:id/payments") {
          const result = await call(route, {
            body: { amount: { amount: "10.00", currency: "USD" } },
            headers: { ...auth(), "Idempotency-Key": "toko-maju-pay-1" },
            path: `/documents/${state.documentId}/payments`,
          });
          state.intentId = result.parsed?.intent?.id ?? "";
          state.gatewayIntentId = result.parsed?.intent?.gatewayIntentId ?? "";
          continue;
        }
        if (route.id === "POST /payments/webhooks/:gateway") {
          const payload = {
            gatewayIntentId: state.gatewayIntentId,
            id: "evt-toko-maju-1",
            status: "succeeded",
            type: "payment.succeeded",
          };
          const rawBody = JSON.stringify(payload);
          const signature = createHmac("sha256", SECRETS.payments).update(rawBody).digest("hex");
          await call(route, {
            body: payload,
            headers: { "content-type": "application/json", "x-stub-signature": signature },
            path: "/payments/webhooks/stub",
          });
          continue;
        }
        if (route.id === "POST /auth/magic-link") {
          await call(route, {
            body: { email: "sari@toko-maju.example" },
            path: route.path,
          });
          continue;
        }
        if (route.id === "GET /auth/magic-link/capture") {
          const result = await call(route, { path: route.path });
          const last = result.parsed?.messages?.at(-1) ?? "";
          state.magicToken = /token=([A-Za-z0-9_-]+)/.exec(last)?.[1] ?? "";
          if (state.magicToken) secrets.push([state.magicToken, "<magic link token>"]);
          recorded[route.id].response.body = redact(result.parsed, secrets);
          continue;
        }
        if (route.id === "POST /auth/magic-link/redeem") {
          await call(route, {
            body: { token: state.magicToken },
            path: route.path,
          });
          continue;
        }
        if (route.id === "GET /oauth/:provider/login") {
          const redirect = `${baseUrl}/oauth/memory/callback`;
          const result = await call(route, {
            path: `/oauth/memory/login?redirect_uri=${encodeURIComponent(redirect)}`,
          });
          const location = result.response.headers.location;
          if (location) {
            recorded[route.id].response.headers = { location: redact(location, secrets) };
            const authorize = new URL(location, baseUrl);
            state.oauthCode = authorize.searchParams.get("code") ?? "";
            state.oauthState = authorize.searchParams.get("state") ?? "";
            if (state.oauthCode) secrets.push([state.oauthCode, "<oauth code>"]);
            if (state.oauthState) secrets.push([state.oauthState, "<oauth state>"]);
            recorded[route.id].response.body = redact(result.response.text, secrets);
            recorded[route.id].response.headers = {
              location: redact(location, secrets),
            };
          }
          continue;
        }
        if (route.id === "GET /oauth/:provider/callback") {
          await call(route, {
            path: `/oauth/memory/callback?code=${encodeURIComponent(state.oauthCode)}&state=${encodeURIComponent(state.oauthState)}`,
          });
          recorded[route.id].request.path = redact(
            `/oauth/memory/callback?code=${encodeURIComponent(state.oauthCode)}&state=${encodeURIComponent(state.oauthState)}`,
            secrets,
          );
          continue;
        }
        if (route.id === "POST /oauth/:provider/callback") {
          const redirect = `${baseUrl}/oauth/memory/callback`;
          const login = await request(
            `${baseUrl}/oauth/memory/login?redirect_uri=${encodeURIComponent(redirect)}`,
          );
          const location = login.headers.location;
          if (!location) throw new Error("OAuth login did not return Location");
          const authorize = new URL(location, baseUrl);
          const code = authorize.searchParams.get("code") ?? "";
          const oauthState = authorize.searchParams.get("state") ?? "";
          if (code) secrets.push([code, "<oauth code>"]);
          if (oauthState) secrets.push([oauthState, "<oauth state>"]);
          await call(route, {
            body: { code, state: oauthState },
            path: "/oauth/memory/callback",
          });
          continue;
        }
        if (route.id === "POST /partner/keys") {
          const login = await request(`${baseUrl}/auth/login`, {
            body: JSON.stringify({ password: state.password, username: state.username }),
            headers: { "content-type": "application/json" },
            method: "POST",
          });
          rememberSecrets(parseBody(login.text, login.headers["content-type"]));
          const result = await call(route, {
            body: { label: "toko-maju", partnerId: "partner-toko-maju" },
            headers: auth(),
            path: route.path,
          });
          rememberSecrets(result.parsed);
          continue;
        }
        if (route.id === "GET /partner/ping") {
          await call(route, { headers: { "x-api-key": state.apiKey }, path: route.path });
          continue;
        }
        if (route.id === "POST /auth/change-password") {
          await call(route, {
            body: { currentPassword: state.password, newPassword: "toko-maju-password-2" },
            headers: auth(),
            path: route.path,
          });
          state.password = "toko-maju-password-2";
          continue;
        }
        if (route.id === "POST /auth/refresh") {
          await call(route, {
            body: { refreshToken: state.refreshToken },
            path: route.path,
          });
          continue;
        }
        if (route.id === "DELETE /auth/sessions/:sessionId") {
          await call(route, {
            headers: auth(),
            path: `/auth/sessions/${state.sessionId || "missing"}`,
          });
          continue;
        }
        if (route.id === "POST /auth/logout") {
          await call(route, {
            body: { refreshToken: state.refreshToken },
            path: route.path,
          });
          continue;
        }
        if (route.id === "POST /auth/logout-all") {
          const login = await request(`${baseUrl}/auth/login`, {
            body: JSON.stringify({ password: state.password, username: state.username }),
            headers: { "content-type": "application/json" },
            method: "POST",
          });
          rememberSecrets(parseBody(login.text, login.headers["content-type"]));
          await call(route, { headers: auth(), path: route.path });
          continue;
        }

        const headers = {};
        if (route.guards.some((guard) => guard.kind === "sign-in")) Object.assign(headers, auth());
        if (route.guards.some((guard) => guard.kind === "idempotency")) {
          headers["Idempotency-Key"] = `toko-maju-${route.id}`;
        }
        await call(route, {
          headers,
          path: fillPath(route.path, state),
        });
      } catch (error) {
        skipped.push(`${route.id}: ${error instanceof Error ? error.message : String(error)}`);
        log(`skip ${route.id}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    for (const route of routes) {
      if (!recorded[route.id] && !skipped.some((line) => line.startsWith(route.id))) {
        skipped.push(route.id);
      }
    }

    writeFileSync(outFile, `${JSON.stringify(recorded, null, 2)}\n`);
    log(`wrote ${Object.keys(recorded).length} routes to ${outFile}`);
    if (skipped.length > 0) log(`left out:\n${skipped.join("\n")}`);
  } finally {
    if (child && !child.killed) {
      child.kill("SIGTERM");
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (!child.killed) child.kill("SIGKILL");
    }
    rmSync(tempRoot, { force: true, recursive: true });
  }
}

await main();
