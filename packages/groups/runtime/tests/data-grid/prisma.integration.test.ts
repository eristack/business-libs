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
import { createDataGrid } from "../../src/data-grid/index.js";
import {
  columnsFromSource,
  executeDrizzleList,
} from "../../src/data-grid/drizzle/index.js";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import {
  columnsFromPrismaFields,
  executePrismaList,
} from "../../src/data-grid/prisma/index.js";

const ORDERS_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures/orders.prisma",
);

const orderGridSchema = {
  fields: [
    { name: "name", type: "string" as const, filterable: true, sortable: true },
    {
      name: "transactionDate",
      type: "wall" as const,
      timezone: "Asia/Jakarta",
      filterable: true,
      sortable: true,
    },
    {
      name: "total",
      type: "decimal" as const,
      filterable: true,
      sortable: true,
    },
  ],
  defaultPageSize: 10,
  maxPageSize: 50,
};

const seedRows = [
  { id: "1", name: "Alpha", transactionDate: "2026-01-15", total: "100.00" },
  { id: "2", name: "Beta", transactionDate: "2026-02-01", total: "250.50" },
  { id: "3", name: "Gamma", transactionDate: "2026-03-10", total: "75.25" },
  { id: "4", name: "Delta", transactionDate: "2026-01-20", total: "500.00" },
];

const orders = sqliteTable("orders", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  transactionDate: text("transaction_date").notNull(),
  total: text("total").notNull(),
});

const DB_COLUMNS: Record<string, string> = {
  name: "name",
  transactionDate: "transaction_date",
  total: "total",
};

/** Postgres harness sets `ERISTACK_PRISMA_TEST_PG_URL`; SQLite parity paths keep `sqlite`. */
function prismaListDialect(): "sqlite" | "pgsql" {
  return process.env.ERISTACK_PRISMA_TEST_PG_URL ? "pgsql" : "sqlite";
}

async function seedPrisma(
  client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>,
) {
  for (const row of seedRows) {
    await client.prisma.order.create({ data: row });
  }
}

describe.skipIf(!canUsePrisma())("data-grid prisma integration", () => {
  const grid = createDataGrid(orderGridSchema);
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  function prismaListDelegate() {
    const order = client.prisma.order;
    return {
      findMany: (args: Parameters<typeof order.findMany>[0]) => order.findMany(args),
      count: (args?: Parameters<typeof order.count>[0]) => order.count(args),
    };
  }

  it("filters eq, wall between, decimal gte, and sorts", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [ORDERS_FRAGMENT] });
    await seedPrisma(client);
    const columns = columnsFromPrismaFields(
      { name: "", transactionDate: "", total: "" },
      orderGridSchema,
    );

    const eqResult = await executePrismaList({
      dialect: prismaListDialect(),
      delegate: prismaListDelegate(),
      tableName: "orders",
      dbColumnForField: (f) => DB_COLUMNS[f] ?? f,
      columns,
      prisma: client.prisma,
      query: grid.fromSearch({
        mode: "advanced",
        filters: { type: "clause", field: "name", op: "eq", value: "Beta" },
        sorts: [{ field: "name", dir: "asc" }],
        page: { mode: "offset", page: 1, pageSize: 10 },
      }),
      schema: orderGridSchema,
    });
    expect(eqResult.items).toHaveLength(1);
    expect(eqResult.items[0]?.name).toBe("Beta");

    const betweenResult = await executePrismaList({
      dialect: prismaListDialect(),
      delegate: prismaListDelegate(),
      tableName: "orders",
      dbColumnForField: (f) => DB_COLUMNS[f] ?? f,
      columns,
      prisma: client.prisma,
      query: grid.fromSearch({
        mode: "advanced",
        filters: {
          type: "clause",
          field: "transactionDate",
          op: "between",
          value: ["2026-01-01", "2026-01-31"],
        },
        sorts: [{ field: "transactionDate", dir: "asc" }],
        page: { mode: "offset", page: 1, pageSize: 10 },
      }),
      schema: orderGridSchema,
    });
    expect(betweenResult.items.map((r) => r.name)).toEqual(["Alpha", "Delta"]);

    const gteResult = await executePrismaList({
      dialect: prismaListDialect(),
      delegate: prismaListDelegate(),
      tableName: "orders",
      dbColumnForField: (f) => DB_COLUMNS[f] ?? f,
      columns,
      prisma: client.prisma,
      query: grid.fromSearch({
        mode: "advanced",
        filters: {
          type: "clause",
          field: "total",
          op: "gte",
          value: "250.50",
        },
        sorts: [{ field: "total", dir: "desc" }],
        page: { mode: "offset", page: 1, pageSize: 10 },
      }),
      schema: orderGridSchema,
    });
    expect(gteResult.items.map((r) => r.total)).toEqual(["500.00", "250.50"]);
  });

  it("returns cursor page envelope with inferred hasNext", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [ORDERS_FRAGMENT] });
    await seedPrisma(client);
    const columns = columnsFromPrismaFields(
      { name: "", transactionDate: "", total: "" },
      orderGridSchema,
    );

    const result = await executePrismaList({
      dialect: prismaListDialect(),
      delegate: prismaListDelegate(),
      tableName: "orders",
      dbColumnForField: (f) => DB_COLUMNS[f] ?? f,
      columns,
      prisma: client.prisma,
      query: grid.fromSearch({
        mode: "advanced",
        sorts: [{ field: "name", dir: "asc" }],
        page: { mode: "cursor", cursor: null, limit: 2 },
      }),
      schema: orderGridSchema,
    });
    expect(result.items).toHaveLength(2);
    expect(result.pageInfo.mode).toBe("cursor");
    expect(result.pageInfo.hasNext).toBe(true);
    expect(result.pageInfo.limit).toBe(2);
  });

  describe.skipIf(!canUseBetterSqlite() || !!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma parity",
    () => {
    it("matches Drizzle list results on the same sqlite file", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "grid-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const dbHandle = createTestSqliteDb(dbFile);
      execSql(dbHandle.sqlite, [
        `CREATE TABLE orders (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          transaction_date TEXT NOT NULL,
          total TEXT NOT NULL
        )`,
      ]);
      for (const row of seedRows) {
        dbHandle.sqlite
          .prepare(
            `INSERT INTO orders (id, name, transaction_date, total) VALUES (?, ?, ?, ?)`,
          )
          .run(row.id, row.name, row.transactionDate, row.total);
      }

      const query = grid.fromSearch({
        mode: "advanced",
        filters: {
          type: "clause",
          field: "total",
          op: "gte",
          value: "100.00",
        },
        sorts: [{ field: "total", dir: "asc" }],
        page: { mode: "offset", page: 1, pageSize: 10 },
      });

      const drizzleResult = await executeDrizzleList({
        dialect: "sqlite",
        db: dbHandle.db,
        source: orders,
        columns: columnsFromSource(orders, orderGridSchema),
        query,
        schema: orderGridSchema,
      });

      dbHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [ORDERS_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });

      const columns = columnsFromPrismaFields(
        { name: "", transactionDate: "", total: "" },
        orderGridSchema,
      );
      const prismaResult = await executePrismaList({
        dialect: "sqlite",
        delegate: {
          findMany: (args) => client.prisma.order.findMany(args),
          count: (args) => client.prisma.order.count(args),
        },
        tableName: "orders",
        dbColumnForField: (f) => DB_COLUMNS[f] ?? f,
        columns,
        prisma: client.prisma,
        query,
        schema: orderGridSchema,
      });

      expect(prismaResult.items.map((r) => r.total)).toEqual(
        drizzleResult.items.map((r) => r.total),
      );
    });
  });
});