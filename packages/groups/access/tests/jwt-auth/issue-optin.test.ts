import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  ConfigurationError,
  createJwtAuth,
} from "../../src/jwt-auth/index.js";
import { createJwtAuthRouter } from "../../src/jwt-auth/express/index.js";
import {
  createRestActions,
  JwtAuthIssueUnauthorizedConfigError,
} from "../../src/jwt-auth/rest/index.js";
import {
  createMemoryCredentialStore,
  createMemoryRefreshTokenStore,
} from "../../src/jwt-auth/testing/index.js";

const ACCESS_SECRET = "test-access-secret-min-32-chars!!";

function createAuth() {
  return createJwtAuth({
    accessSecret: ACCESS_SECRET,
    store: createMemoryRefreshTokenStore(),
    credentials: createMemoryCredentialStore(),
  });
}

function restHeaders(values: Record<string, string> = {}) {
  return {
    get: (name: string) => values[name.toLowerCase()] ?? values[name] ?? null,
  };
}

describe("jwt-auth issue opt-in (rest + express)", () => {
  it("rejects accessSecret shorter than 32 characters", () => {
    expect(() =>
      createJwtAuth({
        accessSecret: "short-secret-under-32-chars!",
        store: createMemoryRefreshTokenStore(),
      }),
    ).toThrow(ConfigurationError);
  });

  it("allowWeakSecret permits a short accessSecret", async () => {
    const auth = createJwtAuth({
      accessSecret: "short-secret-ok",
      allowWeakSecret: true,
      store: createMemoryRefreshTokenStore(),
    });
    const pair = await auth.issueTokens({ subject: "user-1" });
    expect(pair.accessToken).toBeTruthy();
  });

  it("createRestActions omits issue unless enableIssue is true", async () => {
    const jwtAuth = createAuth();
    const actions = createRestActions({ jwtAuth, refreshTokenTransport: "body" });
    expect("issue" in actions).toBe(false);

    expect(() =>
      createRestActions({
        jwtAuth,
        enableIssue: true,
      }),
    ).toThrow(JwtAuthIssueUnauthorizedConfigError);

    try {
      createRestActions({ jwtAuth, enableIssue: true });
    } catch (error) {
      expect(error).toMatchObject({ code: "JWT_AUTH_ISSUE_UNAUTHORIZED_CONFIG" });
    }
  });

  it("enabled issue returns 403 when authorizeIssue is false and 201 when true", async () => {
    const jwtAuth = createAuth();
    const denied = createRestActions({
      jwtAuth,
      refreshTokenTransport: "body",
      enableIssue: true,
      authorizeIssue: () => false,
    });
    const forbidden = await denied.issue!({
      headers: restHeaders(),
      body: { subject: "user-1" },
    });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body).toEqual({
      error: {
        code: "ISSUE_FORBIDDEN",
        message: "Issue is not authorized",
      },
    });

    const allowed = createRestActions({
      jwtAuth,
      refreshTokenTransport: "body",
      enableIssue: true,
      authorizeIssue: () => true,
    });
    const issued = await allowed.issue!({
      headers: restHeaders(),
      body: { subject: "user-1" },
    });
    expect(issued.status).toBe(201);
    expect((issued.body as { accessToken: string }).accessToken).toBeTruthy();
  });

  it("drops caller claims unless listed in allowedIssueClaims", async () => {
    const jwtAuth = createAuth();
    const dropped = createRestActions({
      jwtAuth,
      refreshTokenTransport: "body",
      enableIssue: true,
      authorizeIssue: () => true,
    });
    const issuedDropped = await dropped.issue!({
      headers: restHeaders(),
      body: { subject: "user-1", claims: { role: "admin", plan: "pro" } },
    });
    const droppedToken = (issuedDropped.body as { accessToken: string }).accessToken;
    const droppedClaims = await jwtAuth.verifyAccessToken(droppedToken);
    expect(droppedClaims.claims.role).toBeUndefined();
    expect(droppedClaims.claims.plan).toBeUndefined();

    const allowed = createRestActions({
      jwtAuth,
      refreshTokenTransport: "body",
      enableIssue: true,
      authorizeIssue: () => true,
      allowedIssueClaims: ["plan"],
    });
    const issuedAllowed = await allowed.issue!({
      headers: restHeaders(),
      body: { subject: "user-1", claims: { role: "admin", plan: "pro" } },
    });
    const allowedToken = (issuedAllowed.body as { accessToken: string }).accessToken;
    const allowedClaims = await jwtAuth.verifyAccessToken(allowedToken);
    expect(allowedClaims.claims.plan).toBe("pro");
    expect(allowedClaims.claims.role).toBeUndefined();
  });

  it("express default router has no issue route", async () => {
    const jwtAuth = createAuth();
    const app = express();
    app.use(express.json());
    app.use("/auth", createJwtAuthRouter({ jwtAuth, refreshTokenTransport: "body" }));

    const missing = await request(app)
      .post("/auth/issue")
      .send({ subject: "user-1" });
    expect(missing.status).toBe(404);
  });

  it("express enableIssue without authorizeIssue throws at construction", () => {
    const jwtAuth = createAuth();
    expect(() =>
      createJwtAuthRouter({
        jwtAuth,
        enableIssue: true,
      }),
    ).toThrow(JwtAuthIssueUnauthorizedConfigError);
  });

  it("express enabled issue honors authorizeIssue, claims allow-list, and paths.issue", async () => {
    const jwtAuth = createAuth();
    const app = express();
    app.use(express.json());
    app.use(
      "/auth",
      createJwtAuthRouter({
        jwtAuth,
        refreshTokenTransport: "body",
        enableIssue: true,
        authorizeIssue: (req) =>
          req.headers.get("x-service-key") === "svc-secret",
        allowedIssueClaims: ["plan"],
        paths: { issue: "/mint" },
      }),
    );

    const renamedDefault = await request(app)
      .post("/auth/issue")
      .set("x-service-key", "svc-secret")
      .send({ subject: "user-1" });
    expect(renamedDefault.status).toBe(404);

    const forbidden = await request(app)
      .post("/auth/mint")
      .send({ subject: "user-1" });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body).toEqual({
      error: {
        code: "ISSUE_FORBIDDEN",
        message: "Issue is not authorized",
      },
    });

    const issued = await request(app)
      .post("/auth/mint")
      .set("x-service-key", "svc-secret")
      .send({ subject: "user-1", claims: { role: "admin", plan: "pro" } });
    expect(issued.status).toBe(201);
    const accessToken = (issued.body as { accessToken: string }).accessToken;
    expect(accessToken).toBeTruthy();
    const verified = await jwtAuth.verifyAccessToken(accessToken);
    expect(verified.subject).toBe("user-1");
    expect(verified.claims.plan).toBe("pro");
    expect(verified.claims.role).toBeUndefined();
  });
});
