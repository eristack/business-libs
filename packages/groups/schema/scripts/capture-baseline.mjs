#!/usr/bin/env node
/**
 * Golden DDL baseline oracles for Drizzle table factories (pre-@eristack/schema migration).
 * Run from repo root: node packages/groups/schema/scripts/capture-baseline.mjs [--write|--check]
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../../..");
const FIXTURES_ROOT = path.join(
  REPO_ROOT,
  "packages/groups/schema/tests/fixtures/baseline",
);
const DRIZZLE_KIT_API = path.join(
  REPO_ROOT,
  "packages/groups/schema/node_modules/drizzle-kit/api.js",
);

const {
  generateDrizzleJson,
  generateMigration,
  generateMySQLDrizzleJson,
  generateMySQLMigration,
  generateSQLiteDrizzleJson,
  generateSQLiteMigration,
} = await import(DRIZZLE_KIT_API);

const DIALECTS = ["pgsql", "mysql", "sqlite"];
const PREFIX_DEMO = "app_demo";
const JWT_DEMO_REFRESH_TABLE = "app_demo_jwt_auth_refresh_tokens";
const JWT_DEMO_CREDENTIALS_TABLE = "app_demo_jwt_auth_credentials";
const DOC_DEMO_FORMAT_TABLE = "app_demo_doc_number_formats";
const DOC_DEMO_SEQUENCE_TABLE = "app_demo_doc_number_sequences";

/** @type {Array<{
 *   package: string;
 *   area: string;
 *   importPath: string;
 *   factoryNames: string[];
 *   dialects?: string[];
 *   buildTables: (dialect: string, opts: { prefix?: string; tableName?: string }) => Record<string, unknown>;
 * }>} */
const AREAS = [
  {
    package: "runtime",
    area: "epoch",
    importPath: "@eristack/runtime/epoch/drizzle",
    factoryNames: ["createEpochTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createEpochTables } = await import("@eristack/runtime/epoch/drizzle");
      return createEpochTables(dialect, prefix);
    },
  },
  {
    package: "runtime",
    area: "idempotency",
    importPath: "@eristack/runtime/idempotency/drizzle",
    factoryNames: ["createIdempotencyTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createIdempotencyTables } = await import(
        "@eristack/runtime/idempotency/drizzle"
      );
      return createIdempotencyTables(dialect, prefix);
    },
  },
  {
    package: "runtime",
    area: "outbox",
    importPath: "@eristack/runtime/outbox/drizzle",
    factoryNames: ["createOutboxTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createOutboxTables } = await import("@eristack/runtime/outbox/drizzle");
      return createOutboxTables(dialect, prefix);
    },
  },
  {
    package: "runtime",
    area: "store",
    importPath: "@eristack/runtime/store/drizzle",
    factoryNames: ["createBackseatDocumentTables"],
    dialects: ["pgsql", "sqlite"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createBackseatDocumentTables } = await import(
        "@eristack/runtime/store/drizzle"
      );
      return createBackseatDocumentTables(dialect, prefix);
    },
  },
  {
    package: "messaging",
    area: "comms",
    importPath: "@eristack/messaging/comms/drizzle",
    factoryNames: ["createCommsTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createCommsTables } = await import("@eristack/messaging/comms/drizzle");
      return createCommsTables(dialect, prefix);
    },
  },
  {
    package: "payments",
    area: "payment-manager",
    importPath: "@eristack/payments/payment-manager/drizzle",
    factoryNames: ["createPaymentManagerTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createPaymentManagerTables } = await import(
        "@eristack/payments/payment-manager/drizzle"
      );
      return createPaymentManagerTables(dialect, prefix);
    },
  },
  {
    package: "files",
    area: "file-manager",
    importPath: "@eristack/files/file-manager/drizzle",
    factoryNames: ["createFileManagerTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createFileManagerTables } = await import(
        "@eristack/files/file-manager/drizzle"
      );
      return createFileManagerTables(dialect, prefix);
    },
  },
  {
    package: "access",
    area: "jwt-auth",
    importPath: "@eristack/access/jwt-auth/drizzle",
    factoryNames: ["createRefreshTokenTable", "createCredentialsTable"],
    buildTables: async (dialect, { demoTableNames } = {}) => {
      const { createRefreshTokenTable, createCredentialsTable } = await import(
        "@eristack/access/jwt-auth/drizzle"
      );
      return {
        refreshTokens: createRefreshTokenTable(
          dialect,
          demoTableNames?.refresh,
        ),
        credentials: createCredentialsTable(
          dialect,
          demoTableNames?.credentials,
        ),
      };
    },
    usesTableName: true,
  },
  {
    package: "access",
    area: "oauth",
    importPath: "@eristack/access/oauth/drizzle",
    factoryNames: ["createOAuthTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createOAuthTables } = await import("@eristack/access/oauth/drizzle");
      return createOAuthTables(dialect, prefix);
    },
  },
  {
    package: "access",
    area: "rbac",
    importPath: "@eristack/access/rbac/drizzle",
    factoryNames: ["createRbacTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createRbacTables } = await import("@eristack/access/rbac/drizzle");
      return createRbacTables(dialect, prefix);
    },
  },
  {
    package: "business",
    area: "doc-number",
    importPath: "@eristack/business/doc-number/drizzle",
    factoryNames: ["createDocNumberFormatTable", "createDocNumberSequenceTable"],
    buildTables: async (dialect, { demoTableNames } = {}) => {
      const { createDocNumberFormatTable, createDocNumberSequenceTable } =
        await import("@eristack/business/doc-number/drizzle");
      return {
        formats: createDocNumberFormatTable(dialect, demoTableNames?.format),
        sequences: createDocNumberSequenceTable(
          dialect,
          demoTableNames?.sequence,
        ),
      };
    },
    usesTableName: true,
  },
  {
    package: "business",
    area: "hash-chained-ledger",
    importPath: "@eristack/business/hash-chained-ledger/drizzle",
    factoryNames: ["createHashChainedLedgerTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createHashChainedLedgerTables } = await import(
        "@eristack/business/hash-chained-ledger/drizzle"
      );
      return createHashChainedLedgerTables(dialect, prefix);
    },
  },
  {
    package: "business",
    area: "qups-profile",
    importPath: "@eristack/business/qups/drizzle",
    factoryNames: ["createQupsProfileTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createQupsProfileTables } = await import(
        "@eristack/business/qups/drizzle"
      );
      return createQupsProfileTables(dialect, prefix);
    },
  },
  {
    package: "business",
    area: "qups-line-side",
    importPath: "@eristack/business/qups/drizzle",
    factoryNames: ["createQupsLineSideTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createQupsLineSideTables } = await import(
        "@eristack/business/qups/drizzle"
      );
      return createQupsLineSideTables(dialect, prefix);
    },
  },
  {
    package: "business",
    area: "valuations",
    importPath: "@eristack/business/valuations/drizzle",
    factoryNames: ["createValuationLayerTables"],
    buildTables: async (dialect, { prefix } = {}) => {
      const { createValuationLayerTables } = await import(
        "@eristack/business/valuations/drizzle"
      );
      return { costLayers: createValuationLayerTables(dialect, prefix) };
    },
  },
];

/** @param {string} dialect */
function normalizeDialect(dialect) {
  return dialect === "pgsql" ? "pgsql" : dialect;
}

/**
 * @param {string} dialect
 * @param {Record<string, unknown>} tables
 */
async function generateSql(dialect, tables) {
  if (dialect === "pgsql") {
    const cur = generateDrizzleJson(tables);
    const prev = generateDrizzleJson({});
    const stmts = await generateMigration(prev, cur);
    return stmts;
  }
  if (dialect === "mysql") {
    const cur = await generateMySQLDrizzleJson(tables);
    const prev = await generateMySQLDrizzleJson({});
    return await generateMySQLMigration(prev, cur);
  }
  const cur = await generateSQLiteDrizzleJson(tables);
  const prev = await generateSQLiteDrizzleJson({});
  return await generateSQLiteMigration(prev, cur);
}

/** @param {string[]} stmts */
function stableSql(stmts) {
  const tables = [];
  const indexes = [];
  const other = [];
  for (const raw of stmts) {
    const s = raw.trim();
    if (/^CREATE TABLE\b/i.test(s)) tables.push(s);
    else if (/^CREATE (UNIQUE )?INDEX\b/i.test(s)) indexes.push(s);
    else other.push(s);
  }
  tables.sort();
  indexes.sort();
  other.sort();
  const ordered = [...tables, ...indexes, ...other].map((s) =>
    s.endsWith(";") ? s : `${s};`,
  );
  return `${ordered.join("\n\n")}\n`;
}

/** @param {string} sql */
function tableNamesFromSql(sql) {
  const names = [];
  const re = /CREATE TABLE [`"]([^`"]+)[`"]/gi;
  let m;
  while ((m = re.exec(sql)) !== null) names.push(m[1]);
  return [...new Set(names)].sort();
}

/**
 * @param {typeof AREAS[number]} area
 * @param {string} dialect
 * @param {{ demo?: boolean }} opts
 */
async function captureFixture(area, dialect, { demo = false } = {}) {
  const buildOpts = area.usesTableName
    ? {
        demoTableNames: demo
          ? area.area === "jwt-auth"
            ? {
                refresh: JWT_DEMO_REFRESH_TABLE,
                credentials: JWT_DEMO_CREDENTIALS_TABLE,
              }
            : {
                format: DOC_DEMO_FORMAT_TABLE,
                sequence: DOC_DEMO_SEQUENCE_TABLE,
              }
          : undefined,
      }
    : { prefix: demo ? PREFIX_DEMO : undefined };
  const tables = await area.buildTables(dialect, buildOpts);
  const stmts = await generateSql(dialect, tables);
  const sql = stableSql(stmts);
  const suffix = demo ? `.${dialect}.prefix-demo.sql` : `.${dialect}.sql`;
  const rel = `${area.package}/${area.area}${suffix}`;
  return {
    relPath: rel,
    sql,
    manifest: {
      package: area.package,
      area: area.area,
      importPath: area.importPath,
      factoryNames: [...area.factoryNames].sort(),
      tables: tableNamesFromSql(sql),
      dialect: normalizeDialect(dialect),
      ...(demo ? { variant: "prefix-demo" } : {}),
    },
  };
}

async function buildAll() {
  /** @type {typeof AREAS[number]["manifest"][]} */
  const manifest = [];
  const files = [];

  for (const area of AREAS) {
    const dialects = area.dialects ?? DIALECTS;
    for (const dialect of dialects) {
      for (const demo of [false, true]) {
        const { relPath, sql, manifest: entry } = await captureFixture(area, dialect, {
          demo,
        });
        files.push({ relPath, sql });
        manifest.push(entry);
      }
    }
  }

  manifest.sort((a, b) =>
    `${a.package}/${a.area}/${a.dialect}/${a.variant ?? "default"}`.localeCompare(
      `${b.package}/${b.area}/${b.dialect}/${b.variant ?? "default"}`,
    ),
  );

  return { files, manifest };
}

function parseArgs(argv) {
  const check = argv.includes("--check");
  const write = argv.includes("--write") || (!check && !argv.includes("--help"));
  if (argv.includes("--help")) {
    console.log("Usage: capture-baseline.mjs [--write | --check]");
    process.exit(0);
  }
  return { check, write };
}

const { check, write } = parseArgs(process.argv.slice(2));

const { files, manifest } = await buildAll();

let failed = false;

for (const { relPath, sql } of files) {
  const abs = path.join(FIXTURES_ROOT, relPath);
  if (write) {
    await mkdir(path.dirname(abs), { recursive: true });
    await writeFile(abs, sql, "utf8");
  }
  if (check || write) {
    let existing;
    try {
      existing = await readFile(abs, "utf8");
    } catch {
      console.error(`Missing fixture: ${relPath}`);
      failed = true;
      continue;
    }
    if (existing !== sql) {
      console.error(`Drift in fixture: ${relPath}`);
      failed = true;
    }
  }
}

const manifestPath = path.join(FIXTURES_ROOT, "manifest.json");
const manifestJson = JSON.stringify(manifest, null, 2) + "\n";

if (write) {
  await writeFile(manifestPath, manifestJson, "utf8");
}

if (check || write) {
  let existingManifest;
  try {
    existingManifest = await readFile(manifestPath, "utf8");
  } catch {
    console.error("Missing manifest.json");
    failed = true;
  }
  if (existingManifest !== undefined && existingManifest !== manifestJson) {
    console.error("Drift in manifest.json");
    failed = true;
  }
}

if (!write && !check) {
  console.error("Specify --write or --check");
  process.exit(1);
}

if (check && failed) {
  process.exit(1);
}

if (write) {
  console.log(
    `Wrote ${files.length} fixtures and manifest (${AREAS.length} areas, ${manifest.length} manifest entries).`,
  );
} else if (!failed) {
  console.log(`OK: ${files.length} fixtures and manifest unchanged.`);
}