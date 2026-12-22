import { describe, expect, it } from "vitest";

import {
  DEFAULT_RESERVED_TENANT_LABELS,
  parseTenantKey,
  TenantKeyError,
} from "../../src/tenancy/index.js";

describe("parseTenantKey", () => {
  it.each([
    ["ab", "ab"],
    ["acme", "acme"],
    ["a1", "a1"],
    ["tenant-1", "tenant-1"],
    [`a${"b".repeat(30)}`, `a${"b".repeat(30)}`],
  ])("accepts %s", (raw, expected) => {
    expect(parseTenantKey(raw)).toBe(expected);
  });

  it.each([
    ["ACME", "uppercase"],
    ["1acme", "leading digit"],
    ["acme--co", "double hyphen"],
    ["acme-", "trailing hyphen"],
    ["a", "length 1"],
    [`a${"b".repeat(31)}`, "length 32"],
    [" admin", "leading space"],
    ["admin ", "trailing space"],
    ["acme_co", "underscore"],
    ["-acme", "leading hyphen"],
  ])("rejects %s (%s)", (raw) => {
    expect(() => parseTenantKey(raw)).toThrow(TenantKeyError);
    try {
      parseTenantKey(raw);
    } catch (error) {
      expect(error).toBeInstanceOf(TenantKeyError);
      expect((error as TenantKeyError).code).toBe("INVALID_TENANT_KEY");
      expect((error as TenantKeyError).status).toBe(400);
      expect((error as TenantKeyError).key).toBe(raw);
    }
  });

  it.each([...DEFAULT_RESERVED_TENANT_LABELS])(
    "rejects reserved label %s",
    (raw) => {
      expect(() => parseTenantKey(raw)).toThrow(TenantKeyError);
    },
  );

  it("lets a custom reserved list replace the defaults", () => {
    expect(parseTenantKey("admin", { reserved: ["root"] })).toBe("admin");
    expect(() => parseTenantKey("root", { reserved: ["root"] })).toThrow(
      TenantKeyError,
    );
    expect(parseTenantKey("www", { reserved: ["root"] })).toBe("www");
  });
});
