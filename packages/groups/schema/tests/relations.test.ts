import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { canUsePrisma } from "@internal/test-harness";
import { describe, expect, it } from "vitest";
import { drizzleDdl, generateDrizzleModule } from "../src/db/drizzle/index.js";
import {
  defineTable,
  defineTableSet,
  id,
  int,
  normalizeTable,
  normalizeTableSet,
  resolveRelations,
  text,
  type TableSetIR,
} from "../src/db/index.js";
import {
  buildPrismaRelationContext,
  generatePrismaFragment,
} from "../src/db/prisma/index.js";
import { diffTableMetadata } from "../src/db/parity/metadata.js";
import { compareSqliteInterop } from "../src/db/parity/compare-sqlite.js";
import { comparePostgresSchemas } from "../src/db/parity/compare-postgres.js";
import { composeAndValidateFragment } from "./prisma/helpers.js";
import { erp, platform } from "./fixtures/relations/definitions.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtures = join(here, "fixtures/relations");
const tmpRoot = join(here, ".tmp");
const update = process.env.UPDATE_RELATION_FIXTURES === "1";

const sets = resolveRelations([normalizeTableSet(platform), normalizeTableSet(erp)]);
const [platformIr, erpIr] = sets as [TableSetIR, TableSetIR];

async function expectFixture(file: string, actual: string): Promise<void> {
  const path = join(fixtures, file);
  if (update || !existsSync(path)) await writeFile(path, actual, "utf8");
  expect(actual).toBe(await readFile(path, "utf8"));
}

describe("relation resolution", () => {
  it("fills Drizzle-default constraint names and keeps area only for cross-set targets", () => {
    const jobs = erpIr.tables.jobs!;
    expect(jobs.foreignKeys!.map((f) => [f.name, f.references.area ?? null, f.onDelete ?? null])).toEqual([
      ["jobs_partner_id_partners_id_fk", null, "cascade"],
      ["jobs_parent_job_id_jobs_id_fk", null, "set null"],
      ["jobs_created_by_users_id_fk", "platform", null],
    ]);
    expect(erpIr.tables.jobLineNotes!.foreignKeys![0]).toMatchObject({
      name: "job_line_notes_line_fk",
      explicitName: true,
      onUpdate: "restrict",
    });
  });

  it("leaves FK-free tables and sets untouched", () => {
    expect(platformIr.tables.users!.foreignKeys).toBeUndefined();
    expect("foreignKeys" in platformIr.tables.users!).toBe(false);
  });
});

describe("drizzle generator", () => {
  it("is deterministic", () => {
    const opts = { dialects: ["pgsql", "sqlite"] as const };
    expect(generateDrizzleModule(erpIr, opts)).toBe(generateDrizzleModule(erpIr, opts));
  });

  it.each(["pgsql", "sqlite"] as const)("emits DDL equal to the reference (%s)", async (dialect) => {
    await mkdir(tmpRoot, { recursive: true });
    const load = async (name: string, set: TableSetIR): Promise<Record<string, unknown>> => {
      const file = join(tmpRoot, `relations-${name}-${dialect}.ts`);
      await writeFile(file, generateDrizzleModule(set, { dialects: [dialect] }), "utf8");
      return import(`${pathToFileURL(file).href}?t=${Date.now()}`);
    };
    const label = dialect === "pgsql" ? "Pgsql" : "Sqlite";
    const platformMod = await load("platform", platformIr);
    const erpMod = await load("erp", erpIr);
    const platformTables = (platformMod[`create${label}PlatformTables`] as () => Record<string, unknown>)();
    const erpTables = (
      erpMod[`create${label}ErpTables`] as (refs: unknown) => Record<string, unknown>
    )({ platform: platformTables });
    const ddl = await drizzleDdl({ ...platformTables, ...erpTables }, dialect);
    await expectFixture(`erp.${dialect}.sql`, ddl);
  });

  it("generated modules type-check under strict, including cross-set refs and self-references", async () => {
    const dir = join(tmpRoot, "typecheck");
    await mkdir(dir, { recursive: true });
    const gen = { dialects: ["pgsql", "sqlite"] as const, idColumn: { module: "../../stubs/entity-id-drizzle.js", name: "entityIdColumn" } };
    await writeFile(join(dir, "platform.ts"), generateDrizzleModule(platformIr, gen), "utf8");
    await writeFile(join(dir, "erp.ts"), generateDrizzleModule(erpIr, gen), "utf8");
    await writeFile(
      join(dir, "use.ts"),
      `import { createPgsqlErpTables } from "./erp.js";
import { createPgsqlPlatformTables } from "./platform.js";
import { createSqliteErpTables } from "./erp.js";
import { createSqlitePlatformTables } from "./platform.js";
export const pg = createPgsqlErpTables({ platform: createPgsqlPlatformTables() });
export const lite = createSqliteErpTables({ platform: createSqlitePlatformTables() });
export const parent = pg.jobs.parentJobId;
// @ts-expect-error refs must come from the same dialect
createPgsqlErpTables({ platform: createSqlitePlatformTables() });
// @ts-expect-error refs are required for a set with cross-set foreign keys
createPgsqlErpTables();
`,
      "utf8",
    );
    await writeFile(
      join(dir, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          noUncheckedIndexedAccess: true,
          noEmit: true,
          skipLibCheck: true,
          target: "ES2022",
          module: "ESNext",
          moduleResolution: "Bundler",
          types: [],
        },
        files: ["platform.ts", "erp.ts", "use.ts"],
      }),
      "utf8",
    );
    const tsc = join(here, "../node_modules/.bin/tsc");
    const result = spawnSync(tsc, ["-p", join(dir, "tsconfig.json")], { encoding: "utf8" });
    expect(result.stdout + result.stderr).toBe("");
  }, 120_000);

  it("refuses MySQL for partial and expression indexes instead of emitting invalid DDL", () => {
    expect(() => generateDrizzleModule(erpIr, { dialects: ["mysql"] })).toThrowError(
      expect.objectContaining({ code: "MYSQL_EXPRESSION_INDEX_UNSUPPORTED" }),
    );
    const partialOnly = resolveRelations([
      normalizeTableSet(
        defineTableSet({
          area: "m",
          fixedNames: true,
          tables: {
            t: defineTable({
              name: "t",
              columns: { id: id().primaryKey(), a: text({ maxLength: 8 }).nullable() },
              indexes: [{ name: "t_open_idx", columns: ["id"], where: "{a} is null" }],
            }),
          },
        }),
      ),
    ])[0]!;
    expect(() => generateDrizzleModule(partialOnly, { dialects: ["mysql"] })).toThrowError(
      expect.objectContaining({ code: "MYSQL_PARTIAL_INDEX_UNSUPPORTED" }),
    );
  });
});

describe("prisma generator", () => {
  const relations = buildPrismaRelationContext(sets.map((set) => ({ set })));

  it.each(["postgresql", "sqlite"] as const)("emits relations and validates (%s)", async (provider) => {
    const platformFragment = generatePrismaFragment(platformIr, { provider, relations });
    const erpFragment = generatePrismaFragment(erpIr, { provider, relations });
    expect(generatePrismaFragment(erpIr, { provider, relations })).toBe(erpFragment);
    await expectFixture(`erp.${provider}.prisma`, `${platformFragment}\n${erpFragment}`);
    if (canUsePrisma()) {
      composeAndValidateFragment(
        `${platformFragment}\n${erpFragment}`,
        provider,
        provider === "sqlite" ? "file:./validate-placeholder.sqlite" : "postgresql://localhost:5432/placeholder",
      );
    }
  }, 60_000);

  it("names relations when two foreign keys join the same models, and for self-relations", () => {
    const fragment = generatePrismaFragment(erpIr, { provider: "postgresql", relations });
    expect(fragment).toContain('@relation("job_legs_origin_port_id_ports_id_fk"');
    expect(fragment).toContain('@relation("job_legs_destination_port_id_ports_id_fk"');
    expect(fragment).toContain('@relation("jobs_parent_job_id_jobs_id_fk"');
    expect(fragment).toMatch(/jobs EristackErpJobs\[\] @relation\("jobs_parent_job_id_jobs_id_fk"\)/);
  });
});

describe("validation", () => {
  const set = (tables: Record<string, ReturnType<typeof defineTable>>): TableSetIR =>
    normalizeTableSet(defineTableSet({ area: "t", fixedNames: true, tables }));
  const parent = defineTable({
    name: "parents",
    columns: { id: id().primaryKey(), code: text({ maxLength: 8 }), n: int() },
  });
  const code = (fn: () => unknown): string => {
    try {
      fn();
    } catch (e) {
      return (e as { code?: string }).code ?? String(e);
    }
    return "no error";
  };

  it("rejects unknown table / column", () => {
    const child = (ref: string) =>
      defineTable({ name: "kids", columns: { id: id().primaryKey(), pid: id().references(ref) } });
    expect(code(() => set({ parent, child: child("nope.id") }))).toBe("UNKNOWN_REFERENCE_TABLE");
    expect(code(() => set({ parent, child: child("parent.nope") }))).toBe("UNKNOWN_REFERENCE_COLUMN");
    expect(code(() => set({ parent, child: child("bad") }))).toBe("INVALID_REFERENCE");
  });

  it("rejects type mismatch and non-unique targets", () => {
    const mismatch = defineTable({
      name: "kids",
      columns: { id: id().primaryKey(), pid: int().references("parent.id") },
    });
    expect(code(() => set({ parent, mismatch }))).toBe("REFERENCE_TYPE_MISMATCH");
    const nonUnique = defineTable({
      name: "kids",
      columns: { id: id().primaryKey(), pcode: text({ maxLength: 8 }).references("parent.code") },
    });
    expect(code(() => set({ parent, nonUnique }))).toBe("REFERENCE_TARGET_NOT_UNIQUE");
  });

  it("rejects set null on a non-nullable column and bad actions", () => {
    const setNull = defineTable({
      name: "kids",
      columns: { id: id().primaryKey(), pid: id().references("parent.id", { onDelete: "set null" }) },
    });
    expect(code(() => set({ parent, setNull }))).toBe("SET_NULL_ON_NON_NULLABLE");
    const bad = defineTable({
      name: "kids",
      columns: {
        id: id().primaryKey(),
        pid: id().references("parent.id", { onDelete: "explode" as never }),
      },
    });
    expect(code(() => set({ parent, bad }))).toBe("INVALID_REFERENTIAL_ACTION");
  });

  it("rejects duplicate constraint names and column count mismatch", () => {
    const dup = defineTable({
      name: "kids",
      columns: { id: id().primaryKey(), a: id(), b: id() },
      foreignKeys: [
        { name: "x", columns: ["a"], references: { table: "parent", columns: ["id"] } },
        { name: "x", columns: ["b"], references: { table: "parent", columns: ["id"] } },
      ],
    });
    expect(code(() => set({ parent, dup }))).toBe("DUPLICATE_CONSTRAINT_NAME");
    expect(
      code(() =>
        normalizeTable(
          defineTable({
            name: "kids",
            columns: { id: id().primaryKey(), a: id() },
            foreignKeys: [{ columns: ["a"], references: { table: "parent", columns: ["id", "n"] } }],
          }),
        ),
      ),
    ).toBe("REFERENCE_COLUMN_COUNT_MISMATCH");
  });

  it("rejects cross-set references between non-fixed sets and set cycles", () => {
    const lib = normalizeTableSet(
      defineTableSet({
        area: "lib",
        prefix: { param: "prefix", default: "lib" },
        tables: { a: defineTable({ name: "{prefix}_a", columns: { id: id().primaryKey() } }) },
      }),
    );
    const app = normalizeTableSet(
      defineTableSet({
        area: "app",
        fixedNames: true,
        tables: {
          b: defineTable({ name: "b", columns: { id: id().primaryKey(), aid: id().references("lib.a.id") } }),
        },
      }),
    );
    expect(code(() => resolveRelations([lib, app]))).toBe("CROSS_SET_REFERENCE_UNSUPPORTED");
    const mk = (area: string, other: string) =>
      normalizeTableSet(
        defineTableSet({
          area,
          fixedNames: true,
          tables: {
            t: defineTable({
              name: `${area}_t`,
              columns: { id: id().primaryKey(), o: id().nullable().references(`${other}.t.id`) },
            }),
          },
        }),
      );
    expect(code(() => resolveRelations([mk("x", "y"), mk("y", "x")]))).toBe("CIRCULAR_SET_REFERENCE");
  });
});

describe("parity", () => {
  const url = process.env.ERISTACK_PRISMA_TEST_PG_URL;

  it("reports a foreign key whose on-delete differs between the two ORMs", () => {
    const side = (def: string) => ({
      columns: [],
      pk: [],
      indexes: [],
      foreignKeys: [{ name: "jobs_partner_id_partners_id_fk", definition: def }],
    });
    const diffs = diffTableMetadata(
      "jobs",
      side("FOREIGN KEY (partner_id) REFERENCES partners(id) ON UPDATE CASCADE ON DELETE RESTRICT"),
      side("FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE"),
    );
    expect(diffs.map((d) => d.split(":")[1])).toEqual([" foreign key only/different in Prisma", " foreign key only/different in Drizzle"]);
  });

  it.skipIf(!canUsePrisma())(
    "Prisma and Drizzle agree on SQLite columns and foreign keys",
    async () => {
      const report = await compareSqliteInterop({
        tables: erpIr,
        siblings: [{ set: platformIr }],
        packageRoot: join(here, ".."),
      });
      expect(report.differences).toEqual([]);
      expect(report.checkedTables.length).toBe(Object.keys(erpIr.tables).length);
    },
    300_000,
  );

  it.skipIf(url === undefined || !canUsePrisma())(
    "Prisma and Drizzle migrate to the same constraints and indexes on Postgres",
    async () => {
      const report = await comparePostgresSchemas({
        url: url!,
        tables: erpIr,
        siblings: [{ set: platformIr }],
        packageRoot: join(here, ".."),
      });
      expect(report.differences).toEqual([]);
      expect([...report.checkedTables].sort()).toEqual(Object.values(erpIr.tables).map((t) => t.name).sort());
      expect(report.notes.some((n) => n.includes("ports_code_lower_idx"))).toBe(true);
    },
    120_000,
  );
});
