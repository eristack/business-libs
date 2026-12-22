import { describe, expect, it } from "vitest";

import {
  mapTenantError,
  TenantBusyError,
  TenantKeyError,
  TenantMissingError,
  TenantNotFoundError,
  TenantSuspendedError,
} from "../../../src/tenancy/core/index.js";

describe("mapTenantError", () => {
  it("maps the five tenant error classes and returns null for a plain Error", () => {
    expect(mapTenantError(new TenantKeyError("NOPE"))).toEqual({
      status: 400,
      body: {
        error: "INVALID_TENANT_KEY",
        message: "Invalid tenant key: NOPE",
        tenant: "NOPE",
      },
    });
    expect(mapTenantError(new TenantMissingError())).toEqual({
      status: 400,
      body: {
        error: "TENANT_MISSING",
        message: "Tenant is missing from the current context",
      },
    });
    expect(mapTenantError(new TenantNotFoundError("acme"))).toEqual({
      status: 404,
      body: {
        error: "TENANT_NOT_FOUND",
        message: "Tenant not found: acme",
        tenant: "acme",
      },
    });
    expect(mapTenantError(new TenantSuspendedError("acme"))).toEqual({
      status: 423,
      body: {
        error: "TENANT_SUSPENDED",
        message: "Tenant is suspended: acme",
        tenant: "acme",
      },
    });
    expect(mapTenantError(new TenantBusyError("acme"))).toEqual({
      status: 409,
      body: {
        error: "TENANT_BUSY",
        message: "Tenant is provisioning: acme",
        tenant: "acme",
      },
    });
    expect(mapTenantError(new Error("plain"))).toBeNull();
  });
});
