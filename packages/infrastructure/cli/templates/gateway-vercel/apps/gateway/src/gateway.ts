import { createTenantGateway } from "@eristack/runtime/tenancy/vercel";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

export function createAppGateway() {
  return createTenantGateway({
    baseDomain: requireEnv("TENANCY_BASE_DOMAIN"),
    apps: {
      api: requireEnv("GATEWAY_API_UPSTREAM"),
    },
    secret: requireEnv("TENANT_GATEWAY_SECRET"),
  });
}
