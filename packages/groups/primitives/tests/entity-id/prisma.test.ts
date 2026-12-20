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
import { entityIdColumn } from "../../src/entity-id/drizzle/index.js";
import { generateEntityId, parseEntityId } from "../../src/entity-id/index.js";
import {
  entityIdFieldLines,
  fromPrismaEntityId,
  generatePrismaEntityId,
  toPrismaEntityId,
  validatePrismaEntityId,
} from "../../src/entity-id/prisma/index.js";

function writeFragment(modelInner: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "primitives-eid-prisma-"));
  const file = path.join(dir, "row.prisma");
  writeFileSync(
    file,
    `model EristackPrimitivesEntityIdTestRow {
${modelInner}
  @@map("primitives_entity_id_test_row")
}
`,
    "utf8",
  );
  return file;
}

describe("@eristack/primitives/entity-id/prisma", () => {
  it("emits String id column with @map", () => {
    expect(entityIdFieldLines("id", { id: true })).toEqual([
      'id String @id @map("id")',
    ]);
    expect(
      entityIdFieldLines("partnerId", { sqlName: "partner_id", prismaName: "partnerId" }),
    ).toEqual(['partnerId String @map("partner_id")']);
  });

  it("validates and round-trips entity ids", () => {
    const id = generatePrismaEntityId();
    expect(validatePrismaEntityId(id)).toBe(true);
    expect(toPrismaEntityId(id)).toBe(id);
    expect(fromPrismaEntityId(id)).toBe(id);
    expect(() => fromPrismaEntityId("not-a-uuid")).toThrow();
  });
});

describe.skipIf(!canUsePrisma())("@eristack/primitives/entity-id/prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("inserts and reads v7 ids on sqlite", async () => {
    const idLine = `  ${entityIdFieldLines("id", { id: true })[0]}`;
    const fragment = writeFragment(idLine);
    client = await createPrismaSqliteTestClient({ fragments: [fragment] });

    const id = generateEntityId();
    await client.prisma.eristackPrimitivesEntityIdTestRow.create({
      data: { id: toPrismaEntityId(id) },
    });
    const row = await client.prisma.eristackPrimitivesEntityIdTestRow.findUnique({
      where: { id: toPrismaEntityId(id) },
    });
    expect(fromPrismaEntityId(row!.id)).toBe(id);
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma column parity", () => {
    it("reads ids written by Drizzle entityIdColumn", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "eid-prisma-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const table = sqliteTable("primitives_entity_id_test_row", {
        id: entityIdColumn("sqlite", "id"),
      });
      const { db, sqlite, close } = createTestSqliteDb(dbFile);
      execSql(sqlite, [
        `CREATE TABLE primitives_entity_id_test_row ( id TEXT PRIMARY KEY )`,
      ]);
      const id = generateEntityId();
      await db.insert(table).values({ id });
      close();

      const idLine = `  ${entityIdFieldLines("id", { id: true })[0]}`;
      const fragment = writeFragment(idLine);
      client = await createPrismaSqliteTestClient({
        fragments: [fragment],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const row = await client.prisma.eristackPrimitivesEntityIdTestRow.findUnique({
        where: { id },
      });
      expect(parseEntityId(row!.id)).toBe(id);
    });
  });
});