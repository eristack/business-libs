import { resolveAppDbDialect } from "@eristack/drizzle";
import { createCredentialsTable, createRefreshTokenTable } from "@eristack/access/jwt-auth/drizzle";
import { createRbacTables } from "@eristack/access/rbac/drizzle";
import {
  createDocNumberFormatTable,
  createDocNumberSequenceTable,
} from "@eristack/business/doc-number/drizzle";
import { createHashChainedLedgerTables } from "@eristack/business/stock-movement/drizzle";
import { createValuationLayerTables } from "@eristack/business/valuations/drizzle";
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

function createSqliteInvItems() {
  return sqliteTable("inv_items", {
    id: sqliteText("id").primaryKey(),
    name: sqliteText("name").notNull(),
    uom: sqliteText("uom").notNull(),
    standardUnitCost: sqliteText("standard_unit_cost"),
  });
}

function createPgsqlInvItems() {
  return pgTable("inv_items", {
    id: pgText("id").primaryKey(),
    name: pgText("name").notNull(),
    uom: pgText("uom").notNull(),
    standardUnitCost: pgText("standard_unit_cost"),
  });
}

function createSqliteInvLocations() {
  return sqliteTable("inv_locations", {
    id: sqliteText("id").primaryKey(),
    warehouseId: sqliteText("warehouse_id").notNull(),
    binId: sqliteText("bin_id"),
    locationId: sqliteText("location_id").notNull(),
  });
}

function createPgsqlInvLocations() {
  return pgTable("inv_locations", {
    id: pgText("id").primaryKey(),
    warehouseId: pgText("warehouse_id").notNull(),
    binId: pgText("bin_id"),
    locationId: pgText("location_id").notNull(),
  });
}

function createSqliteInvReceipts() {
  return sqliteTable("inv_receipts", {
    id: entityIdColumn("sqlite", "id").primaryKey(),
    itemId: sqliteText("item_id").notNull(),
    locationRowId: sqliteText("location_row_id").notNull(),
    lotId: sqliteText("lot_id").notNull(),
    qty: sqliteText("qty").notNull(),
    unit: sqliteText("unit").notNull(),
    qtyBase: sqliteText("qty_base").notNull(),
    unitCost: sqliteText("unit_cost").notNull(),
    currency: sqliteText("currency").notNull(),
    expiresAt: sqliteText("expires_at"),
    receivedAt: sqliteText("received_at").notNull(),
    idempotencyKey: sqliteText("idempotency_key").notNull().unique(),
  });
}

function createPgsqlInvReceipts() {
  return pgTable("inv_receipts", {
    id: entityIdColumn("pgsql", "id").primaryKey(),
    itemId: pgText("item_id").notNull(),
    locationRowId: pgText("location_row_id").notNull(),
    lotId: pgText("lot_id").notNull(),
    qty: pgText("qty").notNull(),
    unit: pgText("unit").notNull(),
    qtyBase: pgText("qty_base").notNull(),
    unitCost: pgText("unit_cost").notNull(),
    currency: pgVarchar("currency", { length: 16 }).notNull(),
    expiresAt: pgText("expires_at"),
    receivedAt: pgText("received_at").notNull(),
    idempotencyKey: pgText("idempotency_key").notNull().unique(),
  });
}

function createSqliteInvIssues() {
  return sqliteTable("inv_issues", {
    id: entityIdColumn("sqlite", "id").primaryKey(),
    itemId: sqliteText("item_id").notNull(),
    locationRowId: sqliteText("location_row_id").notNull(),
    lotId: sqliteText("lot_id").notNull(),
    qty: sqliteText("qty").notNull(),
    unit: sqliteText("unit").notNull(),
    qtyBase: sqliteText("qty_base").notNull(),
    currency: sqliteText("currency").notNull(),
    totalCost: sqliteText("total_cost").notNull(),
    idempotencyKey: sqliteText("idempotency_key").notNull().unique(),
  });
}

function createPgsqlInvIssues() {
  return pgTable("inv_issues", {
    id: entityIdColumn("pgsql", "id").primaryKey(),
    itemId: pgText("item_id").notNull(),
    locationRowId: pgText("location_row_id").notNull(),
    lotId: pgText("lot_id").notNull(),
    qty: pgText("qty").notNull(),
    unit: pgText("unit").notNull(),
    qtyBase: pgText("qty_base").notNull(),
    currency: pgVarchar("currency", { length: 16 }).notNull(),
    totalCost: pgText("total_cost").notNull(),
    idempotencyKey: pgText("idempotency_key").notNull().unique(),
  });
}

function createSqliteSchema() {
  const appTables = createSqliteAppTables();
  const rbac = createRbacTables("sqlite");
  const epoch = createEpochTables("sqlite");
  const idempotency = createIdempotencyTables("sqlite");
  const outbox = createOutboxTables("sqlite");
  const stockLedger = createHashChainedLedgerTables("sqlite", "stock");
  const valuationLedger = createHashChainedLedgerTables("sqlite", "val");
  return {
    users: appTables.users,
    documents: appTables.documents,
    documentLines: createSqliteDocumentLines(),
    invItems: createSqliteInvItems(),
    invLocations: createSqliteInvLocations(),
    invReceipts: createSqliteInvReceipts(),
    invIssues: createSqliteInvIssues(),
    stockLedger,
    valuationLedger,
    valuationLayers: createValuationLayerTables("sqlite"),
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
    stockEntries: stockLedger.entries,
    stockSnapshots: stockLedger.snapshots,
    valEntries: valuationLedger.entries,
    valSnapshots: valuationLedger.snapshots,
  };
}

function createPgsqlSchema() {
  const appTables = createPgsqlAppTables();
  const rbac = createRbacTables("pgsql");
  const epoch = createEpochTables("pgsql");
  const idempotency = createIdempotencyTables("pgsql");
  const outbox = createOutboxTables("pgsql");
  const stockLedger = createHashChainedLedgerTables("pgsql", "stock");
  const valuationLedger = createHashChainedLedgerTables("pgsql", "val");
  return {
    users: appTables.users,
    documents: appTables.documents,
    documentLines: createPgsqlDocumentLines(),
    invItems: createPgsqlInvItems(),
    invLocations: createPgsqlInvLocations(),
    invReceipts: createPgsqlInvReceipts(),
    invIssues: createPgsqlInvIssues(),
    stockLedger,
    valuationLedger,
    valuationLayers: createValuationLayerTables("pgsql"),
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
    stockEntries: stockLedger.entries,
    stockSnapshots: stockLedger.snapshots,
    valEntries: valuationLedger.entries,
    valSnapshots: valuationLedger.snapshots,
  };
}

/** Query surface matches sqlite Drizzle; Postgres uses the same table names at runtime. */
const sqliteSchema = createSqliteSchema();
const runtimeSchema = dialect === "pgsql" ? createPgsqlSchema() : sqliteSchema;

export const users = runtimeSchema.users as typeof sqliteSchema.users;
export const documents = runtimeSchema.documents as typeof sqliteSchema.documents;
export const documentLines =
  runtimeSchema.documentLines as typeof sqliteSchema.documentLines;
export const invItems = runtimeSchema.invItems as typeof sqliteSchema.invItems;
export const invLocations =
  runtimeSchema.invLocations as typeof sqliteSchema.invLocations;
export const invReceipts =
  runtimeSchema.invReceipts as typeof sqliteSchema.invReceipts;
export const invIssues = runtimeSchema.invIssues as typeof sqliteSchema.invIssues;
export const stockLedgerTables =
  runtimeSchema.stockLedger as typeof sqliteSchema.stockLedger;
export const valuationLedgerTables =
  runtimeSchema.valuationLedger as typeof sqliteSchema.valuationLedger;
export const valuationLayers =
  runtimeSchema.valuationLayers as typeof sqliteSchema.valuationLayers;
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
export const stockEntries = stockLedgerTables.entries;
export const stockSnapshots = stockLedgerTables.snapshots;
export const valEntries = valuationLedgerTables.entries;
export const valSnapshots = valuationLedgerTables.snapshots;

export const appSchema = {
  users,
  documents,
  documentLines,
  invItems,
  invLocations,
  invReceipts,
  invIssues,
  stockEntries,
  stockSnapshots,
  valEntries,
  valSnapshots,
  valuationLayers,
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
