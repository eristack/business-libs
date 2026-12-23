import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { createJwtAuthRouter } from "@eristack/access/jwt-auth/express";
import {
  tenancyMiddleware,
  tenantErrorHandler,
} from "@eristack/runtime/tenancy/express";
import type { NextFunction, Request, Response } from "express";
import type { TenancyBoot } from "@{{project.name}}/db";
import { AppModule } from "./app.module.js";
import { createAuthLimit } from "./auth-limit.js";
import { requireEnv } from "./env.js";
import { createAppTenantResolver } from "./tenancy.js";
import { buildTenantContext, tenantOf, type TenantAppContext } from "./tenant-context.js";
import { APP_DATABASE } from "./tokens.js";
// @eristack:imports

function skipTenancy(req: Request): boolean {
  const path = req.path;
  return (
    path === "/health" ||
    path.startsWith("/health/") ||
    path.startsWith("/admin/")
  );
}

export async function createNestApp(): Promise<NestExpressApplication> {
  requireEnv("JWT_ACCESS_SECRET");
  requireEnv("OPERATOR_TOKEN");
  if (!process.env.TENANT_GATEWAY_SECRET?.trim()) {
    requireEnv("TENANCY_BASE_DOMAIN");
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    // By default Nest aborts the process here and hides the reason. Throw it instead.
    abortOnError: false,
    logger: false,
  });
  app.useBodyParser("json");
  const tenancy = app.get<TenancyBoot>(APP_DATABASE);
  const resolver = createAppTenantResolver();
  const contextCache = new Map<string, TenantAppContext>();
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.use((req: Request, res: Response, next: NextFunction) => {
    if (skipTenancy(req)) {
      next();
      return;
    }
    void tenancyMiddleware({
      resolver,
      runtime: {
        ...tenancy.runtime,
        async get(key) {
          const cached = contextCache.get(key);
          if (cached) return cached;
          const handle = await tenancy.runtime.get(key);
          const ctx = await buildTenantContext(handle.db, tenancy.dialect, key);
          contextCache.set(key, ctx);
          return ctx;
        },
      },
    })(req, res, next);
  });
  expressApp.use("/auth", createAuthLimit());
  expressApp.use("/auth", (req: Request, res: Response, next: NextFunction) => {
    if (req.path === "/register") {
      next();
      return;
    }
    const { jwtAuth } = tenantOf(req);
    return createJwtAuthRouter({ jwtAuth, refreshTokenTransport: "body" })(
      req,
      res,
      next,
    );
  });
  // @eristack:http-middleware
  expressApp.use(tenantErrorHandler());
  app.enableShutdownHooks();
  return app;
}
