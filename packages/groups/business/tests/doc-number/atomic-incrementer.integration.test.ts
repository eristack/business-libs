import { afterEach, describe, expect, it } from "vitest";
import { generateEntityId } from "@eristack/primitives/entity-id";
import {
  canUseBetterSqlite,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { createDocNumber } from "../../src/doc-number/index.js";
import { createMemoryFormatStore } from "../../src/doc-number/testing/index.js";
import {
  createAtomicDocNumberIncrementer,
  createDocNumberSequenceTable,
  createDrizzleSequenceStore,
  raiseDocNumberSequence,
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

describe.skipIf(!canUseBetterSqlite())(
  "doc-number atomic incrementer (sqlite)",
  () => {
    let dbHandle: ReturnType<typeof createTestSqliteDb>;

    afterEach(() => {
      dbHandle?.close();
    });

    function open() {
      dbHandle = createTestSqliteDb();
      execSql(dbHandle.sqlite, SEQUENCE_DDL);
      const table = createDocNumberSequenceTable("sqlite");
      return {
        dialect: "sqlite" as const,
        db: dbHandle.db,
        table,
        idFactory: () => generateEntityId(),
      };
    }

    it("yields N distinct sequence numbers for N parallel next() calls", async () => {
      const options = open();
      const incrementer = createAtomicDocNumberIncrementer(options);
      const sequences = createDrizzleSequenceStore(options);
      const clock = () => new Date("2026-08-11T00:00:00.000Z");
      const doc = createDocNumber({
        formats: createMemoryFormatStore(),
        sequences,
        incrementer,
        clock,
        idFactory: () => "fmt_atomic",
      });

      await doc.registerFormat({
        entityKey: "invoice",
        pattern: "INV-{YYYY}{MM}-{SEQ:5}",
        reset: "monthly",
      });

      const n = 20;
      const results = await Promise.all(
        Array.from({ length: n }, () => doc.next({ entityKey: "invoice" })),
      );
      const sequenceNumbers = results.map((r) => r.sequence);
      expect(new Set(sequenceNumbers).size).toBe(n);
      expect(Math.min(...sequenceNumbers)).toBe(1);
      expect(Math.max(...sequenceNumbers)).toBe(n);
    });

    it("raises a counter to min and never lowers it", async () => {
      const options = open();
      const incrementer = createAtomicDocNumberIncrementer(options);
      const key = { formatId: "fmt_seed", periodKey: "2026-08" };

      await raiseDocNumberSequence(options, key, 7);
      expect(await incrementer(key)).toBe(8);

      await raiseDocNumberSequence(options, key, 3);
      expect(await incrementer(key)).toBe(9);
    });
  },
);
