import { bootTenancy } from "@{{project.name}}/db";
import { createApp } from "./app.js";
import { requireEnv } from "./errors.js";

export async function bootApi() {
  requireEnv("JWT_ACCESS_SECRET");
  requireEnv("OPERATOR_TOKEN");
  if (!process.env.TENANT_GATEWAY_SECRET?.trim()) {
    requireEnv("TENANCY_BASE_DOMAIN");
  }
  const tenancy = await bootTenancy();
  const app = await createApp({ tenancy });
  return { app, location: tenancy.location };
}
