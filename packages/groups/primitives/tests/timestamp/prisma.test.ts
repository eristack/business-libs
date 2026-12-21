import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { afterEach, describe, expect, it } from "vitest";
import {
  canUseBetterSqlite,
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { equalTimestamp, instantOf, wallOf } from "../../src/timestamp/index.js";
import {
  instantField,
  packInstant,
  packWall,
  wallField,
} from "../../src/timestamp/drizzle/index.js";
import {
  fromPrismaInstant,
  fromPrismaWall,
  instantFieldLines,
  toPrismaInstant,
  toPrismaWall,
  wallFieldLines,
} from "../../src/timestamp/prisma/index.js";

function writeFragment(modelInner: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "primitives-ts-prisma-"));
  const file = path.join(dir, "row.prisma");
  writeFileSync(
    file,
    `model EristackPrimitivesTimestampTestRow {
${modelInner}
  @@map("primitives_timestamp_test_row")
}
`,
    "utf8",
  );
  return file;
}

describe("@eristack/primitives/timestamp/prisma field lines", () => {
  it("maps instant columns like drizzle (sqlite uses String)", () => {
    expect(instantFieldLines("postedAt", { dialect: "sqlite" })).toEqual([
      'postedAtAt String @map("posted_at_at")',
      'postedAtTimezone String @map("posted_at_timezone")',
    ]);
    expect(instantFieldLines("postedAt", { dialect: "pgsql" })[0]).toMatch(
      /^postedAtAt DateTime @map\("posted_at_at"\)$/,
    );
  });

  it("maps wall local + timezone as String", () => {
    expect(wallFieldLines("dueAt")).toEqual([
      'dueAtLocal String @map("due_at_local")',
      'dueAtTimezone String @map("due_at_timezone")',
    ]);
  });
});

describe("@eristack/primitives/timestamp/prisma codecs", () => {
  it("round-trips instant and wall rows", () => {
    const instant = instantOf("2026-08-22T02:30:00Z", "Asia/Jakarta");
    const instantRow = toPrismaInstant("postedAt", instant);
    const restoredInstant = fromPrismaInstant("postedAt", instantRow);
    expect(restoredInstant && equalTimestamp(restoredInstant, instant)).toBe(
      true,
    );

    const wall = wallOf("2026-03-30T09:00:00", "Europe/Paris");
    const wallRow = toPrismaWall("dueAt", wall);
    expect(fromPrismaWall("dueAt", wallRow)?.local).toBe("2026-03-30T09:00:00");
  });
});

describe.skipIf(!canUsePrisma())("@eristack/primitives/timestamp/prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("persists instant and wall fields on sqlite", async () => {
    const instantLines = instantFieldLines("postedAt", { dialect: "sqlite" }).map(
      (line) => `  ${line}`,
    );
    const wallLines = wallFieldLines("dueAt").map((line) => `  ${line}`);
    const fragment = writeFragment(`  id String @id @map("id")
${instantLines.join("\n")}
${wallLines.join("\n")}`);
    client = await createPrismaSqliteTestClient({ fragments: [fragment] });

    const instant = instantOf("2026-08-22T02:30:00Z", "Asia/Jakarta");
    const wall = wallOf("2026-03-30T09:00:00", "Europe/Paris");
    const id = "ts_row_1";
    await client.prisma.eristackPrimitivesTimestampTestRow.create({
      data: {
        id,
        ...toPrismaInstant("postedAt", instant),
        ...toPrismaWall("dueAt", wall),
      },
    });
    const row = await client.prisma.eristackPrimitivesTimestampTestRow.findUnique({
      where: { id },
    });
    expect(
      fromPrismaInstant("postedAt", row!) &&
        equalTimestamp(fromPrismaInstant("postedAt", row!)!, instant),
    ).toBe(true);
    expect(fromPrismaWall("dueAt", row!)?.local).toBe("2026-03-30T09:00:00");
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma column parity", () => {
    it("reads instant rows written by Drizzle", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "ts-prisma-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const postedAt = instantField("sqlite", "postedAt");
      const table = sqliteTable("primitives_timestamp_test_row", {
        id: text("id").primaryKey(),
        ...postedAt.columns,
      });
      const { db, sqlite, close } = createTestSqliteDb(dbFile);
      execSql(sqlite, [
        `CREATE TABLE primitives_timestamp_test_row (
          id TEXT PRIMARY KEY,
          posted_at_at TEXT NOT NULL,
          posted_at_timezone TEXT NOT NULL
        )`,
      ]);
      const ts = instantOf("2026-01-15T12:00:00Z", "UTC");
      await db.insert(table).values({
        id: "parity_ts",
        ...packInstant("postedAt", ts),
      });
      close();

      const instantLines = instantFieldLines("postedAt", { dialect: "sqlite" }).map(
        (line) => `  ${line}`,
      );
      const fragment = writeFragment(`  id String @id @map("id")
${instantLines.join("\n")}`);
      client = await createPrismaSqliteTestClient({
        fragments: [fragment],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const row = await client.prisma.eristackPrimitivesTimestampTestRow.findUnique(
        { where: { id: "parity_ts" } },
      );
      expect(
        fromPrismaInstant("postedAt", row!) &&
          equalTimestamp(fromPrismaInstant("postedAt", row!)!, ts),
      ).toBe(true);
    });

    it("reads wall rows written by Drizzle", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "ts-wall-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const dueAtBinding = wallField("sqlite", "dueAt");
      const table = sqliteTable("primitives_timestamp_test_row", {
        id: text("id").primaryKey(),
        ...dueAtBinding.columns,
      });
      const { db, sqlite, close } = createTestSqliteDb(dbFile);
      execSql(sqlite, [
        `CREATE TABLE primitives_timestamp_test_row (
          id TEXT PRIMARY KEY,
          due_at_local TEXT NOT NULL,
          due_at_timezone TEXT NOT NULL
        )`,
      ]);
      const ts = wallOf("2026-03-30T09:00:00", "Europe/Paris");
      await db.insert(table).values({
        id: "parity_wall",
        ...packWall("dueAt", ts),
      });
      close();

      const wallLines = wallFieldLines("dueAt").map((line) => `  ${line}`);
      const fragment = writeFragment(`  id String @id @map("id")
${wallLines.join("\n")}`);
      client = await createPrismaSqliteTestClient({
        fragments: [fragment],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const row = await client.prisma.eristackPrimitivesTimestampTestRow.findUnique(
        { where: { id: "parity_wall" } },
      );
      expect(fromPrismaWall("dueAt", row!)?.local).toBe("2026-03-30T09:00:00");
    });
  });
});