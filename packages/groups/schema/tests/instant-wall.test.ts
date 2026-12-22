import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { canUsePrisma } from "@internal/test-harness";
import { pgTable, text as pgText } from "drizzle-orm/pg-core";
import { sqliteTable, text as sqliteText } from "drizzle-orm/sqlite-core";
import {
  SchemaDefinitionError,
  SchemaDefinitionErrorCode,
  defineTable,
  describeTable,
  id,
  instant,
  normalizeTable,
  text,
  wall,
} from "../src/db/index.js";
import { drizzleDdl, generateDrizzleModule } from "../src/db/drizzle/index.js";
import { generatePrismaFragment } from "../src/db/prisma/index.js";
import { compareSqliteInterop } from "../src/db/parity/compare-sqlite.js";
import { comparePostgresSchemas } from "../src/db/parity/compare-postgres.js";

const here = dirname(fileURLToPath(import.meta.url));
const tmpRoot = join(here, ".tmp");
const pgUrl = process.env.ERISTACK_PRISMA_TEST_PG_URL;

type TimestampHelpers = {
  instantField: (
    dialect: "pgsql" | "sqlite",
    logicalName: string,
    options?: { timezoneColumn?: string },
  ) => { columns: Record<string, unknown> };
  wallField: (
    dialect: "pgsql" | "sqlite",
    logicalName: string,
    options?: { timezoneColumn?: string },
  ) => { columns: Record<string, unknown> };
};

async function loadTimestampHelpers(): Promise<TimestampHelpers> {
  const href = pathToFileURL(
    join(here, "../../primitives/src/timestamp/drizzle/index.ts"),
  ).href;
  return (await import(href)) as TimestampHelpers;
}

type DrizzleCol = { notNull: () => DrizzleCol };

function requiredCols(columns: Record<string, unknown>): Record<string, DrizzleCol> {
  const out: Record<string, DrizzleCol> = {};
  for (const [key, col] of Object.entries(columns)) {
    out[key] = (col as DrizzleCol).notNull();
  }
  return out;
}

function eventsTable(opts?: {
  nullable?: boolean;
  timezoneColumn?: string;
}) {
  const nullable = opts?.nullable === true;
  const instantOpts = opts?.timezoneColumn !== undefined ? { timezoneColumn: opts.timezoneColumn } : undefined;
  return defineTable({
    name: "schema_instant_wall_events",
    columns: {
      id: text({ maxLength: 64 }).primaryKey(),
      posted: nullable ? instant("posted", instantOpts).nullable() : instant("posted", instantOpts),
      opened: nullable ? wall("opened", instantOpts).nullable() : wall("opened", instantOpts),
    },
  });
}

async function generatedDdl(
  ir: ReturnType<typeof normalizeTable>,
  dialect: "pgsql" | "sqlite",
): Promise<string> {
  const code = generateDrizzleModule([ir], { dialects: [dialect] });
  await mkdir(tmpRoot, { recursive: true });
  const modPath = join(tmpRoot, `instant-wall-${dialect}-${ir.name}-${Date.now()}.ts`);
  await writeFile(modPath, code, "utf8");
  const mod = (await import(`${pathToFileURL(modPath).href}?t=${Date.now()}`)) as Record<
    string,
    () => unknown
  >;
  const factory =
    dialect === "pgsql" ? mod.createPgsqlSchemaInstantWallEventsTable : mod.createSqliteSchemaInstantWallEventsTable;
  return drizzleDdl({ events: factory!() }, dialect);
}

async function helperSqliteTable(opts: {
  nullable: boolean;
  postedZone?: string;
  openedZone?: string;
}) {
  const { instantField, wallField } = await loadTimestampHelpers();
  const posted = instantField(
    "sqlite",
    "posted",
    opts.postedZone !== undefined ? { timezoneColumn: opts.postedZone } : undefined,
  );
  const opened = wallField(
    "sqlite",
    "opened",
    opts.openedZone !== undefined ? { timezoneColumn: opts.openedZone } : undefined,
  );
  return sqliteTable("schema_instant_wall_events", {
    id: sqliteText("id").notNull().primaryKey(),
    ...(opts.nullable ? posted.columns : requiredCols(posted.columns)),
    ...(opts.nullable ? opened.columns : requiredCols(opened.columns)),
  });
}

async function helperPgsqlTable(opts: {
  nullable: boolean;
  postedZone?: string;
  openedZone?: string;
}) {
  const { instantField, wallField } = await loadTimestampHelpers();
  const posted = instantField(
    "pgsql",
    "posted",
    opts.postedZone !== undefined ? { timezoneColumn: opts.postedZone } : undefined,
  );
  const opened = wallField(
    "pgsql",
    "opened",
    opts.openedZone !== undefined ? { timezoneColumn: opts.openedZone } : undefined,
  );
  return pgTable("schema_instant_wall_events", {
    id: pgText("id").notNull().primaryKey(),
    ...(opts.nullable ? posted.columns : requiredCols(posted.columns)),
    ...(opts.nullable ? opened.columns : requiredCols(opened.columns)),
  });
}

describe("instant() / wall() IR expansion", () => {
  it("expands to helper column names and records origin", () => {
    const ir = normalizeTable(eventsTable());
    expect(ir.columns.map((c) => [c.propertyName, c.sqlName, c.kind, c.nullable])).toEqual([
      ["id", "id", "text", false],
      ["postedAt", "posted_at", "timestamp", false],
      ["postedTimezone", "posted_timezone", "text", false],
      ["openedLocal", "opened_local", "text", false],
      ["openedTimezone", "opened_timezone", "text", false],
    ]);
    expect(ir.columns[1]).toMatchObject({
      mode: "iso",
      mysqlFsp: 3,
      origin: { kind: "instant", logicalName: "posted" },
    });
    expect(ir.columns[2]).toMatchObject({
      maxLength: 64,
      varchar: true,
      origin: { kind: "instant", logicalName: "posted" },
    });
    expect(ir.columns[3]).toMatchObject({
      maxLength: 64,
      origin: { kind: "wall", logicalName: "opened" },
    });
    expect(ir.columns[3]?.varchar).toBeUndefined();
    expect(ir.columns[4]).toMatchObject({
      maxLength: 64,
      varchar: true,
      origin: { kind: "wall", logicalName: "opened" },
    });
  });

  it("nullable applies to both expanded columns", () => {
    const ir = normalizeTable(eventsTable({ nullable: true }));
    expect(ir.columns.filter((c) => c.origin).every((c) => c.nullable)).toBe(true);
  });

  it("timezoneColumn override matches helper naming", () => {
    const ir = normalizeTable(
      defineTable({
        name: "schema_instant_wall_events",
        columns: {
          id: text({ maxLength: 64 }).primaryKey(),
          posted: instant("posted", { timezoneColumn: "postedZone" }),
          opened: wall("opened", { timezoneColumn: "opened_zone" }),
        },
      }),
    );
    expect(ir.columns.map((c) => [c.propertyName, c.sqlName])).toEqual([
      ["id", "id"],
      ["postedAt", "posted_at"],
      ["postedZone", "posted_zone"],
      ["openedLocal", "opened_local"],
      ["openedZone", "opened_zone"],
    ]);
  });

  it("describe shows origin", () => {
    const textOut = describeTable(normalizeTable(eventsTable()));
    expect(textOut).toContain("from instant(posted)");
    expect(textOut).toContain("from wall(opened)");
    expect(textOut).toContain("postedAt:");
    expect(textOut).toContain("openedLocal:");
  });

  it("duplicate expanded names throw COLUMN_GROUP_DUPLICATE_COLUMN", () => {
    try {
      normalizeTable(
        defineTable({
          name: "t",
          columns: {
            id: id().primaryKey(),
            posted: instant("posted"),
            postedAt: text({ maxLength: 64 }),
          },
        }),
      );
      expect.fail("expected throw");
    } catch (e) {
      expect(e).toBeInstanceOf(SchemaDefinitionError);
      expect((e as SchemaDefinitionError).code).toBe(
        SchemaDefinitionErrorCode.COLUMN_GROUP_DUPLICATE_COLUMN,
      );
    }
  });
});

describe("instant() / wall() golden DDL vs primitives helpers", () => {
  it("sqlite notNull default matches instantField/wallField", async () => {
    const ir = normalizeTable(eventsTable());
    const generated = await generatedDdl(ir, "sqlite");
    const helper = await drizzleDdl({ events: await helperSqliteTable({ nullable: false }) }, "sqlite");
    expect(generated).toBe(helper);
  });

  it("sqlite nullable matches helper columns without notNull", async () => {
    const ir = normalizeTable(eventsTable({ nullable: true }));
    const generated = await generatedDdl(ir, "sqlite");
    const helper = await drizzleDdl({ events: await helperSqliteTable({ nullable: true }) }, "sqlite");
    expect(generated).toBe(helper);
  });

  it("sqlite timezoneColumn override matches helper", async () => {
    const ir = normalizeTable(
      defineTable({
        name: "schema_instant_wall_events",
        columns: {
          id: text({ maxLength: 64 }).primaryKey(),
          posted: instant("posted", { timezoneColumn: "postedZone" }),
          opened: wall("opened", { timezoneColumn: "openedZone" }),
        },
      }),
    );
    const generated = await generatedDdl(ir, "sqlite");
    const helper = await drizzleDdl(
      {
        events: await helperSqliteTable({
          nullable: false,
          postedZone: "postedZone",
          openedZone: "openedZone",
        }),
      },
      "sqlite",
    );
    expect(generated).toBe(helper);
  });

  it.skipIf(!pgUrl)("pgsql notNull default matches instantField/wallField", async () => {
    const ir = normalizeTable(eventsTable());
    const generated = await generatedDdl(ir, "pgsql");
    const helper = await drizzleDdl({ events: await helperPgsqlTable({ nullable: false }) }, "pgsql");
    expect(generated).toBe(helper);
  });

  it.skipIf(!pgUrl)("pgsql nullable matches helper columns without notNull", async () => {
    const ir = normalizeTable(eventsTable({ nullable: true }));
    const generated = await generatedDdl(ir, "pgsql");
    const helper = await drizzleDdl({ events: await helperPgsqlTable({ nullable: true }) }, "pgsql");
    expect(generated).toBe(helper);
  });

  it.skipIf(!pgUrl)("pgsql timezoneColumn override matches helper", async () => {
    const ir = normalizeTable(
      defineTable({
        name: "schema_instant_wall_events",
        columns: {
          id: text({ maxLength: 64 }).primaryKey(),
          posted: instant("posted", { timezoneColumn: "postedZone" }),
          opened: wall("opened", { timezoneColumn: "openedZone" }),
        },
      }),
    );
    const generated = await generatedDdl(ir, "pgsql");
    const helper = await drizzleDdl(
      {
        events: await helperPgsqlTable({
          nullable: false,
          postedZone: "postedZone",
          openedZone: "openedZone",
        }),
      },
      "pgsql",
    );
    expect(generated).toBe(helper);
  });
});

describe("instant() / wall() prisma fragments", () => {
  it("emits expanded columns for postgresql and sqlite", () => {
    const ir = normalizeTable(eventsTable());
    const pg = generatePrismaFragment([ir], { provider: "postgresql" });
    const sqlite = generatePrismaFragment([ir], { provider: "sqlite" });
    expect(pg).toContain('postedAt DateTime @map("posted_at") @db.Timestamptz(6)');
    expect(pg).toContain('postedTimezone String @map("posted_timezone") @db.VarChar(64)');
    expect(pg).toContain('openedLocal String @map("opened_local")');
    expect(pg).toContain('openedTimezone String @map("opened_timezone") @db.VarChar(64)');
    expect(sqlite).toContain('postedAt String @map("posted_at")');
    expect(sqlite).toContain('postedTimezone String @map("posted_timezone")');
    expect(sqlite).toContain('openedLocal String @map("opened_local")');
    expect(sqlite).toContain('openedTimezone String @map("opened_timezone")');
  });
});

describe("instant() / wall() parity", () => {
  it.skipIf(!canUsePrisma())(
    "sqlite drizzle/prisma interop",
    async () => {
      const ir = normalizeTable(eventsTable());
      const report = await compareSqliteInterop({ tables: [ir] });
      expect(report.differences).toEqual([]);
    },
    120_000,
  );

  it.skipIf(!pgUrl)(
    "postgres drizzle/prisma DDL",
    async () => {
      const ir = normalizeTable(eventsTable());
      const report = await comparePostgresSchemas({
        url: pgUrl!,
        tables: [ir],
      });
      expect(report.differences).toEqual([]);
    },
    120_000,
  );
});
