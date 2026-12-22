import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertMigrationsAreTenantSafe,
  TenantMigrationError,
} from "../../../src/tenancy/drizzle/index.js";
import { FIXTURES } from "./helpers.js";

describe("tenancy drizzle migration guard", () => {
  it("refuses schema-qualified public references and names the file", () => {
    try {
      assertMigrationsAreTenantSafe(path.join(FIXTURES, "bad-public"));
      throw new Error("expected guard to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(TenantMigrationError);
      expect((error as TenantMigrationError).code).toBe("TENANT_MIGRATION_UNSAFE");
      expect((error as Error).message).toContain("0000_public.sql");
    }
  });

  it("refuses unquoted public.table references", () => {
    expect(() =>
      assertMigrationsAreTenantSafe(path.join(FIXTURES, "bad-public-unqualified")),
    ).toThrow(TenantMigrationError);
  });

  it("allows a column named is_public", () => {
    expect(() =>
      assertMigrationsAreTenantSafe(path.join(FIXTURES, "ok-is-public")),
    ).not.toThrow();
  });

  it("throws when the folder is missing", () => {
    expect(() =>
      assertMigrationsAreTenantSafe(path.join(FIXTURES, "does-not-exist")),
    ).toThrow(TenantMigrationError);
  });
});
