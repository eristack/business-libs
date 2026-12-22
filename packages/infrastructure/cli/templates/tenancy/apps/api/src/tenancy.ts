import {
  createTenantResolver,
  fromHost,
  fromSignedHeader,
} from "@eristack/runtime/tenancy";
import { requireEnv } from "./errors.js";

export function createAppTenantResolver() {
  const gatewaySecret = process.env.TENANT_GATEWAY_SECRET?.trim();
  if (gatewaySecret) {
    return createTenantResolver([fromSignedHeader({ secret: gatewaySecret })]);
  }
  return createTenantResolver([
    fromHost({ baseDomain: requireEnv("TENANCY_BASE_DOMAIN") }),
  ]);
}
