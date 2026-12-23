import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";
import { createAuthLimit } from "./auth-limit.js";
import { requireEnv } from "./env.js";
// @eristack:imports

export async function createNestApp(): Promise<NestExpressApplication> {
  requireEnv("JWT_ACCESS_SECRET");
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    // By default Nest aborts the process here and hides the reason. Throw it instead.
    abortOnError: false,
    logger: false,
  });
  app.useBodyParser("json");
  app.use("/auth", createAuthLimit());
  // @eristack:http-middleware
  app.enableShutdownHooks();
  return app;
}
