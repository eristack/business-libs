import { defineTableSet, normalizeTableSet } from "../../src/db/index.js";
import { manifestTableDefs } from "./manifest-tables.js";

export interface PrismaManifestArea {
  readonly package: string;
  readonly area: string;
  readonly tableKeys: readonly string[];
  readonly modelNames: Readonly<Record<string, string>>;
}

const areas: PrismaManifestArea[] = [
  {
    package: "access",
    area: "jwt-auth",
    tableKeys: ["credentials", "refreshTokens"],
    modelNames: {
      credentials: "EristackJwtAuthCredential",
      refreshTokens: "EristackJwtAuthRefreshToken",
    },
  },
  {
    package: "access",
    area: "oauth",
    tableKeys: [
      "pendingLogins",
      "providerAccessTokens",
      "providerAuthorizationCodes",
      "providerClients",
    ],
    modelNames: {
      pendingLogins: "EristackOAuthPendingLogin",
      providerClients: "EristackOAuthProviderClient",
      providerAuthorizationCodes: "EristackOAuthProviderAuthorizationCode",
      providerAccessTokens: "EristackOAuthProviderAccessToken",
    },
  },
  {
    package: "access",
    area: "rbac",
    tableKeys: [
      "permissions",
      "roles",
      "rolePermissions",
      "subjectRoles",
      "subjectPermissions",
    ],
    modelNames: {
      permissions: "EristackRbacPermission",
      roles: "EristackRbacRole",
      rolePermissions: "EristackRbacRolePermission",
      subjectRoles: "EristackRbacSubjectRole",
      subjectPermissions: "EristackRbacSubjectPermission",
    },
  },
  {
    package: "business",
    area: "doc-number",
    tableKeys: ["formats", "sequences"],
    modelNames: {
      formats: "EristackDocNumberFormat",
      sequences: "EristackDocNumberSequence",
    },
  },
  {
    package: "business",
    area: "hash-chained-ledger",
    tableKeys: ["entries", "snapshots"],
    modelNames: {
      entries: "EristackHclEntry",
      snapshots: "EristackHclSnapshot",
    },
  },
  {
    package: "business",
    area: "qups-line-side",
    tableKeys: ["lineModifiers", "lineFieldValues"],
    modelNames: {
      lineModifiers: "EristackQupsPricingLineModifier",
      lineFieldValues: "EristackQupsPricingLineFieldValue",
    },
  },
  {
    package: "business",
    area: "qups-profile",
    tableKeys: ["profiles", "fields", "profileModifierKinds"],
    modelNames: {
      profiles: "EristackQupsPricingProfile",
      fields: "EristackQupsPricingField",
      profileModifierKinds: "EristackQupsPricingProfileModifierKind",
    },
  },
  {
    package: "business",
    area: "valuations",
    tableKeys: ["costLayers"],
    modelNames: {
      costLayers: "EristackValCostLayer",
    },
  },
  {
    package: "files",
    area: "file-manager",
    tableKeys: ["files"],
    modelNames: {
      files: "EristackFileManagerFile",
    },
  },
  {
    package: "messaging",
    area: "comms",
    tableKeys: ["messages", "deliveryEvents"],
    modelNames: {
      messages: "EristackCommsMessage",
      deliveryEvents: "EristackCommsDeliveryEvent",
    },
  },
  {
    package: "payments",
    area: "payment-manager",
    tableKeys: ["paymentIntents", "gatewayEvents"],
    modelNames: {
      paymentIntents: "EristackPaymentManagerPaymentIntent",
      gatewayEvents: "EristackPaymentManagerGatewayEvent",
    },
  },
  {
    package: "runtime",
    area: "epoch",
    tableKeys: ["counters"],
    modelNames: {
      counters: "EristackEpochCounter",
    },
  },
  {
    package: "runtime",
    area: "idempotency",
    tableKeys: ["records"],
    modelNames: {
      records: "EristackIdempotencyRecord",
    },
  },
  {
    package: "runtime",
    area: "outbox",
    tableKeys: ["messages"],
    modelNames: {
      messages: "EristackOutboxMessage",
    },
  },
  {
    package: "runtime",
    area: "store",
    tableKeys: ["documents"],
    modelNames: {
      documents: "EristackBackseatDocument",
    },
  },
];

const tableByCanonical: Record<string, keyof typeof manifestTableDefs> = {
  credentials: "jwt_auth_credentials",
  refreshTokens: "jwt_auth_refresh_tokens",
  pendingLogins: "oauth_pending_logins",
  providerAccessTokens: "oauth_provider_access_tokens",
  providerAuthorizationCodes: "oauth_provider_authorization_codes",
  providerClients: "oauth_provider_clients",
  permissions: "rbac_permissions",
  roles: "rbac_roles",
  rolePermissions: "rbac_role_permissions",
  subjectRoles: "rbac_subject_roles",
  subjectPermissions: "rbac_subject_permissions",
  formats: "doc_number_formats",
  sequences: "doc_number_sequences",
  entries: "hcl_entries",
  snapshots: "hcl_snapshots",
  lineModifiers: "qups_pricing_line_modifiers",
  lineFieldValues: "qups_pricing_line_field_values",
  profiles: "qups_pricing_profiles",
  fields: "qups_pricing_fields",
  profileModifierKinds: "qups_pricing_profile_modifier_kinds",
  costLayers: "val_cost_layers",
  files: "file_manager_files",
  commsMessages: "comms_messages",
  deliveryEvents: "comms_delivery_events",
  paymentIntents: "payment_manager_payment_intents",
  gatewayEvents: "payment_manager_gateway_events",
  counters: "epoch_counters",
  records: "idempotency_records",
  outboxMessages: "outbox_messages",
  documents: "backseat_documents",
};

export function buildTableSetIr(area: PrismaManifestArea) {
  const tables: Record<string, (typeof manifestTableDefs)[keyof typeof manifestTableDefs]> =
    {};
  for (const key of area.tableKeys) {
    const lookupKey =
      key === "messages" && area.area === "outbox"
        ? "outboxMessages"
        : key === "messages"
          ? "commsMessages"
          : key;
    const canonical = tableByCanonical[lookupKey];
    if (canonical === undefined) {
      throw new Error(`No manifest table for key ${key} (${area.area})`);
    }
    tables[key] = manifestTableDefs[canonical];
  }
  return normalizeTableSet(
    defineTableSet({
      area: area.area,
      prefix: { param: "prefix", default: "" },
      tables,
    }),
  );
}

export const prismaManifestAreas = areas;