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
  const sqliteDir = mkdtempSync(path.join(tmpdir(), "nest-boot-"));
  const previous = {
    dialect: process.env.APP_DB_DIALECT,
    sqlite: process.env.SQLITE_PATH,
    secret: process.env.JWT_ACCESS_SECRET,
  };

  afterAll(() => {
    if (previous.dialect === undefined) delete process.env.APP_DB_DIALECT;
    else process.env.APP_DB_DIALECT = previous.dialect;
    if (previous.sqlite === undefined) delete process.env.SQLITE_PATH;
    else process.env.SQLITE_PATH = previous.sqlite;
    if (previous.secret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previous.secret;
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
  it("boots the Nest app against SQLite and limits sign-in attempts", { timeout: 30_000 }, async () => {
    process.env.APP_DB_DIALECT = "sqlite";
    process.env.SQLITE_PATH = path.join(sqliteDir, "boot.sqlite");
    process.env.JWT_ACCESS_SECRET = "boot-access-secret-boot-access-secret";
    const app = await createNestApp();
    await app.listen(0, "127.0.0.1");
    const login = `${await app.getUrl()}/auth/login`;
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 31; attempt += 1) {
      statuses.push((await fetch(login, { method: "POST" })).status);
    }
    await app.close();
    expect(statuses.slice(0, 30)).not.toContain(429);
    expect(statuses.at(-1)).toBe(429);
  });
});
