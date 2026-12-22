import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";
import { requireEnv } from "./env.js";

export async function createNestApp(): Promise<NestExpressApplication> {
  requireEnv("JWT_ACCESS_SECRET");
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: false,
  });
  app.enableShutdownHooks();
  return app;
}
