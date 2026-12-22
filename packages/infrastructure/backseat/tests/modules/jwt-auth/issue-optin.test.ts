import { describe, expect, it } from "vitest";
import { createJwtAuth } from "../../../../../groups/access/src/jwt-auth/index.js";
import { createBackseat } from "../../../src/core/create-backseat.js";
import { createMemoryBackseatStore } from "../../../src/testing/index.js";
import {
  createBackseatJwtAuthStores,
  registerJwtAuthBackseat,
} from "../../../src/modules/jwt-auth/index.js";

const ACCESS_SECRET = "test-access-secret-min-32-chars!!";

function createApi() {
  return createBackseat({
    store: createMemoryBackseatStore(),
    baseUrl: "/api",
  });
}

function createAuth() {
  const stores = createBackseatJwtAuthStores();
  const jwtAuth = createJwtAuth({
    accessSecret: ACCESS_SECRET,
    store: stores.refreshTokens,
    credentials: stores.credentials,
  });
  return { jwtAuth, stores };
}

describe("backseat jwt-auth issue opt-in", () => {
  it("default route table has no jwt-auth.issue", async () => {
    const api = createApi();
    const { jwtAuth } = createAuth();
    registerJwtAuthBackseat(api, {
      jwtAuth,
      basePath: "/auth",
      refreshTokenTransport: "body",
    });

    const names = api.listRoutes().map((route) => route.name);
    expect(names).not.toContain("jwt-auth.issue");

    const missing = await api.fetch("/api/auth/issue", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subject: "user-1" }),
    });
    expect(missing.status).toBe(404);
  });

  it("enableIssue without authorizeIssue throws at construction", () => {
    const api = createApi();
    const { jwtAuth } = createAuth();
    expect(() =>
      registerJwtAuthBackseat(api, {
        jwtAuth,
        enableIssue: true,
      }),
    ).toThrow(/JWT_AUTH_ISSUE_UNAUTHORIZED_CONFIG|authorizeIssue/);
  });

  it("enabled issue honors authorizeIssue, claims allow-list, and paths.issue", async () => {
    const api = createApi();
    const { jwtAuth } = createAuth();
    registerJwtAuthBackseat(api, {
      jwtAuth,
      basePath: "/auth",
      refreshTokenTransport: "body",
      enableIssue: true,
      authorizeIssue: (req) => req.headers.get("x-service-key") === "svc-secret",
      allowedIssueClaims: ["plan"],
      paths: { issue: "/mint" },
    });

    const names = api.listRoutes().map((route) => route.name);
    expect(names).toContain("jwt-auth.issue");

    const defaultPath = await api.fetch("/api/auth/issue", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subject: "user-1" }),
    });
    expect(defaultPath.status).toBe(404);

    const forbidden = await api.fetch("/api/auth/mint", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subject: "user-1" }),
    });
    expect(forbidden.status).toBe(403);
    expect(await forbidden.json()).toEqual({
      error: {
        code: "ISSUE_FORBIDDEN",
        message: "Issue is not authorized",
      },
    });

    const issued = await api.fetch("/api/auth/mint", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-service-key": "svc-secret",
      },
      body: JSON.stringify({
        subject: "user-1",
        claims: { role: "admin", plan: "pro" },
      }),
    });
    expect(issued.status).toBe(201);
    const body = (await issued.json()) as { accessToken: string };
    expect(body.accessToken).toBeTruthy();
    const verified = await jwtAuth.verifyAccessToken(body.accessToken);
    expect(verified.subject).toBe("user-1");
    expect(verified.claims.plan).toBe("pro");
    expect(verified.claims.role).toBeUndefined();
  });
});
