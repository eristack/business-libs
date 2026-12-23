/**
 * Id-contract audit: schema `id()` is uuid on Postgres and text on SQLite.
 * Postgres cases that currently reject slug ids use `it.fails` so a later
 * contract fix turns the suite red. Skip Postgres when ERISTACK_PRISMA_TEST_PG_URL
 * is unset. Scratch schemas are named eristack_idaudit_*.
 */
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { generateEntityId } from "@eristack/primitives/entity-id";
import {
  canUseBetterSqlite,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { pgTable, text, varchar, numeric } from "drizzle-orm/pg-core";
import { sqliteTable, text as sqliteText } from "drizzle-orm/sqlite-core";
import { createDocNumber } from "../src/doc-number/index.js";
import {
  createDocNumberFormatTable,
  createDocNumberSequenceTable,
  createDrizzleFormatStore,
  createDrizzleSequenceStore,
} from "../src/doc-number/drizzle/index.js";
import {
  createPrismaFormatStore,
  createPrismaSequenceStore,
} from "../src/doc-number/prisma/index.js";
import { createHashChainedLedger } from "../src/hash-chained-ledger/index.js";
import {
  createDrizzleLedgerStore,
  createHashChainedLedgerTables,
} from "../src/hash-chained-ledger/drizzle/index.js";
import { createPrismaLedgerStore } from "../src/hash-chained-ledger/prisma/index.js";
import { createQups } from "../src/qups/index.js";
import {
  createDrizzlePricingLineStore,
  createDrizzlePricingProfileStore,
  createQupsLineSideTables,
  createQupsProfileTables,
} from "../src/qups/drizzle/index.js";
import { createPrismaPricingProfileStore } from "../src/qups/prisma/index.js";
import { createMemoryPricingLineStore } from "../src/qups/testing/index.js";
import { createValuationEngine } from "../src/valuations/index.js";
import {
  createDrizzleLayerStore,
  createValuationLayerTables,
} from "../src/valuations/drizzle/index.js";
import {
  createPrismaLayerStore,
  createPrismaLedgerStore as createPrismaValuationLedgerStore,
} from "../src/valuations/prisma/index.js";

const PG_URL = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const SLUG = "slug-1";
const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, "../../../..");
const FRAGMENTS = {
  docNumber: path.join(TEST_DIR, "../prisma/doc-number.postgresql.prisma"),
  hcl: path.join(TEST_DIR, "../prisma/hash-chained-ledger.postgresql.prisma"),
  qups: path.join(TEST_DIR, "../prisma/qups.postgresql.prisma"),
  valuations: path.join(TEST_DIR, "../prisma/valuations.postgresql.prisma"),
};

const DOC_NUMBER_PG_DDL = [
  `CREATE TABLE doc_number_formats (
    id uuid PRIMARY KEY,
    entity_key text NOT NULL,
    pattern text NOT NULL,
    reset text NOT NULL,
    prefix text,
    timezone text,
    active boolean NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
  )`,
  `CREATE TABLE doc_number_sequences (
    id uuid PRIMARY KEY,
    format_id text NOT NULL,
    period_key text NOT NULL,
    scope text NOT NULL DEFAULT '',
    current_value integer NOT NULL,
    updated_at timestamptz NOT NULL
  )`,
  `CREATE UNIQUE INDEX doc_number_sequences_format_period_scope_uidx
     ON doc_number_sequences (format_id, period_key, scope)`,
];

const DOC_NUMBER_SQLITE_DDL = [
  `CREATE TABLE doc_number_formats (
    id TEXT PRIMARY KEY,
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

const HCL_PG_DDL = [
  `CREATE TABLE hcl_entries (
    id text PRIMARY KEY,
    chain_id text NOT NULL,
    sequence integer NOT NULL,
    opening_balance text NOT NULL,
    in_amount text NOT NULL,
    out_amount text NOT NULL,
    adjustment text NOT NULL,
    closing_balance text NOT NULL,
    entry_type text NOT NULL,
    entry_type_id text NOT NULL,
    occurred_at text NOT NULL,
    prev_hash text,
    entry_hash text NOT NULL,
    meta_json text,
    idempotency_key text
  )`,
  `CREATE TABLE hcl_snapshots (
    chain_id text PRIMARY KEY,
    sequence integer NOT NULL,
    balance text NOT NULL,
    entry_hash text NOT NULL,
    updated_at text NOT NULL
  )`,
  `CREATE UNIQUE INDEX hcl_entries_chain_seq_uq ON hcl_entries (chain_id, sequence)`,
  `CREATE UNIQUE INDEX hcl_entries_idem_uq ON hcl_entries (chain_id, idempotency_key)`,
];

const HCL_SQLITE_DDL = [
  `CREATE TABLE hcl_entries (
    id TEXT PRIMARY KEY,
    chain_id TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    opening_balance TEXT NOT NULL,
    in_amount TEXT NOT NULL,
    out_amount TEXT NOT NULL,
    adjustment TEXT NOT NULL,
    closing_balance TEXT NOT NULL,
    entry_type TEXT NOT NULL,
    entry_type_id TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    prev_hash TEXT,
    entry_hash TEXT NOT NULL,
    meta_json TEXT,
    idempotency_key TEXT
  )`,
  `CREATE TABLE hcl_snapshots (
    chain_id TEXT PRIMARY KEY,
    sequence INTEGER NOT NULL,
    balance TEXT NOT NULL,
    entry_hash TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX hcl_entries_chain_seq_uq ON hcl_entries (chain_id, sequence)`,
  `CREATE UNIQUE INDEX hcl_entries_idem_uq ON hcl_entries (chain_id, idempotency_key)`,
];

const QUPS_PG_DDL = [
  `CREATE TABLE qups_pricing_profiles (
    id text PRIMARY KEY,
    entity_key text NOT NULL,
    default_truth text NOT NULL,
    default_currency_code text NOT NULL,
    default_tax_rate_percent text,
    default_tax_mode text,
    active boolean NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
  )`,
  `CREATE TABLE qups_pricing_fields (
    id uuid PRIMARY KEY,
    profile_id text NOT NULL,
    key text NOT NULL,
    label text,
    kind text NOT NULL,
    role text NOT NULL,
    enabled boolean NOT NULL,
    required boolean,
    position integer NOT NULL
  )`,
  `CREATE TABLE qups_pricing_profile_modifier_kinds (
    profile_id text NOT NULL,
    kind text NOT NULL,
    PRIMARY KEY (profile_id, kind)
  )`,
  `CREATE TABLE qups_pricing_line_modifiers (
    id uuid PRIMARY KEY,
    line_id text NOT NULL,
    position integer NOT NULL,
    kind text NOT NULL,
    type text NOT NULL,
    percent text,
    amount text,
    currency text
  )`,
  `CREATE TABLE qups_pricing_line_field_values (
    line_id text NOT NULL,
    field_key text NOT NULL,
    value text NOT NULL,
    currency text,
    PRIMARY KEY (line_id, field_key)
  )`,
  `CREATE TABLE invoice_lines (
    id text PRIMARY KEY,
    owner_key text NOT NULL,
    profile_id text,
    truth text NOT NULL,
    quantity text NOT NULL,
    quantity_ratio_numerator text,
    quantity_ratio_denominator text,
    currency varchar(16) NOT NULL,
    unit_price_amount numeric,
    subtotal_amount numeric,
    tax_amount numeric,
    net_amount numeric,
    gross_amount numeric,
    tax_rate_percent text,
    tax_mode text
  )`,
];

const QUPS_SQLITE_DDL = [
  `CREATE TABLE qups_pricing_profiles (
    id TEXT PRIMARY KEY,
    entity_key TEXT NOT NULL,
    default_truth TEXT NOT NULL,
    default_currency_code TEXT NOT NULL,
    default_tax_rate_percent TEXT,
    default_tax_mode TEXT,
    active INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE qups_pricing_fields (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL,
    key TEXT NOT NULL,
    label TEXT,
    kind TEXT NOT NULL,
    role TEXT NOT NULL,
    enabled INTEGER NOT NULL,
    required INTEGER,
    position INTEGER NOT NULL
  )`,
  `CREATE TABLE qups_pricing_profile_modifier_kinds (
    profile_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    PRIMARY KEY (profile_id, kind)
  )`,
  `CREATE TABLE qups_pricing_line_modifiers (
    id TEXT PRIMARY KEY,
    line_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    kind TEXT NOT NULL,
    type TEXT NOT NULL,
    percent TEXT,
    amount TEXT,
    currency TEXT
  )`,
  `CREATE TABLE qups_pricing_line_field_values (
    line_id TEXT NOT NULL,
    field_key TEXT NOT NULL,
    value TEXT NOT NULL,
    currency TEXT,
    PRIMARY KEY (line_id, field_key)
  )`,
  `CREATE TABLE invoice_lines (
    id TEXT PRIMARY KEY,
    owner_key TEXT NOT NULL,
    profile_id TEXT,
    truth TEXT NOT NULL,
    quantity TEXT NOT NULL,
    quantity_ratio_numerator TEXT,
    quantity_ratio_denominator TEXT,
    currency TEXT NOT NULL,
    unit_price_amount TEXT,
    subtotal_amount TEXT,
    tax_amount TEXT,
    net_amount TEXT,
    gross_amount TEXT,
    tax_rate_percent TEXT,
    tax_mode TEXT
  )`,
];

const VAL_PG_DDL = [
  ...HCL_PG_DDL,
  `CREATE TABLE val_cost_layers (
    key_id text NOT NULL,
    id text PRIMARY KEY,
    qty text NOT NULL,
    unit_cost_amount numeric NOT NULL,
    currency varchar(16) NOT NULL,
    received_at text NOT NULL,
    expires_at text,
    sort integer NOT NULL
  )`,
];

const VAL_SQLITE_DDL = [
  ...HCL_SQLITE_DDL,
  `CREATE TABLE val_cost_layers (
    key_id TEXT NOT NULL,
    id TEXT PRIMARY KEY,
    qty TEXT NOT NULL,
    unit_cost_amount TEXT NOT NULL,
    currency TEXT NOT NULL,
    received_at TEXT NOT NULL,
    expires_at TEXT,
    sort INTEGER NOT NULL
  )`,
];

const invoiceLinesPg = pgTable("invoice_lines", {
  id: text("id").primaryKey(),
  ownerKey: text("owner_key").notNull(),
  profileId: text("profile_id"),
  truth: text("truth").notNull(),
  quantity: text("quantity").notNull(),
  quantityRatioNumerator: text("quantity_ratio_numerator"),
  quantityRatioDenominator: text("quantity_ratio_denominator"),
  currency: varchar("currency", { length: 16 }).notNull(),
  unitPriceAmount: numeric("unit_price_amount", { mode: "string" }),
  subtotalAmount: numeric("subtotal_amount", { mode: "string" }),
  taxAmount: numeric("tax_amount", { mode: "string" }),
  netAmount: numeric("net_amount", { mode: "string" }),
  grossAmount: numeric("gross_amount", { mode: "string" }),
  taxRatePercent: text("tax_rate_percent"),
  taxMode: text("tax_mode"),
});

const invoiceLinesSqlite = sqliteTable("invoice_lines", {
  id: sqliteText("id").primaryKey(),
  ownerKey: sqliteText("owner_key").notNull(),
  profileId: sqliteText("profile_id"),
  truth: sqliteText("truth").notNull(),
  quantity: sqliteText("quantity").notNull(),
  quantityRatioNumerator: sqliteText("quantity_ratio_numerator"),
  quantityRatioDenominator: sqliteText("quantity_ratio_denominator"),
  currency: sqliteText("currency").notNull(),
  unitPriceAmount: sqliteText("unit_price_amount"),
  subtotalAmount: sqliteText("subtotal_amount"),
  taxAmount: sqliteText("tax_amount"),
  netAmount: sqliteText("net_amount"),
  grossAmount: sqliteText("gross_amount"),
  taxRatePercent: sqliteText("tax_rate_percent"),
  taxMode: sqliteText("tax_mode"),
});

function scratchSchema(tag: string): string {
  return `eristack_idaudit_biz_${tag}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function locatePrismaCli(): string {
  const candidates = [
    path.join(REPO_ROOT, "node_modules/.bin/prisma"),
    path.join(REPO_ROOT, "packages/groups/prisma/node_modules/.bin/prisma"),
    path.join(REPO_ROOT, "tooling/test-harness/node_modules/.bin/prisma"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error("prisma CLI not found");
}

function runPrisma(args: string[], cwd: string) {
  const result = spawnSync(locatePrismaCli(), args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.status !== 0) {
    throw new Error(
      `prisma ${args.join(" ")} failed (${result.status}): ${result.stderr || result.stdout}`,
    );
  }
}

async function openDrizzlePg(ddl: string[]) {
  const schema = scratchSchema("dz");
  const pg = await import("pg");
  const dropSchema = async () => {
    const drop = new pg.default.Client({ connectionString: PG_URL });
    await drop.connect();
    await drop.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await drop.end();
  };
  try {
    const admin = new pg.default.Client({ connectionString: PG_URL });
    await admin.connect();
    await admin.query(`CREATE SCHEMA "${schema}"`);
    await admin.query(`SET search_path TO "${schema}"`);
    for (const sql of ddl) await admin.query(sql);
    await admin.end();
    const pool = new pg.default.Pool({
      connectionString: PG_URL,
      options: `-c timezone=UTC -c search_path=${schema}`,
    });
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return {
      db: drizzle(pool),
      close: async () => {
        await pool.end();
        await dropSchema();
      },
    };
  } catch (err) {
    await dropSchema();
    throw err;
  }
}

async function openPrismaPg(fragments: string[], ddl: string[]) {
  const schema = scratchSchema("pr");
  const generatedRoot = path.join(
    REPO_ROOT,
    "tooling/test-harness/node_modules/.cache/eristack-prisma",
  );
  mkdirSync(generatedRoot, { recursive: true });
  const workDir = mkdtempSync(path.join(generatedRoot, "idaudit-biz-"));
  const schemaDir = path.join(workDir, "prisma", "schema");
  mkdirSync(schemaDir, { recursive: true });
  writeFileSync(
    path.join(schemaDir, "base.prisma"),
    `generator client {
  provider = "prisma-client"
  output   = "../generated"
}

datasource db {
  provider = "postgresql"
}
`,
  );
  for (const fragment of fragments) {
    writeFileSync(
      path.join(schemaDir, path.basename(fragment)),
      readFileSync(fragment, "utf8"),
    );
  }
  const url = new URL(PG_URL!);
  url.searchParams.set("schema", schema);
  writeFileSync(
    path.join(workDir, "prisma.config.ts"),
    `import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: "prisma/schema",
  datasource: { url: ${JSON.stringify(url.toString())} },
});
`,
  );
  runPrisma(["generate", "--config", "prisma.config.ts"], workDir);

  const pg = await import("pg");
  const dropSchema = async () => {
    const drop = new pg.default.Client({ connectionString: PG_URL });
    await drop.connect();
    await drop.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await drop.end();
    rmSync(workDir, { recursive: true, force: true });
  };
  try {
    const admin = new pg.default.Client({ connectionString: PG_URL });
    await admin.connect();
    await admin.query(`CREATE SCHEMA "${schema}"`);
    await admin.query(`SET search_path TO "${schema}"`);
    for (const sql of ddl) await admin.query(sql);
    await admin.end();
    const { PrismaPg } = await import(
      pathToFileURL(
        path.join(
          REPO_ROOT,
          "tooling/test-harness/node_modules/@prisma/adapter-pg/dist/index.mjs",
        ),
      ).href
    );
    const mod = await import(
      pathToFileURL(path.join(workDir, "prisma", "generated", "client.ts")).href
    );
    const prisma = new mod.PrismaClient({
      adapter: new PrismaPg(
        { connectionString: PG_URL, options: "-c timezone=UTC" },
        { schema },
      ),
    });
    return {
      prisma,
      close: async () => {
        await prisma.$disconnect();
        await dropSchema();
      },
    };
  } catch (err) {
    await dropSchema();
    throw err;
  }
}

function formatRecord(id: string, entityKey: string) {
  const now = new Date();
  return {
    id,
    entityKey,
    pattern: "INV-{SEQ:3}",
    reset: "never" as const,
    active: true,
    createdAt: now,
    updatedAt: now,
  };
}

function profileRecord(id: string, fieldId: string, entityKey: string) {
  const now = new Date();
  return {
    id,
    entityKey,
    defaultTruth: "quantity+unitPrice" as const,
    defaultCurrencyCode: "USD",
    fields: [
      {
        id: fieldId,
        profileId: id,
        key: "quantity",
        kind: "quantity" as const,
        role: "source" as const,
        enabled: true,
        position: 0,
      },
    ],
    active: true,
    createdAt: now,
    updatedAt: now,
  };
}

function lineRecord(modifierId: string) {
  const now = new Date();
  return {
    id: "line-1",
    ownerKey: "inv-1",
    truth: "quantity+unitPrice" as const,
    quantity: "1",
    currency: "USD",
    unitPriceAmount: "10",
    subtotalAmount: "10",
    modifiers: [
      {
        id: modifierId,
        position: 0,
        kind: "discount" as const,
        type: "percent" as const,
        percent: "10",
      },
    ],
    fieldValues: [],
    createdAt: now,
    updatedAt: now,
  };
}

describe.skipIf(!canUseBetterSqlite())("id contract sqlite business", () => {
  let dbHandle: ReturnType<typeof createTestSqliteDb>;
  afterEach(() => dbHandle?.close());

  it("accepts slug ids on SQLite for doc-number, ledger, qups, and layers", async () => {
    dbHandle = createTestSqliteDb();
    execSql(dbHandle.sqlite, [
      ...DOC_NUMBER_SQLITE_DDL,
      ...HCL_SQLITE_DDL,
      ...QUPS_SQLITE_DDL,
      `CREATE TABLE val_cost_layers (
        key_id TEXT NOT NULL,
        id TEXT PRIMARY KEY,
        qty TEXT NOT NULL,
        unit_cost_amount TEXT NOT NULL,
        currency TEXT NOT NULL,
        received_at TEXT NOT NULL,
        expires_at TEXT,
        sort INTEGER NOT NULL
      )`,
    ]);

    const formats = createDrizzleFormatStore({
      dialect: "sqlite",
      db: dbHandle.db,
      table: createDocNumberFormatTable("sqlite"),
    });
    await formats.save(formatRecord(SLUG, "invoice_sqlite"));
    expect((await formats.findById(SLUG))?.id).toBe(SLUG);

    const sequences = createDrizzleSequenceStore({
      dialect: "sqlite",
      db: dbHandle.db,
      table: createDocNumberSequenceTable("sqlite"),
      idFactory: () => SLUG,
    });
    expect(
      await sequences.allocateNext({ formatId: "fmt_sqlite", periodKey: "*", scope: "" }),
    ).toBe(1);

    const ledger = createHashChainedLedger({
      store: createDrizzleLedgerStore({
        db: dbHandle.db,
        tables: createHashChainedLedgerTables("sqlite"),
      }),
    });
    const entry = await ledger.append({
      id: SLUG,
      chainId: "sku:sqlite",
      openingBalance: "0",
      inAmount: "1",
      entryType: "receipt",
      entryTypeId: "gr-1",
    });
    expect(entry.id).toBe(SLUG);

    const profiles = createDrizzlePricingProfileStore({
      dialect: "sqlite",
      db: dbHandle.db,
      tables: createQupsProfileTables("sqlite"),
    });
    await profiles.save(profileRecord(SLUG, "field-1", "line_sqlite"));
    expect((await profiles.findById(SLUG))?.id).toBe(SLUG);
    await profiles.save(profileRecord(generateEntityId(), SLUG, "line_sqlite_field"));
    expect((await profiles.findById(
      (await profiles.findActiveByEntityKey("line_sqlite_field"))!.id,
    ))?.fields[0]?.id).toBe(SLUG);

    const lines = createDrizzlePricingLineStore({
      dialect: "sqlite",
      db: dbHandle.db,
      table: invoiceLinesSqlite,
      modifiers: createQupsLineSideTables("sqlite").modifiers,
      fieldValues: createQupsLineSideTables("sqlite").fieldValues,
    });
    await lines.save(lineRecord(SLUG));
    expect((await lines.findById("line-1"))?.modifiers[0]?.id).toBe(SLUG);

    const layers = createDrizzleLayerStore({
      db: dbHandle.db,
      table: createValuationLayerTables("sqlite"),
    });
    const key = { productId: "SKU-1", currency: "USD" };
    await layers.set(key, [
      {
        id: SLUG,
        qty: "1",
        unitCost: "2",
        currency: "USD",
        receivedAt: "2026-01-01T00:00:00.000Z",
      },
    ]);
    expect((await layers.get(key))[0]?.id).toBe(SLUG);
  });
});

describe.skipIf(!PG_URL)("id contract postgres business", () => {
  let closePg: (() => Promise<void>) | undefined;
  afterEach(async () => {
    await closePg?.();
    closePg = undefined;
  });

  describe("doc_number_formats", () => {
    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(DOC_NUMBER_PG_DDL);
      closePg = pg.close;
      const formats = createDrizzleFormatStore({
        dialect: "pgsql",
        db: pg.db,
        table: createDocNumberFormatTable("pgsql"),
      });
      const doc = createDocNumber({ formats });
      await doc.registerFormat({
        id: SLUG,
        entityKey: "job",
        pattern: "JOB-{SEQ:3}",
      });
      expect((await doc.getFormatById(SLUG))?.id).toBe(SLUG);
    });

    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg([FRAGMENTS.docNumber], DOC_NUMBER_PG_DDL);
      closePg = pg.close;
      const formats = createPrismaFormatStore(pg.prisma);
      const doc = createDocNumber({ formats });
      await doc.registerFormat({
        id: "fmt-job",
        entityKey: "job",
        pattern: "JOB-{SEQ:3}",
      });
      expect((await doc.getFormatById("fmt-job"))?.id).toBe("fmt-job");
    });

    it("library-generated format ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(DOC_NUMBER_PG_DDL);
      closePg = pg.close;
      const formats = createDrizzleFormatStore({
        dialect: "pgsql",
        db: pg.db,
        table: createDocNumberFormatTable("pgsql"),
      });
      const doc = createDocNumber({ formats });
      const format = await doc.registerFormat({
        entityKey: "invoice",
        pattern: "INV-{SEQ:3}",
      });
      expect((await doc.getFormatById(format.id))?.id).toBe(format.id);
    });
  });

  describe("doc_number_sequences", () => {
    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(DOC_NUMBER_PG_DDL);
      closePg = pg.close;
      const sequences = createDrizzleSequenceStore({
        dialect: "pgsql",
        db: pg.db,
        table: createDocNumberSequenceTable("pgsql"),
        idFactory: () => SLUG,
      });
      expect(
        await sequences.allocateNext({
          formatId: "fmt_pg",
          periodKey: "*",
          scope: "",
        }),
      ).toBe(1);
    });

    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg([FRAGMENTS.docNumber], DOC_NUMBER_PG_DDL);
      closePg = pg.close;
      const sequences = createPrismaSequenceStore({
        prisma: pg.prisma,
        idFactory: () => SLUG,
      });
      expect(
        await sequences.allocateNext({
          formatId: "fmt_pg_pr",
          periodKey: "*",
          scope: "",
        }),
      ).toBe(1);
    });

    it("library-generated sequence ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(DOC_NUMBER_PG_DDL);
      closePg = pg.close;
      const sequences = createDrizzleSequenceStore({
        dialect: "pgsql",
        db: pg.db,
        table: createDocNumberSequenceTable("pgsql"),
      });
      expect(
        await sequences.allocateNext({
          formatId: "fmt_gen",
          periodKey: "*",
          scope: "",
        }),
      ).toBe(1);
      expect(
        await sequences.getCurrent({
          formatId: "fmt_gen",
          periodKey: "*",
          scope: "",
        }),
      ).toBe(1);
    });
  });

  describe("hcl_entries", () => {
    it("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(HCL_PG_DDL);
      closePg = pg.close;
      const ledger = createHashChainedLedger({
        store: createDrizzleLedgerStore({
          db: pg.db,
          tables: createHashChainedLedgerTables("pgsql"),
        }),
      });
      const entry = await ledger.append({
        id: SLUG,
        chainId: "sku:pg",
        openingBalance: "0",
        inAmount: "1",
        entryType: "receipt",
        entryTypeId: "gr-1",
      });
      expect(entry.id).toBe(SLUG);
    });

    it("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg([FRAGMENTS.hcl], HCL_PG_DDL);
      closePg = pg.close;
      const ledger = createHashChainedLedger({
        store: createPrismaLedgerStore(pg.prisma),
      });
      const entry = await ledger.append({
        id: SLUG,
        chainId: "sku:pgpr",
        openingBalance: "0",
        inAmount: "1",
        entryType: "receipt",
        entryTypeId: "gr-1",
      });
      expect(entry.id).toBe(SLUG);
    });

    it("library-generated ledger ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(HCL_PG_DDL);
      closePg = pg.close;
      const ledger = createHashChainedLedger({
        store: createDrizzleLedgerStore({
          db: pg.db,
          tables: createHashChainedLedgerTables("pgsql"),
        }),
      });
      const entry = await ledger.append({
        chainId: "sku:gen",
        openingBalance: "0",
        inAmount: "1",
        entryType: "receipt",
        entryTypeId: "gr-1",
      });
      expect((await ledger.tip("sku:gen"))?.id).toBe(entry.id);
    });
  });

  describe("qups_pricing_profiles", () => {
    it("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(QUPS_PG_DDL);
      closePg = pg.close;
      const profiles = createDrizzlePricingProfileStore({
        dialect: "pgsql",
        db: pg.db,
        tables: createQupsProfileTables("pgsql"),
      });
      const qups = createQups({
        profiles,
        lines: createMemoryPricingLineStore(),
      });
      const profile = await qups.registerProfile({
        id: SLUG,
        entityKey: "invoice_line",
        defaultCurrencyCode: "USD",
      });
      expect((await qups.getProfileById(profile.id))?.id).toBe(SLUG);
    });

    it("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg([FRAGMENTS.qups], QUPS_PG_DDL);
      closePg = pg.close;
      const profiles = createPrismaPricingProfileStore(pg.prisma);
      const qups = createQups({
        profiles,
        lines: createMemoryPricingLineStore(),
      });
      const profile = await qups.registerProfile({
        id: SLUG,
        entityKey: "invoice_line",
        defaultCurrencyCode: "USD",
      });
      expect((await qups.getProfileById(profile.id))?.id).toBe(SLUG);
    });
  });

  describe("qups_pricing_fields", () => {
    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(QUPS_PG_DDL);
      closePg = pg.close;
      const profiles = createDrizzlePricingProfileStore({
        dialect: "pgsql",
        db: pg.db,
        tables: createQupsProfileTables("pgsql"),
      });
      const profileId = generateEntityId();
      await profiles.save(profileRecord(profileId, SLUG, "field_slug"));
      expect((await profiles.findById(profileId))?.fields[0]?.id).toBe(SLUG);
    });

    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg([FRAGMENTS.qups], QUPS_PG_DDL);
      closePg = pg.close;
      const profiles = createPrismaPricingProfileStore(pg.prisma);
      const profileId = generateEntityId();
      await profiles.save(profileRecord(profileId, SLUG, "field_slug_pr"));
      expect((await profiles.findById(profileId))?.fields[0]?.id).toBe(SLUG);
    });

    it("library-generated profile and field ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(QUPS_PG_DDL);
      closePg = pg.close;
      const profiles = createDrizzlePricingProfileStore({
        dialect: "pgsql",
        db: pg.db,
        tables: createQupsProfileTables("pgsql"),
      });
      const qups = createQups({
        profiles,
        lines: createMemoryPricingLineStore(),
      });
      const profile = await qups.registerProfile({
        entityKey: "invoice_line_gen",
        defaultCurrencyCode: "USD",
      });
      const loaded = await qups.getProfileById(profile.id);
      expect(loaded?.id).toBe(profile.id);
      expect(loaded?.fields[0]?.id).toBeTruthy();
    });
  });

  describe("qups_pricing_line_modifiers", () => {
    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(QUPS_PG_DDL);
      closePg = pg.close;
      const lines = createDrizzlePricingLineStore({
        dialect: "pgsql",
        db: pg.db,
        table: invoiceLinesPg,
        modifiers: createQupsLineSideTables("pgsql").modifiers,
        fieldValues: createQupsLineSideTables("pgsql").fieldValues,
      });
      await lines.save(lineRecord(SLUG));
      expect((await lines.findById("line-1"))?.modifiers[0]?.id).toBe(SLUG);
    });

    it("library-generated modifier ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(QUPS_PG_DDL);
      closePg = pg.close;
      const lines = createDrizzlePricingLineStore({
        dialect: "pgsql",
        db: pg.db,
        table: invoiceLinesPg,
        modifiers: createQupsLineSideTables("pgsql").modifiers,
        fieldValues: createQupsLineSideTables("pgsql").fieldValues,
      });
      const modifierId = generateEntityId();
      await lines.save(lineRecord(modifierId));
      expect((await lines.findById("line-1"))?.modifiers[0]?.id).toBe(modifierId);
    });
  });

  describe("val_cost_layers", () => {
    it("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(VAL_PG_DDL);
      closePg = pg.close;
      const layers = createDrizzleLayerStore({
        db: pg.db,
        table: createValuationLayerTables("pgsql"),
      });
      const engine = createValuationEngine({
        method: "fifo",
        ledger: {
          store: createDrizzleLedgerStore({
            db: pg.db,
            tables: createHashChainedLedgerTables("pgsql"),
          }),
        },
        layers,
      });
      const key = { productId: "SKU-1", currency: "USD" };
      await engine.receive({
        key,
        qty: "1",
        unitCost: "2",
        entryTypeId: "gr-1",
        layerId: SLUG,
      });
      expect((await engine.layers(key))[0]?.id).toBe(SLUG);
    });

    it("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg(
        [FRAGMENTS.hcl, FRAGMENTS.valuations],
        VAL_PG_DDL,
      );
      closePg = pg.close;
      const layers = createPrismaLayerStore(pg.prisma);
      const engine = createValuationEngine({
        method: "fifo",
        ledger: { store: createPrismaValuationLedgerStore(pg.prisma) },
        layers,
      });
      const key = { productId: "SKU-1", currency: "USD" };
      await engine.receive({
        key,
        qty: "1",
        unitCost: "2",
        entryTypeId: "gr-1",
        layerId: SLUG,
      });
      expect((await engine.layers(key))[0]?.id).toBe(SLUG);
    });

    it("library-generated layer ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(VAL_PG_DDL);
      closePg = pg.close;
      const layers = createDrizzleLayerStore({
        db: pg.db,
        table: createValuationLayerTables("pgsql"),
      });
      const engine = createValuationEngine({
        method: "fifo",
        ledger: {
          store: createDrizzleLedgerStore({
            db: pg.db,
            tables: createHashChainedLedgerTables("pgsql"),
          }),
        },
        layers,
      });
      const key = { productId: "SKU-2", currency: "USD" };
      await engine.receive({
        key,
        qty: "1",
        unitCost: "2",
        entryTypeId: "gr-2",
      });
      expect((await engine.layers(key))[0]?.id).toBeTruthy();
    });
  });
});
