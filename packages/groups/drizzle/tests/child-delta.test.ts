import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { afterEach, describe, expect, it } from "vitest";
import {
  WRITE_CHUNK,
  diffByKey,
  insertRows,
  insertRowsIgnore,
  sameRow,
  writeIdDelta,
  writeParentKeyDelta,
  writeSingletonDelta,
} from "../src/child-delta/index.js";

const parents = sqliteTable("parents", {
  id: text("id").primaryKey(),
});

const lines = sqliteTable("lines", {
  id: text("id").primaryKey(),
  parentId: text("parent_id").notNull(),
  label: text("label").notNull(),
});

const keyed = sqliteTable("keyed", {
  parentId: text("parent_id").notNull(),
  seq: integer("seq").notNull(),
  label: text("label").notNull(),
});

const keyedText = sqliteTable("keyed_text", {
  parentId: text("parent_id").notNull(),
  seq: text("seq").notNull(),
  label: text("label").notNull(),
});

const singleton = sqliteTable("singleton", {
  parentId: text("parent_id").primaryKey(),
  note: text("note").notNull(),
});

type Line = { id: string; parentId: string; label: string };
type Keyed = { parentId: string; seq: number | string; label: string };
type Note = { parentId: string; note: string };

function isWrite(sqlText: string) {
  return /^\s*(insert|update|delete)\b/i.test(sqlText);
}

describe("sameRow / diffByKey", () => {
  it("treats objects with different key order as equal", () => {
    expect(sameRow({ b: 2, a: 1 }, { a: 1, b: 2 })).toBe(true);
    expect(sameRow({ nested: { z: 1, a: 2 } }, { nested: { a: 2, z: 1 } })).toBe(
      true,
    );
    expect(sameRow({ a: 1 }, { a: 2 })).toBe(false);
  });

  it("diffs insert, update, and delete by key", () => {
    const previous = [
      { id: "a", label: "one" },
      { id: "b", label: "two" },
    ];
    const next = [
      { id: "b", label: "TWO" },
      { id: "c", label: "three" },
    ];
    expect(diffByKey(previous, next, (row) => row.id)).toEqual({
      removed: ["a"],
      inserted: [{ id: "c", label: "three" }],
      updated: [{ id: "b", label: "TWO" }],
    });
  });
});

describe("child-delta sqlite writers", () => {
  const handles: Array<{ sqlite: Database.Database }> = [];

  afterEach(() => {
    while (handles.length) handles.pop()!.sqlite.close();
  });

  function open() {
    const sqlite = new Database(":memory:");
    const writes: string[] = [];
    const db = drizzle(sqlite, {
      logger: {
        logQuery(query) {
          if (isWrite(query)) writes.push(query);
        },
      },
    });
    sqlite.exec(`
      CREATE TABLE parents (id TEXT PRIMARY KEY);
      CREATE TABLE lines (
        id TEXT PRIMARY KEY,
        parent_id TEXT NOT NULL,
        label TEXT NOT NULL
      );
      CREATE TABLE keyed (
        parent_id TEXT NOT NULL,
        seq INTEGER NOT NULL,
        label TEXT NOT NULL,
        PRIMARY KEY (parent_id, seq)
      );
      CREATE TABLE keyed_text (
        parent_id TEXT NOT NULL,
        seq TEXT NOT NULL,
        label TEXT NOT NULL,
        PRIMARY KEY (parent_id, seq)
      );
      CREATE TABLE singleton (
        parent_id TEXT PRIMARY KEY,
        note TEXT NOT NULL
      );
      INSERT INTO parents (id) VALUES ('p1');
    `);
    handles.push({ sqlite });
    return { db, sqlite, writes };
  }

  it("issues no writes when id-keyed rows are unchanged", async () => {
    const { db, writes } = open();
    const rows: Line[] = [
      { id: "l1", parentId: "p1", label: "alpha" },
      { id: "l2", parentId: "p1", label: "beta" },
    ];
    await insertRows(db, lines, rows);
    writes.length = 0;
    await writeIdDelta(db, lines, rows, rows);
    expect(writes).toEqual([]);
  });

  it("does not write when only object key order differs", async () => {
    const { db, writes } = open();
    const previous: Line[] = [{ id: "l1", parentId: "p1", label: "alpha" }];
    await insertRows(db, lines, previous);
    writes.length = 0;
    const next = [{ label: "alpha", parentId: "p1", id: "l1" }];
    await writeIdDelta(db, lines, previous, next);
    expect(writes).toEqual([]);
  });

  it("inserts, updates, and deletes id-keyed children", async () => {
    const { db, sqlite } = open();
    const previous: Line[] = [
      { id: "l1", parentId: "p1", label: "alpha" },
      { id: "l2", parentId: "p1", label: "beta" },
    ];
    await insertRows(db, lines, previous);
    await writeIdDelta(db, lines, previous, [
      { id: "l2", parentId: "p1", label: "BETA" },
      { id: "l3", parentId: "p1", label: "gamma" },
    ]);
    const stored = sqlite
      .prepare("SELECT id, label FROM lines ORDER BY id")
      .all() as Array<{ id: string; label: string }>;
    expect(stored).toEqual([
      { id: "l2", label: "BETA" },
      { id: "l3", label: "gamma" },
    ]);
  });

  it("treats numeric and string parent keys the same", async () => {
    const { db, sqlite, writes } = open();
    const previous: Keyed[] = [
      { parentId: "p1", seq: 1, label: "one" },
      { parentId: "p1", seq: 2, label: "two" },
    ];
    await insertRows(db, keyed, previous);
    writes.length = 0;

    await writeParentKeyDelta(
      db,
      keyed,
      keyed.parentId,
      "parentId",
      "p1",
      keyed.seq,
      previous,
      [
        { parentId: "p1", seq: 1, label: "one" },
        { parentId: "p1", seq: 2, label: "two" },
      ],
      (row) => String(row.seq),
    );
    expect(writes).toEqual([]);

    await writeParentKeyDelta(
      db,
      keyed,
      keyed.parentId,
      "parentId",
      "p1",
      keyed.seq,
      previous,
      [
        { parentId: "p1", seq: 1, label: "ONE" },
        { parentId: "p1", seq: 3, label: "three" },
      ],
      (row) => Number(row.seq),
    );
    const stored = sqlite
      .prepare("SELECT seq, label FROM keyed ORDER BY seq")
      .all() as Array<{ seq: number; label: string }>;
    expect(stored).toEqual([
      { seq: 1, label: "ONE" },
      { seq: 3, label: "three" },
    ]);

    writes.length = 0;
    await writeParentKeyDelta(
      db,
      keyed,
      keyed.parentId,
      "parentId",
      "p1",
      keyed.seq,
      [
        { parentId: "p1", seq: 1, label: "ONE" },
        { parentId: "p1", seq: 3, label: "three" },
      ],
      [
        { parentId: "p1", seq: "1", label: "ONE" },
        { parentId: "p1", seq: "3", label: "three" },
      ],
      (row) => row.seq,
    );
    const afterMixed = sqlite
      .prepare("SELECT seq, label FROM keyed ORDER BY seq")
      .all() as Array<{ seq: number; label: string }>;
    expect(afterMixed).toEqual([
      { seq: 1, label: "ONE" },
      { seq: 3, label: "three" },
    ]);
  });

  it("matches text parent keys whether keyOf returns string or number", async () => {
    const { db, sqlite, writes } = open();
    const previous: Keyed[] = [{ parentId: "p1", seq: "1", label: "one" }];
    await insertRows(db, keyedText, previous);
    writes.length = 0;
    await writeParentKeyDelta(
      db,
      keyedText,
      keyedText.parentId,
      "parentId",
      "p1",
      keyedText.seq,
      previous,
      [{ parentId: "p1", seq: "1", label: "one" }],
      (row) => Number(row.seq),
    );
    expect(writes).toEqual([]);
    const stored = sqlite
      .prepare("SELECT seq, label FROM keyed_text")
      .all() as Array<{ seq: string; label: string }>;
    expect(stored).toEqual([{ seq: "1", label: "one" }]);
  });

  it("writes singleton insert, skip, update, and delete", async () => {
    const { db, sqlite, writes } = open();
    await writeSingletonDelta(
      db,
      singleton,
      singleton.parentId,
      "parentId",
      "p1",
      [],
      [{ parentId: "p1", note: "hello" }],
    );
    writes.length = 0;
    await writeSingletonDelta(
      db,
      singleton,
      singleton.parentId,
      "parentId",
      "p1",
      [{ parentId: "p1", note: "hello" }],
      [{ note: "hello", parentId: "p1" }],
    );
    expect(writes).toEqual([]);
    await writeSingletonDelta(
      db,
      singleton,
      singleton.parentId,
      "parentId",
      "p1",
      [{ parentId: "p1", note: "hello" }],
      [{ parentId: "p1", note: "world" }],
    );
    expect(
      sqlite.prepare("SELECT note FROM singleton").get() as { note: string },
    ).toEqual({ note: "world" });
    await writeSingletonDelta(
      db,
      singleton,
      singleton.parentId,
      "parentId",
      "p1",
      [{ parentId: "p1", note: "world" }],
      [],
    );
    expect(sqlite.prepare("SELECT note FROM singleton").get()).toBeUndefined();
  });

  it("chunks inserts over WRITE_CHUNK", async () => {
    const { db, sqlite, writes } = open();
    const rows: Line[] = Array.from({ length: WRITE_CHUNK + 1 }, (_, i) => ({
      id: `l${i}`,
      parentId: "p1",
      label: `row-${i}`,
    }));
    await insertRows(db, lines, rows);
    expect(writes).toHaveLength(2);
    const count = sqlite.prepare("SELECT COUNT(*) AS n FROM lines").get() as {
      n: number;
    };
    expect(count.n).toBe(WRITE_CHUNK + 1);
  });

  it("insertRowsIgnore skips conflicts and still chunks", async () => {
    const { db, sqlite, writes } = open();
    const first: Line[] = Array.from({ length: WRITE_CHUNK + 1 }, (_, i) => ({
      id: `l${i}`,
      parentId: "p1",
      label: `row-${i}`,
    }));
    await insertRowsIgnore(db, lines, first);
    expect(writes).toHaveLength(2);
    writes.length = 0;
    await insertRowsIgnore(db, lines, [
      { id: "l0", parentId: "p1", label: "changed" },
    ]);
    expect(writes).toHaveLength(1);
    const row = sqlite
      .prepare("SELECT label FROM lines WHERE id = 'l0'")
      .get() as { label: string };
    expect(row.label).toBe("row-0");
  });
});
