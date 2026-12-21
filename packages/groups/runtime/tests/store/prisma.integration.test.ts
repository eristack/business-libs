import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  canUseBetterSqlite,
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { BackseatConflictError } from "../../src/store/errors.js";
import {
  createBackseatDocumentTables,
  createDrizzleBackseatStore,
} from "../../src/store/drizzle/index.js";
import { createPrismaBackseatStore } from "../../src/store/prisma/index.js";

const STORE_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/store.sqlite.prisma",
);

const DDL = [
  `CREATE TABLE backseat_documents (
    collection TEXT NOT NULL,
    doc_id TEXT NOT NULL,
    payload TEXT NOT NULL,
    PRIMARY KEY (collection, doc_id)
  )`,
];

describe.skipIf(!canUsePrisma())("store prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  function store() {
    return createPrismaBackseatStore(client.prisma);
  }

  it("CRUD and snapshot round-trip", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [STORE_FRAGMENT] });
    const s = store();
    await s.create("widgets", { id: "w1", name: "A" });
    await s.update("widgets", "w1", { name: "B" });
    expect(await s.get("widgets", "w1")).toMatchObject({ id: "w1", name: "B" });
    expect(await s.list("widgets")).toHaveLength(1);
    const snap = await s.exportSnapshot();
    await s.clear();
    expect(await s.listCollections()).toEqual([]);
    await s.importSnapshot(snap);
    expect(await s.list("widgets")).toHaveLength(1);
    await s.delete("widgets", "w1");
    expect(await s.get("widgets", "w1")).toBeNull();
  });

  it("atomic commits multiple collections", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [STORE_FRAGMENT] });
    const s = store();
    await s.create("a", { id: "1", v: 1 });
    await s.atomic(async (tx) => {
      await tx.create("b", { id: "2", v: 2 });
      await tx.update("a", "1", { v: 99 });
    });
    expect(await s.get("b", "2")).toMatchObject({ v: 2 });
    expect(await s.get("a", "1")).toMatchObject({ v: 99 });
  });

  it("rejects duplicate create", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [STORE_FRAGMENT] });
    const s = store();
    await s.create("c", { id: "x", v: 1 });
    await expect(s.create("c", { id: "x", v: 2 })).rejects.toBeInstanceOf(
      BackseatConflictError,
    );
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma table parity", () => {
    it("reads documents written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "store-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, DDL);

      const tables = createBackseatDocumentTables("sqlite");
      const drizzleStore = createDrizzleBackseatStore({
        db: drizzleHandle.db,
        tables,
        dialect: "sqlite",
        sqlite: drizzleHandle.sqlite,
        runSyncTransaction: (work) => {
          drizzleHandle.sqlite.transaction(work)();
        },
      });
      await drizzleStore.create("parity", { id: "d1", label: "from-drizzle" });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [STORE_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaBackseatStore(client.prisma);
      expect(await prismaStore.get("parity", "d1")).toMatchObject({
        id: "d1",
        label: "from-drizzle",
      });
    });
  });
});