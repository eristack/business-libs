import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  providerFragmentSpecifier,
  resolveFragment,
  resolvePrismaSchemaProvider,
} from "../src/schema/index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const bothPkg = path.join(here, "fixtures/fragment-pkg");
const fallbackPkg = path.join(here, "fixtures/fragment-fallback-pkg");

describe("providerFragmentSpecifier", () => {
  it("rewrites schema.prisma suffix", () => {
    expect(
      providerFragmentSpecifier("@eristack/runtime/epoch/prisma/schema.prisma", "postgresql"),
    ).toBe("@eristack/runtime/epoch/prisma/schema.postgresql.prisma");
  });
});

describe("resolveFragment", () => {
  it("picks provider variant from package exports", () => {
    const req = createRequire(path.join(bothPkg, "package.json"));
    const pg = resolveFragment("./area/prisma/schema.prisma", {
      fromDir: bothPkg,
      provider: "postgresql",
    });
    expect(pg).toBe(req.resolve("./area/prisma/schema.postgresql.prisma"));
    const sqlite = resolveFragment("./area/prisma/schema.prisma", {
      fromDir: bothPkg,
      provider: "sqlite",
    });
    expect(sqlite).toContain("schema.sqlite.prisma");
  });

  it("falls back to schema.prisma when variant is missing", () => {
    const resolved = resolveFragment("./legacy/prisma/schema.prisma", {
      fromDir: fallbackPkg,
      provider: "postgresql",
    });
    expect(resolved).toContain("legacy/prisma/schema.prisma");
  });

  it("honors explicit provider-suffixed specifiers", () => {
    const resolved = resolveFragment("./area/prisma/schema.sqlite.prisma", {
      fromDir: bothPkg,
      provider: "postgresql",
    });
    expect(resolved).toContain("schema.sqlite.prisma");
  });
});

describe("resolvePrismaSchemaProvider", () => {
  const env = { ...process.env };

  afterEach(() => {
    process.env = { ...env };
  });

  it("requires provider when env is empty", () => {
    delete process.env.APP_DB_DIALECT;
    delete process.env.DATABASE_URL;
    expect(() => resolvePrismaSchemaProvider()).toThrow(/requires `provider`/);
  });

  it("maps DATABASE_URL postgres to postgresql", () => {
    expect(
      resolvePrismaSchemaProvider({ databaseUrlEnv: "postgres://localhost/db" }),
    ).toBe("postgresql");
  });
});