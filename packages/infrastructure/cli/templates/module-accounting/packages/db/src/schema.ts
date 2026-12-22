import { resolveAppDbDialect } from "@eristack/drizzle";
import { createCredentialsTable, createRefreshTokenTable } from "@eristack/access/jwt-auth/drizzle";
import { createRbacTables } from "@eristack/access/rbac/drizzle";
import {
  createDocNumberFormatTable,
  createDocNumberSequenceTable,
} from "@eristack/business/doc-number/drizzle";
import { createHashChainedLedgerTables } from "@eristack/business/financial-ledger/drizzle";
import { entityIdColumn } from "@eristack/primitives/entity-id/drizzle";
import { createEpochTables } from "@eristack/runtime/epoch/drizzle";
import { createIdempotencyTables } from "@eristack/runtime/idempotency/drizzle";
import { createOutboxTables } from "@eristack/runtime/outbox/drizzle";
import {
  integer as pgInteger,
  numeric as pgNumeric,
  pgTable,
  text as pgText,
  varchar as pgVarchar,
} from "drizzle-orm/pg-core";
import {
  integer as sqliteInteger,
  sqliteTable,
  text as sqliteText,
} from "drizzle-orm/sqlite-core";
import {
  createPgsqlAppTables,
  createSqliteAppTables,
} from "./generated/drizzle/app.generated.js";

export const dialect = resolveAppDbDialect();

/** Hand-written QUPS line columns: generated d.ts for qupsLineColumns is a dialect union. */
function createSqliteDocumentLines() {
  return sqliteTable("document_lines", {
    id: entityIdColumn("sqlite", "id").primaryKey(),
    documentId: sqliteText("document_id").notNull(),
    lineNo: sqliteInteger("line_no").notNull(),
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
}

function createPgsqlDocumentLines() {
  return pgTable("document_lines", {
    id: entityIdColumn("pgsql", "id").primaryKey(),
    documentId: pgText("document_id").notNull(),
    lineNo: pgInteger("line_no").notNull(),
    truth: pgText("truth").notNull(),
    quantity: pgText("quantity").notNull(),
    quantityRatioNumerator: pgText("quantity_ratio_numerator"),
    quantityRatioDenominator: pgText("quantity_ratio_denominator"),
    currency: pgVarchar("currency", { length: 16 }).notNull(),
    unitPriceAmount: pgNumeric("unit_price_amount"),
    subtotalAmount: pgNumeric("subtotal_amount"),
    taxAmount: pgNumeric("tax_amount"),
    netAmount: pgNumeric("net_amount"),
    grossAmount: pgNumeric("gross_amount"),
    taxRatePercent: pgText("tax_rate_percent"),
    taxMode: pgText("tax_mode"),
  });
}

function createSqliteGlAccounts() {
  return sqliteTable("gl_accounts", {
    id: sqliteText("id").primaryKey(),
    name: sqliteText("name").notNull(),
    type: sqliteText("type").notNull(),
  });
}

function createPgsqlGlAccounts() {
  return pgTable("gl_accounts", {
    id: pgText("id").primaryKey(),
    name: pgText("name").notNull(),
    type: pgText("type").notNull(),
  });
}

function createSqliteFiscalPeriods() {
  return sqliteTable("fiscal_periods", {
    id: sqliteText("id").primaryKey(),
    calendarId: sqliteText("calendar_id").notNull(),
    timezone: sqliteText("timezone").notNull(),
    fiscalYear: sqliteInteger("fiscal_year").notNull(),
    periodNumber: sqliteInteger("period_number").notNull(),
    start: sqliteText("start").notNull(),
    end: sqliteText("end").notNull(),
    status: sqliteText("status").notNull(),
  });
}

function createPgsqlFiscalPeriods() {
  return pgTable("fiscal_periods", {
    id: pgText("id").primaryKey(),
    calendarId: pgText("calendar_id").notNull(),
    timezone: pgText("timezone").notNull(),
    fiscalYear: pgInteger("fiscal_year").notNull(),
    periodNumber: pgInteger("period_number").notNull(),
    start: pgText("start").notNull(),
    end: pgText("end").notNull(),
    status: pgText("status").notNull(),
  });
}

function createSqliteDocumentLedgerPosts() {
  return sqliteTable("document_ledger_posts", {
    documentId: sqliteText("document_id").primaryKey(),
    postingDate: sqliteText("posting_date").notNull(),
    postedAt: sqliteText("posted_at").notNull(),
  });
}

function createPgsqlDocumentLedgerPosts() {
  return pgTable("document_ledger_posts", {
    documentId: pgText("document_id").primaryKey(),
    postingDate: pgText("posting_date").notNull(),
    postedAt: pgText("posted_at").notNull(),
  });
}

function createSqliteSchema() {
  const appTables = createSqliteAppTables();
  const rbac = createRbacTables("sqlite");
  const epoch = createEpochTables("sqlite");
  const idempotency = createIdempotencyTables("sqlite");
  const outbox = createOutboxTables("sqlite");
  const ledger = createHashChainedLedgerTables("sqlite");
  return {
    users: appTables.users,
    documents: appTables.documents,
    documentLines: createSqliteDocumentLines(),
    glAccounts: createSqliteGlAccounts(),
    fiscalPeriods: createSqliteFiscalPeriods(),
    documentLedgerPosts: createSqliteDocumentLedgerPosts(),
    ledger,
    jwtAuthCredentials: createCredentialsTable("sqlite"),
    jwtAuthRefreshTokens: createRefreshTokenTable("sqlite"),
    rbac,
    epoch,
    idempotency,
    outbox,
    docNumberFormats: createDocNumberFormatTable("sqlite"),
    docNumberSequences: createDocNumberSequenceTable("sqlite"),
    rbacPermissions: rbac.permissions,
    rbacRoles: rbac.roles,
    rbacRolePermissions: rbac.rolePermissions,
    rbacSubjectRoles: rbac.subjectRoles,
    rbacSubjectPermissions: rbac.subjectPermissions,
    epochCounters: epoch.counters,
    idempotencyRecords: idempotency.records,
    outboxMessages: outbox.messages,
    ledgerEntries: ledger.entries,
    ledgerSnapshots: ledger.snapshots,
  };
}

function createPgsqlSchema() {
  const appTables = createPgsqlAppTables();
  const rbac = createRbacTables("pgsql");
  const epoch = createEpochTables("pgsql");
  const idempotency = createIdempotencyTables("pgsql");
  const outbox = createOutboxTables("pgsql");
  const ledger = createHashChainedLedgerTables("pgsql");
  return {
    users: appTables.users,
    documents: appTables.documents,
    documentLines: createPgsqlDocumentLines(),
    glAccounts: createPgsqlGlAccounts(),
    fiscalPeriods: createPgsqlFiscalPeriods(),
    documentLedgerPosts: createPgsqlDocumentLedgerPosts(),
    ledger,
    jwtAuthCredentials: createCredentialsTable("pgsql"),
    jwtAuthRefreshTokens: createRefreshTokenTable("pgsql"),
    rbac,
    epoch,
    idempotency,
    outbox,
    docNumberFormats: createDocNumberFormatTable("pgsql"),
    docNumberSequences: createDocNumberSequenceTable("pgsql"),
    rbacPermissions: rbac.permissions,
    rbacRoles: rbac.roles,
    rbacRolePermissions: rbac.rolePermissions,
    rbacSubjectRoles: rbac.subjectRoles,
    rbacSubjectPermissions: rbac.subjectPermissions,
    epochCounters: epoch.counters,
    idempotencyRecords: idempotency.records,
    outboxMessages: outbox.messages,
    ledgerEntries: ledger.entries,
    ledgerSnapshots: ledger.snapshots,
  };
}

/** Query surface matches sqlite Drizzle; Postgres uses the same table names at runtime. */
const sqliteSchema = createSqliteSchema();
const runtimeSchema = dialect === "pgsql" ? createPgsqlSchema() : sqliteSchema;

export const users = runtimeSchema.users as typeof sqliteSchema.users;
export const documents = runtimeSchema.documents as typeof sqliteSchema.documents;
export const documentLines =
  runtimeSchema.documentLines as typeof sqliteSchema.documentLines;
export const glAccounts = runtimeSchema.glAccounts as typeof sqliteSchema.glAccounts;
export const fiscalPeriods =
  runtimeSchema.fiscalPeriods as typeof sqliteSchema.fiscalPeriods;
export const documentLedgerPosts =
  runtimeSchema.documentLedgerPosts as typeof sqliteSchema.documentLedgerPosts;
export const ledgerTables = runtimeSchema.ledger as typeof sqliteSchema.ledger;
export const jwtAuthCredentials =
  runtimeSchema.jwtAuthCredentials as typeof sqliteSchema.jwtAuthCredentials;
export const jwtAuthRefreshTokens =
  runtimeSchema.jwtAuthRefreshTokens as typeof sqliteSchema.jwtAuthRefreshTokens;
export const rbac = runtimeSchema.rbac as typeof sqliteSchema.rbac;
export const epoch = runtimeSchema.epoch as typeof sqliteSchema.epoch;
export const idempotency =
  runtimeSchema.idempotency as typeof sqliteSchema.idempotency;
export const outbox = runtimeSchema.outbox as typeof sqliteSchema.outbox;
export const docNumberFormats =
  runtimeSchema.docNumberFormats as typeof sqliteSchema.docNumberFormats;
export const docNumberSequences =
  runtimeSchema.docNumberSequences as typeof sqliteSchema.docNumberSequences;
export const rbacPermissions = rbac.permissions;
export const rbacRoles = rbac.roles;
export const rbacRolePermissions = rbac.rolePermissions;
export const rbacSubjectRoles = rbac.subjectRoles;
export const rbacSubjectPermissions = rbac.subjectPermissions;
export const epochCounters = epoch.counters;
export const idempotencyRecords = idempotency.records;
export const outboxMessages = outbox.messages;
export const ledgerEntries = ledgerTables.entries;
export const ledgerSnapshots = ledgerTables.snapshots;

export const appSchema = {
  users,
  documents,
  documentLines,
  glAccounts,
  fiscalPeriods,
  documentLedgerPosts,
  ledgerEntries,
  ledgerSnapshots,
  jwtAuthCredentials,
  jwtAuthRefreshTokens,
  rbac,
  epoch,
  idempotency,
  outbox,
  docNumberFormats,
  docNumberSequences,
  rbacPermissions,
  rbacRoles,
  rbacRolePermissions,
  rbacSubjectRoles,
  rbacSubjectPermissions,
  epochCounters,
  idempotencyRecords,
  outboxMessages,
};
