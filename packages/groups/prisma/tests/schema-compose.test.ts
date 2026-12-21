import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  composePrismaSchema,
  defineEristackPrismaConfig,
  eristackProdPostgresConfig,
  eristackTestSqliteConfig,
} from "../src/schema/index.js";

const fixturePkg = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures/fragment-pkg",
);

const dirs: string[] = [];

afterEach(() => {
  while (dirs.length) {
    rmSync(dirs.pop()!, { recursive: true, force: true });
  }
});

describe("composePrismaSchema", () => {
  it("copies fragments and detects table collisions", () => {
    const outDir = mkdtempSync(path.join(tmpdir(), "prisma-compose-"));
    dirs.push(outDir);

    const fragment = mkdtempSync(path.join(tmpdir(), "frag-"));
    dirs.push(fragment);
    writeFileSync(
      path.join(fragment, "a.prisma"),
      `model EristackFoo { id String @id @@map("shared_table") }`,
      "utf8",
    );
    writeFileSync(
      path.join(outDir, "app.prisma"),
      `model EristackBar { id String @id @@map("shared_table") }`,
      "utf8",
    );

    const report = composePrismaSchema({
      outDir,
      fragments: [path.join(fragment, "a.prisma")],
      provider: "sqlite",
    });

    expect(report.copied).toHaveLength(1);
    expect(readFileSync(report.copied[0].dest, "utf8")).toContain("EristackFoo");
    expect(report.collisions.some((c) => c.kind === "table" && c.name === "shared_table")).toBe(
      true,
    );
  });

  it("resolves schema.prisma to provider variant via fromDir package exports", () => {
    const outDir = mkdtempSync(path.join(tmpdir(), "prisma-compose-provider-"));
    dirs.push(outDir);

    const report = composePrismaSchema({
      outDir,
      fragments: ["./area/prisma/schema.prisma"],
      provider: "postgresql",
      fromDir: fixturePkg,
    });

    const body = readFileSync(report.copied[0]!.dest, "utf8");
    expect(body).toContain("EristackPgOnly");
  });
});

describe("config helpers", () => {
  it("mirrors drizzle kit env keys", () => {
    expect(defineEristackPrismaConfig({ schemaFolder: "prisma/schema" }).schema).toBe(
      "prisma/schema",
    );
    expect(eristackTestSqliteConfig("prisma/schema").datasource.url).toBeTruthy();
    expect(eristackProdPostgresConfig("prisma/schema").datasource.url).toBeDefined();
  });
});