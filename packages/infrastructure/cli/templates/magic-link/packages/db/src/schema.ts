import { resolveAppDbDialect } from "@eristack/drizzle";
import { createCredentialsTable, createRefreshTokenTable } from "@eristack/access/jwt-auth/drizzle";
import { createRbacTables } from "@eristack/access/rbac/drizzle";
import { createCommsTables } from "@eristack/messaging/comms/drizzle";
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
function createSqliteMagicLinkTables() {
  return {
    emails: sqliteTable("magic_link_emails", {
      email: sqliteText("email").primaryKey(),
      userId: sqliteText("user_id").notNull(),
    }),
    tokens: sqliteTable("magic_link_tokens", {
      id: entityIdColumn("sqlite", "id").primaryKey(),
      userId: sqliteText("user_id").notNull(),
      tokenHash: sqliteText("token_hash").notNull(),
      expiresAt: sqliteText("expires_at").notNull(),
      consumedAt: sqliteText("consumed_at"),
    }),
  };
}

function createPgsqlMagicLinkTables() {
  return {
    emails: pgTable("magic_link_emails", {
      email: pgText("email").primaryKey(),
      userId: pgText("user_id").notNull(),
    }),
    tokens: pgTable("magic_link_tokens", {
      id: entityIdColumn("pgsql", "id").primaryKey(),
      userId: pgText("user_id").notNull(),
      tokenHash: pgText("token_hash").notNull(),
      expiresAt: pgText("expires_at").notNull(),
      consumedAt: pgText("consumed_at"),
    }),
  };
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
  const comms = createCommsTables("sqlite");
  const magic = createSqliteMagicLinkTables();
  return {
    users: appTables.users,
    documents: appTables.documents,
    documentLines: createSqliteDocumentLines(),
    comms,
    commsMessages: comms.messages,
    commsDeliveryEvents: comms.deliveryEvents,
    magicLinkEmails: magic.emails,
    magicLinkTokens: magic.tokens,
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
  const comms = createCommsTables("pgsql");
  const magic = createPgsqlMagicLinkTables();
  return {
    users: appTables.users,
    documents: appTables.documents,
    documentLines: createPgsqlDocumentLines(),
    comms,
    commsMessages: comms.messages,
    commsDeliveryEvents: comms.deliveryEvents,
    magicLinkEmails: magic.emails,
    magicLinkTokens: magic.tokens,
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
export const comms = runtimeSchema.comms as typeof sqliteSchema.comms;
export const commsMessages =
  runtimeSchema.commsMessages as typeof sqliteSchema.commsMessages;
export const commsDeliveryEvents =
  runtimeSchema.commsDeliveryEvents as typeof sqliteSchema.commsDeliveryEvents;
export const magicLinkEmails =
  runtimeSchema.magicLinkEmails as typeof sqliteSchema.magicLinkEmails;
export const magicLinkTokens =
  runtimeSchema.magicLinkTokens as typeof sqliteSchema.magicLinkTokens;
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
  comms,
  commsMessages,
  commsDeliveryEvents,
  magicLinkEmails,
  magicLinkTokens,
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
