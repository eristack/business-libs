import "reflect-metadata";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { createNestApp } from "./app.js";

const here = path.dirname(fileURLToPath(import.meta.url));

function constructorsMissingInject(source: string, file: string): string[] {
  const missing: string[] = [];
  const matches = source.matchAll(/constructor\s*\(([\s\S]*?)\)\s*\{/g);
  for (const match of matches) {
    const params = match[1] ?? "";
    if (!params.trim()) continue;
    const parts = params
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    for (const part of parts) {
      if (!part.includes("@Inject(")) {
        missing.push(`${file}: ${part}`);
      }
    }
  }
  return missing;
}

describe("nest api boot", () => {
  const sqliteDir = mkdtempSync(path.join(tmpdir(), "nest-tenancy-boot-"));
  const previous = {
    dialect: process.env.APP_DB_DIALECT,
    sqlite: process.env.SQLITE_PATH,
    secret: process.env.JWT_ACCESS_SECRET,
    operator: process.env.OPERATOR_TOKEN,
    domain: process.env.TENANCY_BASE_DOMAIN,
    tenantDir: process.env.TENANCY_SQLITE_DIR,
  };

  afterAll(() => {
    if (previous.dialect === undefined) delete process.env.APP_DB_DIALECT;
    else process.env.APP_DB_DIALECT = previous.dialect;
    if (previous.sqlite === undefined) delete process.env.SQLITE_PATH;
    else process.env.SQLITE_PATH = previous.sqlite;
    if (previous.secret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previous.secret;
    if (previous.operator === undefined) delete process.env.OPERATOR_TOKEN;
    else process.env.OPERATOR_TOKEN = previous.operator;
    if (previous.domain === undefined) delete process.env.TENANCY_BASE_DOMAIN;
    else process.env.TENANCY_BASE_DOMAIN = previous.domain;
    if (previous.tenantDir === undefined) delete process.env.TENANCY_SQLITE_DIR;
    else process.env.TENANCY_SQLITE_DIR = previous.tenantDir;
    rmSync(sqliteDir, { recursive: true, force: true });
  });

  it("puts @Inject on every Nest constructor param", () => {
    const missing: string[] = [];
    for (const name of readdirSync(here)) {
      if (!name.endsWith(".ts") || name.endsWith(".test.ts")) continue;
      const source = readFileSync(path.join(here, name), "utf8");
      missing.push(...constructorsMissingInject(source, name));
    }
    expect(missing).toEqual([]);
  });

  // Prisma generates its client and migrates in child processes on the first boot.
  it("boots the Nest app against SQLite", { timeout: 30_000 }, async () => {
    process.env.APP_DB_DIALECT = "sqlite";
    process.env.SQLITE_PATH = path.join(sqliteDir, "boot.sqlite");
    process.env.JWT_ACCESS_SECRET = "boot-access-secret-boot-access-secret";
    process.env.OPERATOR_TOKEN = "boot-operator-token";
    process.env.TENANCY_BASE_DOMAIN = "example.com";
    process.env.TENANCY_SQLITE_DIR = path.join(sqliteDir, "tenants");
    const app = await createNestApp();
    await app.init();
    await app.close();
  });
});
