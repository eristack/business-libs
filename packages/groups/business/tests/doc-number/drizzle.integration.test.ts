import { describe, expect, it, afterEach } from "vitest";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { createTestSqliteDb, execSql, canUseBetterSqlite } from "@internal/test-harness";
import { createDocNumber } from "../../src/doc-number/index.js";
import { createMemoryFormatStore } from "../../src/doc-number/testing/index.js";
import {
  createDocNumberFormatTable,
  createDocNumberSequenceTable,
  createDrizzleFormatStore,
  createDrizzleSequenceStore,
} from "../../src/doc-number/drizzle/index.js";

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

describe.skipIf(!canUseBetterSqlite())("doc-number drizzle integration", () => {
  let dbHandle: ReturnType<typeof createTestSqliteDb>;

  afterEach(() => {
    dbHandle?.close();
  });

  it("allocates unique sequences concurrently via Drizzle store", async () => {
    dbHandle = createTestSqliteDb();
    execSql(dbHandle.sqlite, SEQUENCE_DDL);

    const sequenceTable = createDocNumberSequenceTable("sqlite");
    const sequences = createDrizzleSequenceStore({
      dialect: "sqlite",
      db: dbHandle.db,
      table: sequenceTable,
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

  it("registers slug format id fmt-job and allocates with the Drizzle stores", async () => {
    dbHandle = createTestSqliteDb();
    const formatTable = createDocNumberFormatTable("sqlite");
    const sequenceTable = createDocNumberSequenceTable("sqlite");
    execSql(dbHandle.sqlite, sqliteDocNumberDdl(formatTable, sequenceTable));

    const clock = () => new Date("2026-08-11T00:00:00.000Z");
    const doc = createDocNumber({
      formats: createDrizzleFormatStore({
        dialect: "sqlite",
        db: dbHandle.db,
        table: formatTable,
      }),
      sequences: createDrizzleSequenceStore({
        dialect: "sqlite",
        db: dbHandle.db,
        table: sequenceTable,
        idFactory: () => generateEntityId(),
      }),
      clock,
    });

    const format = await doc.registerFormat({
      id: "fmt-job",
      entityKey: "job",
      pattern: "JOB-{SEQ:3}",
      reset: "never",
    });
    expect(format.id).toBe("fmt-job");
    expect(await doc.getFormatById("fmt-job")).toMatchObject({
      id: "fmt-job",
      entityKey: "job",
    });

    const next = await doc.next({ entityKey: "job" });
    expect(next).toMatchObject({
      formatId: "fmt-job",
      sequence: 1,
      value: "JOB-001",
    });
  });
});

describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
  "doc-number drizzle postgres format id",
  () => {
    it("registers slug format id fmt-job and allocates with the Drizzle stores", async () => {
      const pg = await import("pg");
      const schemaName = `docid_${Math.random().toString(36).slice(2, 10)}`;
      const admin = new pg.default.Pool({
        connectionString: process.env.ERISTACK_PRISMA_TEST_PG_URL,
      });
      const pool = new pg.default.Pool({
        connectionString: process.env.ERISTACK_PRISMA_TEST_PG_URL,
        options: `-c timezone=UTC -c search_path=${schemaName}`,
      });
      const { drizzle } = await import("drizzle-orm/node-postgres");

      try {
        await admin.query(`CREATE SCHEMA "${schemaName}"`);
        const formatTable = createDocNumberFormatTable("pgsql");
        const sequenceTable = createDocNumberSequenceTable("pgsql");
        for (const stmt of pgsqlDocNumberDdl(formatTable, sequenceTable)) {
          await pool.query(stmt);
        }

        const db = drizzle(pool);
        const clock = () => new Date("2026-08-11T00:00:00.000Z");
        const doc = createDocNumber({
          formats: createDrizzleFormatStore({
            dialect: "pgsql",
            db,
            table: formatTable,
          }),
          sequences: createDrizzleSequenceStore({
            dialect: "pgsql",
            db,
            table: sequenceTable,
            idFactory: () => generateEntityId(),
          }),
          clock,
        });

        const format = await doc.registerFormat({
          id: "fmt-job",
          entityKey: "job",
          pattern: "JOB-{SEQ:3}",
          reset: "never",
        });
        expect(format.id).toBe("fmt-job");
        expect(await doc.getFormatById("fmt-job")).toMatchObject({
          id: "fmt-job",
          entityKey: "job",
        });

        const next = await doc.next({ entityKey: "job" });
        expect(next).toMatchObject({
          formatId: "fmt-job",
          sequence: 1,
          value: "JOB-001",
        });
      } finally {
        await pool.end();
        await admin.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
        await admin.end();
      }
    });
  },
);

function sqlType(column: { getSQLType: () => string }): string {
  return column.getSQLType();
}

function sqliteDocNumberDdl(
  formatTable: ReturnType<typeof createDocNumberFormatTable>,
  sequenceTable: ReturnType<typeof createDocNumberSequenceTable>,
): string[] {
  return [
    `CREATE TABLE doc_number_formats (
      id ${sqlType(formatTable.id)} PRIMARY KEY,
      entity_key TEXT NOT NULL,
      pattern TEXT NOT NULL,
      reset TEXT NOT NULL,
      prefix TEXT,
      timezone TEXT,
      active INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE doc_number_sequences (
      id ${sqlType(sequenceTable.id)} PRIMARY KEY,
      format_id ${sqlType(sequenceTable.formatId)} NOT NULL,
      period_key TEXT NOT NULL,
      scope TEXT NOT NULL DEFAULT '',
      current_value INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE UNIQUE INDEX doc_number_sequences_format_period_scope_uidx
     ON doc_number_sequences (format_id, period_key, scope)`,
  ];
}

function pgsqlDocNumberDdl(
  formatTable: ReturnType<typeof createDocNumberFormatTable>,
  sequenceTable: ReturnType<typeof createDocNumberSequenceTable>,
): string[] {
  return [
    `CREATE TABLE doc_number_formats (
      id ${sqlType(formatTable.id)} PRIMARY KEY,
      entity_key text NOT NULL,
      pattern text NOT NULL,
      reset text NOT NULL,
      prefix text,
      timezone text,
      active boolean NOT NULL,
      created_at timestamp with time zone NOT NULL,
      updated_at timestamp with time zone NOT NULL
    )`,
    `CREATE TABLE doc_number_sequences (
      id ${sqlType(sequenceTable.id)} PRIMARY KEY,
      format_id ${sqlType(sequenceTable.formatId)} NOT NULL,
      period_key text NOT NULL,
      scope text NOT NULL DEFAULT '',
      current_value integer NOT NULL,
      updated_at timestamp with time zone NOT NULL
    )`,
    `CREATE UNIQUE INDEX doc_number_sequences_format_period_scope_uidx
     ON doc_number_sequences (format_id, period_key, scope)`,
  ];
}

