import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { DEFAULT_HEADER, drizzleDdl, generateDrizzleModule } from "../src/db/drizzle/index.js";
import type { TableIR, TableSetIR } from "../src/db/ir.js";
import { prefixAreaSets, resolveAreaIr } from "./coverage/manifest-areas.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixturesRoot = join(here, "fixtures/baseline");
const tmpRoot = join(here, ".tmp");
const genOpts = {
  idColumn: { module: "../stubs/entity-id-drizzle.js", name: "entityIdColumn" },
  moneyAmountColumn: { module: "../stubs/money-drizzle.js", name: "moneyAmountColumn" },
} as const;

type ManifestEntry = {
  package: string;
  area: string;
  dialect: "pgsql" | "mysql" | "sqlite";
  variant?: string;
};

const manifest = JSON.parse(
  await readFile(join(fixturesRoot, "manifest.json"), "utf8"),
) as ManifestEntry[];

const areaGroups = new Map<string, ManifestEntry[]>();
for (const entry of manifest) {
  const key = `${entry.package}/${entry.area}/${entry.variant ?? "default"}`;
  const list = areaGroups.get(key) ?? [];
  list.push(entry);
  areaGroups.set(key, list);
}

function fixtureRel(entry: ManifestEntry): string {
  const suffix = entry.variant === "prefix-demo" ? `.${entry.dialect}.prefix-demo.sql` : `.${entry.dialect}.sql`;
  return `${entry.package}/${entry.area}${suffix}`;
}

async function loadGenerated(entry: ManifestEntry, code: string): Promise<Record<string, unknown>> {
  await mkdir(tmpRoot, { recursive: true });
  const modPath = join(tmpRoot, `${entry.package}-${entry.area}-${entry.dialect}-${entry.variant ?? "default"}.ts`);
  await writeFile(modPath, code, "utf8");
  const mod = await import(`${pathToFileURL(modPath).href}?t=${Date.now()}`);
  const demo = entry.variant === "prefix-demo";
  const dialect = entry.dialect;

  if (entry.area === "jwt-auth") {
    const credFn = mod[`create${cap(dialect)}JwtAuthCredentialsTable`];
    const refreshFn = mod[`create${cap(dialect)}JwtAuthRefreshTokensTable`];
    const cred = demo ? credFn("app_demo_jwt_auth_credentials") : credFn();
    const refresh = demo ? refreshFn("app_demo_jwt_auth_refresh_tokens") : refreshFn();
    return { credentials: cred, refreshTokens: refresh };
  }
  if (entry.area === "doc-number") {
    const formatFn = mod[`create${cap(dialect)}DocNumberFormatsTable`];
    const seqFn = mod[`create${cap(dialect)}DocNumberSequencesTable`];
    const formats = demo ? formatFn("app_demo_doc_number_formats") : formatFn();
    const sequences = demo ? seqFn("app_demo_doc_number_sequences") : seqFn();
    return { formats, sequences };
  }

  const prefixMeta = prefixAreaSets[entry.area]!;
  const fn = mod[`create${cap(dialect)}${areaPascal(entry.area)}Tables`];
  const prefix = demo ? prefixMeta.demoPrefix : prefixMeta.defaultPrefix;
  return fn(prefix);
}

function cap(dialect: string): string {
  return dialect === "pgsql" ? "Pgsql" : dialect === "mysql" ? "Mysql" : "Sqlite";
}

function areaPascal(area: string): string {
  return area
    .split(/[-_]/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}

function inputForArea(area: string, demo: boolean): TableSetIR | TableIR[] {
  return resolveAreaIr(area, demo);
}

describe("generateDrizzleModule golden DDL", () => {
  it.each([...areaGroups.entries()])("DDL %s", async (_key, entries) => {
    const sample = entries[0]!;
    const input = inputForArea(sample.area, false);
    const onlyDialects = [...new Set(entries.map((e) => e.dialect))] as ("pgsql" | "mysql" | "sqlite")[];
    const code = generateDrizzleModule(input, { ...genOpts, dialects: onlyDialects });

    for (const entry of entries) {
      const expected = await readFile(join(fixturesRoot, fixtureRel(entry)), "utf8");
      const mod = await loadGenerated(entry, code);
      const sql = await drizzleDdl(mod, entry.dialect);
      expect(sql, `${entry.package}/${entry.area} ${entry.dialect} ${entry.variant ?? "default"}`).toBe(
        expected,
      );
    }
  });
});

describe("generateDrizzleModule meta", () => {
  it("is deterministic", () => {
    const input = resolveAreaIr("idempotency", false);
    const a = generateDrizzleModule(input, genOpts);
    const b = generateDrizzleModule(input, genOpts);
    expect(a).toBe(b);
  });

  it("includes header banner", () => {
    const input = resolveAreaIr("epoch", false);
    const code = generateDrizzleModule(input, { ...genOpts, header: DEFAULT_HEADER });
    expect(code.startsWith(DEFAULT_HEADER)).toBe(true);
  });
});