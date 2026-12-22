import { resolveAppDbDialect } from "@eristack/drizzle";
import { createCredentialsTable, createRefreshTokenTable } from "@eristack/access/jwt-auth/drizzle";
import { createOAuthTables } from "@eristack/access/oauth/drizzle";
import { createRbacTables } from "@eristack/access/rbac/drizzle";
import {
  createDocNumberFormatTable,
  createDocNumberSequenceTable,
} from "@eristack/business/doc-number/drizzle";
import { entityIdColumn } from "@eristack/primitives/entity-id/drizzle";
import { createEpochTables } from "@eristack/runtime/epoch/drizzle";
import { createIdempotencyTables } from "@eristack/runtime/idempotency/drizzle";
import { createOutboxTables } from "@eristack/runtime/outbox/drizzle";
import {
  integer as pgInteger,
  numeric as pgNumeric,
  pgTable,
  text as pgText,
  uniqueIndex as pgUniqueIndex,
  varchar as pgVarchar,
} from "drizzle-orm/pg-core";
import {
  integer as sqliteInteger,
  sqliteTable,
  text as sqliteText,
  uniqueIndex as sqliteUniqueIndex,
} from "drizzle-orm/sqlite-core";
import {
  createPgsqlAppTables,
  createSqliteAppTables,
} from "./generated/drizzle/app.generated.js";

export const dialect = resolveAppDbDialect();

/** Hand-written QUPS line columns: generated d.ts for qupsLineColumns is a dialect union. */
function createSqliteOauthIdentities() {
  return sqliteTable(
    "oauth_identities",
    {
      id: entityIdColumn("sqlite", "id").primaryKey(),
      provider: sqliteText("provider").notNull(),
      subject: sqliteText("subject").notNull(),
      userId: sqliteText("user_id").notNull(),
    },
    (table) => [sqliteUniqueIndex("oauth_identities_provider_subject_uidx").on(table.provider, table.subject)],
  );
}

function createPgsqlOauthIdentities() {
  return pgTable(
    "oauth_identities",
    {
      id: entityIdColumn("pgsql", "id").primaryKey(),
      provider: pgText("provider").notNull(),
      subject: pgText("subject").notNull(),
      userId: pgText("user_id").notNull(),
    },
    (table) => [pgUniqueIndex("oauth_identities_provider_subject_uidx").on(table.provider, table.subject)],
  );
}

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

function createSqliteSchema() {
  const appTables = createSqliteAppTables();
  const rbac = createRbacTables("sqlite");
  const epoch = createEpochTables("sqlite");
  const idempotency = createIdempotencyTables("sqlite");
  const outbox = createOutboxTables("sqlite");
  const oauth = createOAuthTables("sqlite");
  return {
    users: appTables.users,
    documents: appTables.documents,
    documentLines: createSqliteDocumentLines(),
    oauthPendingLogins: oauth.pendingLogins,
    oauthIdentities: createSqliteOauthIdentities(),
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
  };
}

function createPgsqlSchema() {
  const appTables = createPgsqlAppTables();
  const rbac = createRbacTables("pgsql");
  const epoch = createEpochTables("pgsql");
  const idempotency = createIdempotencyTables("pgsql");
  const outbox = createOutboxTables("pgsql");
  const oauth = createOAuthTables("pgsql");
  return {
    users: appTables.users,
    documents: appTables.documents,
    documentLines: createPgsqlDocumentLines(),
    oauthPendingLogins: oauth.pendingLogins,
    oauthIdentities: createPgsqlOauthIdentities(),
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
  };
}

/** Query surface matches sqlite Drizzle; Postgres uses the same table names at runtime. */
const sqliteSchema = createSqliteSchema();
const runtimeSchema = dialect === "pgsql" ? createPgsqlSchema() : sqliteSchema;

export const users = runtimeSchema.users as typeof sqliteSchema.users;
export const documents = runtimeSchema.documents as typeof sqliteSchema.documents;
export const documentLines =
  runtimeSchema.documentLines as typeof sqliteSchema.documentLines;
export const oauthPendingLogins =
  runtimeSchema.oauthPendingLogins as typeof sqliteSchema.oauthPendingLogins;
export const oauthIdentities =
  runtimeSchema.oauthIdentities as typeof sqliteSchema.oauthIdentities;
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

export const appSchema = {
  users,
  documents,
  documentLines,
  oauthPendingLogins,
  oauthIdentities,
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
