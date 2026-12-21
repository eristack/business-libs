import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { drizzleDdl, generateDrizzleModule } from "../src/db/drizzle/index.js";
import { defineTable, normalizeTableSet, id } from "../src/db/index.js";
import { resolveAreaIr } from "./manifests/manifest-areas.js";

const here = dirname(fileURLToPath(import.meta.url));
const tmpRoot = join(here, ".tmp");

const entityIdStub = {
  idColumn: { module: "../stubs/entity-id-drizzle.js", name: "entityIdColumn" },
} as const;

const miniSet = () =>
  normalizeTableSet({
    area: "demo",
    prefix: { param: "prefix", default: "demo" },
    tables: {
      rows: defineTable({
        name: "demo_rows",
        columns: { id: id().primaryKey() },
      }),
    },
  });

describe("default inline id column", () => {
  it("emits inline RFC 9562 UUID v7 helper and no extra package", () => {
    const out = generateDrizzleModule(miniSet(), { dialects: ["pgsql", "mysql", "sqlite"] });
    expect(out).not.toContain("@eristack/primitives");
    expect(out).not.toMatch(/import \{ entityIdColumn \}/);
    expect(out).toContain("function __eristackGenerateUuidV7");
    expect(out).toContain("globalThis.crypto.getRandomValues");
    expect(out).toContain("pgUuid(\"id\").$defaultFn(() => __eristackGenerateUuidV7())");
    expect(out).toContain('mysqlChar("id", { length: 36 }).$defaultFn(() => __eristackGenerateUuidV7())');
    expect(out).toContain('sqliteText("id").$defaultFn(() => __eristackGenerateUuidV7())');
    expect(out).toMatch(/uuid as pgUuid/);
    expect(out).toMatch(/char as mysqlChar/);
  });

  it.each(["pgsql", "mysql", "sqlite"] as const)(
    "DDL matches entityIdColumn baseline for %s",
    async (dialect) => {
      const input = resolveAreaIr("outbox", false);
      const withStub = generateDrizzleModule(input, { ...entityIdStub, dialects: [dialect] });
      const inline = generateDrizzleModule(input, { dialects: [dialect] });
      await mkdir(tmpRoot, { recursive: true });
      const load = async (code: string, tag: string) => {
        const modPath = join(tmpRoot, `default-id-${dialect}-${tag}.ts`);
        await writeFile(modPath, code, "utf8");
        const mod = await import(`${pathToFileURL(modPath).href}?t=${Date.now()}`);
        const cap = dialect === "pgsql" ? "Pgsql" : dialect === "mysql" ? "Mysql" : "Sqlite";
        return mod[`create${cap}OutboxTables`]("outbox");
      };
      const stubTables = { messages: await load(withStub, "stub") };
      const inlineTables = { messages: await load(inline, "inline") };
      const stubSql = await drizzleDdl(stubTables, dialect);
      const inlineSql = await drizzleDdl(inlineTables, dialect);
      expect(inlineSql).toBe(stubSql);
    },
  );
});