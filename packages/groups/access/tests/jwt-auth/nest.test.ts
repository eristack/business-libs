import "reflect-metadata";
import {
  ExecutionContext,
  type DynamicModule,
  UnauthorizedException,
} from "@nestjs/common";
import { Test, type TestingModule } from "@nestjs/testing";
import { afterEach, describe, expect, it } from "vitest";
import { createJwtAuth } from "../../src/jwt-auth/index.js";
import {
  JwtAuthController,
  JwtAuthGuard,
  JwtAuthModule,
  JWT_AUTH,
} from "../../src/jwt-auth/nest/index.js";
import { createMemoryRefreshTokenStore } from "../../src/jwt-auth/testing/index.js";

const APP_DB = Symbol("APP_DB");

const appDatabaseModule: DynamicModule = {
  module: class AppDatabaseModule {},
  global: true,
  providers: [{ provide: APP_DB, useValue: { kind: "memory" } }],
  exports: [APP_DB],
};

function createJwtAuthCore() {
  return createJwtAuth({
    accessSecret: "test-access-secret-min-32-chars!!",
    accessTokenTtl: "15m",
    refreshTokenTtl: "7d",
    store: createMemoryRefreshTokenStore(),
    issuer: "eristack-test",
  });
}

function fakeContext(req: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => () => {},
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => req }),
  } as ExecutionContext;
}

describe("jwt-auth nest", () => {
  let module: TestingModule;

  afterEach(async () => {
    if (module) await module.close();
  });

  it("register resolves JWT_AUTH, JwtAuthGuard, and JwtAuthController by default", async () => {
    const jwtAuth = createJwtAuthCore();
    module = await Test.createTestingModule({
      imports: [
        JwtAuthModule.register({
          jwtAuth,
          refreshTokenTransport: "body",
        }),
      ],
    }).compile();

    expect(module.get(JWT_AUTH)).toBe(jwtAuth);
    expect(module.get(JwtAuthGuard)).toBeInstanceOf(JwtAuthGuard);
    expect(module.get(JwtAuthController)).toBeInstanceOf(JwtAuthController);

    const pair = await jwtAuth.issueTokens({ subject: "user-1" });
    const req: {
      headers: Record<string, string>;
      auth?: { subject: string };
    } = { headers: { authorization: `Bearer ${pair.accessToken}` } };
    const guard = module.get(JwtAuthGuard);
    await expect(guard.canActivate(fakeContext(req))).resolves.toBe(true);
    expect(req.auth?.subject).toBe("user-1");

    await expect(
      guard.canActivate(fakeContext({ headers: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("register with controller: false skips JwtAuthController", async () => {
    const jwtAuth = createJwtAuthCore();
    module = await Test.createTestingModule({
      imports: [
        JwtAuthModule.register({
          jwtAuth,
          controller: false,
        }),
      ],
    }).compile();

    expect(module.get(JwtAuthGuard)).toBeInstanceOf(JwtAuthGuard);
    expect(() => module.get(JwtAuthController, { strict: true })).toThrow();
  });

  it("registerAsync builds jwtAuth from an imported injected dependency", async () => {
    module = await Test.createTestingModule({
      imports: [
        appDatabaseModule,
        JwtAuthModule.registerAsync({
          imports: [appDatabaseModule],
          inject: [APP_DB],
          useFactory: (db: { kind: string }) => {
            expect(db.kind).toBe("memory");
            return {
              jwtAuth: createJwtAuthCore(),
              refreshTokenTransport: "body" as const,
            };
          },
        }),
      ],
    }).compile();

    const jwtAuth = module.get(JWT_AUTH);
    const guard = module.get(JwtAuthGuard);
    const pair = await jwtAuth.issueTokens({ subject: "async-user" });
    const req: {
      headers: Record<string, string>;
      auth?: { subject: string };
    } = { headers: { authorization: `Bearer ${pair.accessToken}` } };
    await expect(guard.canActivate(fakeContext(req))).resolves.toBe(true);
    expect(req.auth?.subject).toBe("async-user");
  });

  it("registerAsync with controller: false skips JwtAuthController", async () => {
    module = await Test.createTestingModule({
      imports: [
        JwtAuthModule.registerAsync({
          useFactory: () => ({
            jwtAuth: createJwtAuthCore(),
          }),
          controller: false,
        }),
      ],
    }).compile();

    expect(() => module.get(JwtAuthController, { strict: true })).toThrow();
  });
});