import "reflect-metadata";
import { PATH_METADATA } from "@nestjs/common/constants";
import { Test, type TestingModule } from "@nestjs/testing";
import { afterEach, describe, expect, it } from "vitest";
import { createJwtAuth } from "../../src/jwt-auth/index.js";
import {
  JwtAuthController,
  JwtAuthIssueController,
  JwtAuthModule,
} from "../../src/jwt-auth/nest/index.js";
import { JwtAuthIssueUnauthorizedConfigError } from "../../src/jwt-auth/rest/index.js";
import { createMemoryRefreshTokenStore } from "../../src/jwt-auth/testing/index.js";

const ACCESS_SECRET = "test-access-secret-min-32-chars!!";

function createJwtAuthCore() {
  return createJwtAuth({
    accessSecret: ACCESS_SECRET,
    store: createMemoryRefreshTokenStore(),
  });
}

function controllerPostPaths(controller: new (...args: never[]) => unknown): string[] {
  const proto = controller.prototype as Record<string, unknown>;
  return Object.getOwnPropertyNames(proto)
    .filter((name) => name !== "constructor")
    .map((name) => Reflect.getMetadata(PATH_METADATA, proto[name] as object))
    .filter((path): path is string => typeof path === "string");
}

function mockResponse() {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
    append() {},
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  };
  return res;
}

function mockRequest(headers: Record<string, string> = {}, body: unknown = {}) {
  return {
    method: "POST",
    headers,
    body,
    query: {},
  };
}

describe("jwt-auth nest issue opt-in", () => {
  let module: TestingModule;

  afterEach(async () => {
    if (module) await module.close();
  });

  it("default controller has no issue route", async () => {
    const jwtAuth = createJwtAuthCore();
    module = await Test.createTestingModule({
      imports: [JwtAuthModule.register({ jwtAuth, refreshTokenTransport: "body" })],
    }).compile();

    expect(controllerPostPaths(JwtAuthController)).not.toContain("issue");
    expect(() => module.get(JwtAuthIssueController, { strict: true })).toThrow();
  });

  it("enableIssue without authorizeIssue throws at module construction", () => {
    const jwtAuth = createJwtAuthCore();
    expect(() =>
      JwtAuthModule.register({
        jwtAuth,
        enableIssue: true,
      }),
    ).toThrow(JwtAuthIssueUnauthorizedConfigError);
  });

  it("enabled issue returns 403 when authorizeIssue is false and 201 when true", async () => {
    const jwtAuth = createJwtAuthCore();
    module = await Test.createTestingModule({
      imports: [
        JwtAuthModule.register({
          jwtAuth,
          refreshTokenTransport: "body",
          enableIssue: true,
          authorizeIssue: (req) => req.headers.get("x-service-key") === "svc-secret",
          allowedIssueClaims: ["plan"],
        }),
      ],
    }).compile();

    expect(controllerPostPaths(JwtAuthIssueController)).toContain("issue");
    const controller = module.get(JwtAuthIssueController);

    const deniedRes = mockResponse();
    await controller.issue(
      mockRequest({}, { subject: "user-1" }) as never,
      deniedRes as never,
      { subject: "user-1" },
    );
    expect(deniedRes.statusCode).toBe(403);
    expect(deniedRes.body).toEqual({
      error: {
        code: "ISSUE_FORBIDDEN",
        message: "Issue is not authorized",
      },
    });

    const allowedRes = mockResponse();
    await controller.issue(
      mockRequest(
        { "x-service-key": "svc-secret" },
        { subject: "user-1", claims: { role: "admin", plan: "pro" } },
      ) as never,
      allowedRes as never,
      { subject: "user-1", claims: { role: "admin", plan: "pro" } },
    );
    expect(allowedRes.statusCode).toBe(201);
    const accessToken = (allowedRes.body as { accessToken: string }).accessToken;
    expect(accessToken).toBeTruthy();
    const verified = await jwtAuth.verifyAccessToken(accessToken);
    expect(verified.claims.plan).toBe("pro");
    expect(verified.claims.role).toBeUndefined();
  });
});
