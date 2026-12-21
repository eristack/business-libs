import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { generateEntityId } from "@eristack/primitives/entity-id";
import {
  canUseBetterSqlite,
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { createDocNumber } from "../../src/doc-number/index.js";
import { createMemoryFormatStore } from "../../src/doc-number/testing/index.js";
import {
  createDocNumberSequenceTable,
  createDrizzleSequenceStore,
} from "../../src/doc-number/drizzle/index.js";
import { createPrismaSequenceStore } from "../../src/doc-number/prisma/index.js";

const DOC_NUMBER_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/doc-number.sqlite.prisma",
);

const SEQUENCE_DDL = [
  `CREATE TABLE doc_number_sequences (
    id TEXT PRIMARY KEY,
    format_id TEXT NOT NULL,
    period_key TEXT NOT NULL,
    scope TEXT NOT NULL DEFAULT '',
    current_value INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX doc_number_sequences_format_period_scope_uidx
     ON doc_number_sequences (format_id, period_key, scope)`,
];

describe.skipIf(!canUsePrisma())("doc-number prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("allocates unique sequences concurrently via Prisma store", async () => {
    client = await createPrismaSqliteTestClient({
      fragments: [DOC_NUMBER_FRAGMENT],
    });
    const sequences = createPrismaSequenceStore({
      prisma: client.prisma,
      idFactory: () => generateEntityId(),
    });

    const clock = () => new Date("2026-08-11T00:00:00.000Z");
    const doc = createDocNumber({
      formats: createMemoryFormatStore(),
      sequences,
      clock,
      idFactory: () => "fmt_concurrent",
    });

    await doc.registerFormat({
      entityKey: "invoice",
      pattern: "INV-{YYYY}{MM}-{SEQ:5}",
      reset: "monthly",
    });

    const results = await Promise.all(
      Array.from({ length: 10 }, () => doc.next({ entityKey: "invoice" })),
    );
    const sequenceNumbers = results.map((r) => r.sequence);
    expect(new Set(sequenceNumbers).size).toBe(10);
    expect(Math.min(...sequenceNumbers)).toBe(1);
    expect(Math.max(...sequenceNumbers)).toBe(10);
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma table parity", () => {
    it("reads sequence rows written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "docnum-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, SEQUENCE_DDL);

      const sequenceTable = createDocNumberSequenceTable("sqlite");
      const drizzleSequences = createDrizzleSequenceStore({
        dialect: "sqlite",
        db: drizzleHandle.db,
        table: sequenceTable,
        idFactory: () => generateEntityId(),
      });

      const clock = () => new Date("2026-08-11T00:00:00.000Z");
      const drizzleDoc = createDocNumber({
        formats: createMemoryFormatStore(),
        sequences: drizzleSequences,
        clock,
        idFactory: () => "fmt_parity",
      });
      const format = await drizzleDoc.registerFormat({
        entityKey: "invoice",
        pattern: "INV-{SEQ:3}",
        reset: "never",
      });
      await drizzleDoc.next({ entityKey: "invoice" });
      await drizzleDoc.next({ entityKey: "invoice" });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [DOC_NUMBER_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaSequences = createPrismaSequenceStore({ prisma: client.prisma });
      expect(
        await prismaSequences.peekNext({
          formatId: format.id,
          periodKey: "*",
          scope: "",
        }),
      ).toBe(3);
    });
  });

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("reads sequences written by the Drizzle adapter in the same schema", async () => {
        client = await createPrismaSqliteTestClient({
          fragments: [DOC_NUMBER_FRAGMENT],
        });
        const configText = readFileSync(
          path.join(client.dir, "prisma.config.ts"),
          "utf8",
        );
        const urlMatch = configText.match(/url: (\"(?:[^\"\\\\]|\\\\.)*\")/);
        expect(urlMatch).toBeTruthy();
        const pgUrl = JSON.parse(urlMatch![1]!) as string;
        const schemaName = new URL(pgUrl).searchParams.get("schema");
        expect(schemaName).toBeTruthy();

        const pg = await import("pg");
        const pool = new pg.default.Pool({
          connectionString: pgUrl,
          options: "-c timezone=UTC",
        });
        await pool.query(`SET search_path TO "${schemaName}"`);
        const { drizzle } = await import("drizzle-orm/node-postgres");

        try {
          const db = drizzle(pool);
          const sequenceTable = createDocNumberSequenceTable("pgsql");
          const drizzleSequences = createDrizzleSequenceStore({
            dialect: "pgsql",
            db,
            table: sequenceTable,
            idFactory: () => generateEntityId(),
          });
          const clock = () => new Date("2026-08-11T00:00:00.000Z");
          const drizzleDoc = createDocNumber({
            formats: createMemoryFormatStore(),
            sequences: drizzleSequences,
            clock,
            idFactory: () => "fmt_pg_cross",
          });
          await drizzleDoc.registerFormat({
            entityKey: "invoice",
            pattern: "INV-{SEQ:3}",
            reset: "never",
          });
          await drizzleDoc.next({ entityKey: "invoice" });
          await drizzleDoc.next({ entityKey: "invoice" });

          const prismaSequences = createPrismaSequenceStore({ prisma: client.prisma });
          expect(
            await prismaSequences.peekNext({
              formatId: "fmt_pg_cross",
              periodKey: "*",
              scope: "",
            }),
          ).toBe(3);
        } finally {
          await pool.end();
        }
      });
    },
  );
});