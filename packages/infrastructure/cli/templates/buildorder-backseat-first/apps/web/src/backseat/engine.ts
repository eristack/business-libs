import { createJwtAuth, UsernameTakenError, type JwtAuth } from "@eristack/access/jwt-auth";
import { createBackseat, type Backseat } from "@eristack/backseat";
import { registerJwtAuthBackseat } from "@eristack/backseat/modules/jwt-auth";
import {
  createBackseatCredentialStore,
  createBackseatRefreshTokenStore,
} from "@eristack/backseat/modules/jwt-auth";
import { registerDocNumberBackseat } from "@eristack/backseat/modules/doc-number";
import { loadHorizonASeedV1 } from "@eristack/backseat/seeds";
import { createIndexedDbBackseatStore } from "@eristack/backseat/store";
import { createMemoryBackseatStore } from "@eristack/backseat/testing";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { jsonError } from "@eristack/runtime/store";
import { calculateDocumentLine } from "@{{project.name}}/domain";
import {
  createBackseatDocNumber,
  DOCUMENTS,
  ensureDocumentFormat,
  insertStoredDocument,
  registerDocumentRoutes,
} from "./documents.js";

/** Mock-only secret. Horizon B uses JWT_ACCESS_SECRET on the API. */
const BACKSEAT_ACCESS_SECRET = "backseat-demo-secret-backseat-demo";
const SMOKE_USER_ID = "user-smoke";
const SMOKE_USERNAME = "smoke";
const SMOKE_PASSWORD = "smoke-password";

export type BackseatRuntime = {
  api: Backseat;
  jwtAuth: JwtAuth;
};

function createStore(kind: "indexeddb" | "memory") {
  if (kind === "memory") return createMemoryBackseatStore();
  return createIndexedDbBackseatStore({ dbName: "{{project.name}}-backseat" });
}

async function seedSmokeUser(api: Backseat, jwtAuth: JwtAuth): Promise<void> {
  const existing = await api.store.get("users", SMOKE_USER_ID);
  if (!existing) {
    await api.store.create("users", {
      id: SMOKE_USER_ID,
      displayName: "Smoke",
      createdAt: new Date().toISOString(),
    });
  }
  try {
    await jwtAuth.registerCredentials({
      subject: SMOKE_USER_ID,
      username: SMOKE_USERNAME,
      password: SMOKE_PASSWORD,
    });
  } catch (error) {
    if (!(error instanceof UsernameTakenError)) throw error;
  }
}

async function seedTwoCurrencyDocument(api: Backseat): Promise<void> {
  const rows = await api.store.list(DOCUMENTS);
  if (rows.length > 0) return;
  const docNumber = createBackseatDocNumber(api);
  await ensureDocumentFormat(docNumber);
  const allocated = await docNumber.next({ entityKey: "document" });
  const lines = [
    calculateDocumentLine({
      currency: "USD",
      quantity: "2",
      unitPrice: "19.99",
    }),
    calculateDocumentLine({
      currency: "IDR",
      quantity: "1",
      unitPrice: "15000.50",
    }),
  ];
  await insertStoredDocument(api, {
    id: generateEntityId(),
    number: allocated.value,
    currency: "USD",
    status: "draft",
    version: 1,
    lines,
    customerId: "cust_acme",
    idempotencyKey: "seed-two-currency",
  });
}

export async function createBackseatRuntime(
  kind: "indexeddb" | "memory" = "indexeddb",
): Promise<BackseatRuntime> {
  const store = createStore(kind);
  const api = createBackseat({
    store,
    baseUrl: "",
  });
  const jwtAuth = createJwtAuth({
    accessSecret: BACKSEAT_ACCESS_SECRET,
    store: createBackseatRefreshTokenStore(api.store),
    credentials: createBackseatCredentialStore(api.store),
    accessTokenTtl: "15m",
    refreshTokenTtl: "30d",
  });
  const docNumber = createBackseatDocNumber(api);

  registerJwtAuthBackseat(api, {
    jwtAuth,
    basePath: "/auth",
    refreshTokenTransport: "body",
  });
  registerDocNumberBackseat(api, { docNumber, basePath: "/doc-number" });
  registerDocumentRoutes(api, jwtAuth, docNumber);

  api.registerRoute({
    method: "GET",
    path: "/health",
    name: "health",
    handler: async () => ({ status: 200, body: { status: "ok" } }),
  });

  api.registerRoute({
    method: "POST",
    path: "/auth/register",
    name: "auth.register",
    handler: async (ctx) => {
      const body = ctx.json<{
        username?: string;
        password?: string;
        displayName?: string;
      }>();
      const username = typeof body.username === "string" ? body.username : "";
      const password = typeof body.password === "string" ? body.password : "";
      const displayName =
        typeof body.displayName === "string" ? body.displayName : username;
      if (!username || !password) {
        return jsonError({
          status: 400,
          code: "VALIDATION_ERROR",
          message: "username and password are required",
        });
      }
      const userId = generateEntityId();
      try {
        await ctx.store.create("users", {
          id: userId,
          displayName,
          createdAt: new Date().toISOString(),
        });
        await jwtAuth.registerCredentials({ subject: userId, username, password });
        return { status: 201, body: { id: userId, username } };
      } catch (error) {
        if (error instanceof UsernameTakenError) {
          return jsonError({
            status: 409,
            code: "CONFLICT_UNIQUE",
            message: "Username is already registered",
          });
        }
        throw error;
      }
    },
  });

  const collections = await api.store.listCollections();
  if (collections.length === 0) {
    await api.store.importSnapshot(loadHorizonASeedV1());
  }
  await ensureDocumentFormat(docNumber);
  await seedSmokeUser(api, jwtAuth);
  await seedTwoCurrencyDocument(api);

  return { api, jwtAuth };
}
