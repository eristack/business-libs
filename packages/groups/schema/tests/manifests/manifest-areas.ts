import {
  defineTable,
  defineTableSet,
  normalizeTable,
  normalizeTableSet,
  type TableIR,
  type TableSetIR,
} from "../../src/db/index.js";
import { manifestTableDefs } from "./manifest-tables.js";

function withName<T extends { name: string }>(def: T, name: string): T {
  return { ...def, name };
}

export const prefixAreaSets: Record<
  string,
  { defaultPrefix: string; demoPrefix: string; set: ReturnType<typeof defineTableSet> }
> = {
  epoch: {
    defaultPrefix: "epoch",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "epoch",
      prefix: { param: "prefix", default: "epoch" },
      tables: {
        counters: defineTable(withName(manifestTableDefs.epoch_counters, "{prefix}_counters")),
      },
    }),
  },
  idempotency: {
    defaultPrefix: "idempotency",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "idempotency",
      prefix: { param: "prefix", default: "idempotency" },
      tables: {
        records: defineTable({
          ...manifestTableDefs.idempotency_records,
          name: "{prefix}_records",
          indexes: [
            { name: "{prefix}_records_key_uq", columns: ["storageKey"], unique: true },
          ],
        }),
      },
    }),
  },
  outbox: {
    defaultPrefix: "outbox",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "outbox",
      prefix: { param: "prefix", default: "outbox" },
      tables: {
        messages: defineTable({
          ...manifestTableDefs.outbox_messages,
          name: "{prefix}_messages",
          indexes: [{ name: "{prefix}_idem_uq", columns: ["idempotencyKey"], unique: true }],
        }),
      },
    }),
  },
  store: {
    defaultPrefix: "backseat",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "store",
      prefix: { param: "prefix", default: "backseat" },
      tables: {
        documents: defineTable(withName(manifestTableDefs.backseat_documents, "{prefix}_documents")),
      },
    }),
  },
  comms: {
    defaultPrefix: "comms",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "comms",
      prefix: { param: "prefix", default: "comms" },
      tables: {
        messages: defineTable({
          ...manifestTableDefs.comms_messages,
          name: "{prefix}_messages",
          indexes: [
            { name: "{prefix}_msg_idem_uq", columns: ["vendor", "idempotencyKey"], unique: true },
          ],
        }),
        deliveryEvents: defineTable({
          ...manifestTableDefs.comms_delivery_events,
          name: "{prefix}_delivery_events",
          indexes: [
            { name: "{prefix}_delivery_evt_uq", columns: ["vendor", "providerEventId"], unique: true },
          ],
        }),
      },
    }),
  },
  "payment-manager": {
    defaultPrefix: "payment_manager",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "payment-manager",
      prefix: { param: "prefix", default: "payment_manager" },
      tables: {
        paymentIntents: defineTable({
          ...manifestTableDefs.payment_manager_payment_intents,
          name: "{prefix}_payment_intents",
          indexes: [
            { name: "{prefix}_intent_idem_uq", columns: ["gateway", "idempotencyKey"], unique: true },
          ],
        }),
        gatewayEvents: defineTable({
          ...manifestTableDefs.payment_manager_gateway_events,
          name: "{prefix}_gateway_events",
          indexes: [
            { name: "{prefix}_gateway_evt_uq", columns: ["gateway", "gatewayEventId"], unique: true },
          ],
        }),
      },
    }),
  },
  "file-manager": {
    defaultPrefix: "file_manager",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "file-manager",
      prefix: { param: "prefix", default: "file_manager" },
      tables: {
        files: defineTable({
          ...manifestTableDefs.file_manager_files,
          name: "{prefix}_files",
          indexes: [
            {
              name: "{prefix}_files_client_upload_uq",
              columns: ["namespace", "clientUploadId"],
              unique: true,
            },
          ],
        }),
      },
    }),
  },
  oauth: {
    defaultPrefix: "oauth",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "oauth",
      prefix: { param: "prefix", default: "oauth" },
      tables: {
        pendingLogins: defineTable(
          withName(manifestTableDefs.oauth_pending_logins, "{prefix}_pending_logins"),
        ),
        providerAccessTokens: defineTable(
          withName(manifestTableDefs.oauth_provider_access_tokens, "{prefix}_provider_access_tokens"),
        ),
        providerAuthorizationCodes: defineTable(
          withName(
            manifestTableDefs.oauth_provider_authorization_codes,
            "{prefix}_provider_authorization_codes",
          ),
        ),
        providerClients: defineTable(
          withName(manifestTableDefs.oauth_provider_clients, "{prefix}_provider_clients"),
        ),
      },
    }),
  },
  rbac: {
    defaultPrefix: "rbac",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "rbac",
      prefix: { param: "prefix", default: "rbac" },
      tables: {
        permissions: defineTable(withName(manifestTableDefs.rbac_permissions, "{prefix}_permissions")),
        roles: defineTable(withName(manifestTableDefs.rbac_roles, "{prefix}_roles")),
        rolePermissions: defineTable(
          withName(manifestTableDefs.rbac_role_permissions, "{prefix}_role_permissions"),
        ),
        subjectRoles: defineTable(withName(manifestTableDefs.rbac_subject_roles, "{prefix}_subject_roles")),
        subjectPermissions: defineTable(
          withName(manifestTableDefs.rbac_subject_permissions, "{prefix}_subject_permissions"),
        ),
      },
    }),
  },
  "hash-chained-ledger": {
    defaultPrefix: "hcl",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "hash-chained-ledger",
      prefix: { param: "prefix", default: "hcl" },
      tables: {
        entries: defineTable({
          ...manifestTableDefs.hcl_entries,
          name: "{prefix}_entries",
          indexes: [
            { name: "{prefix}_entries_chain_seq_uq", columns: ["chainId", "sequence"], unique: true },
            { name: "{prefix}_entries_idem_uq", columns: ["chainId", "idempotencyKey"], unique: true },
          ],
        }),
        snapshots: defineTable(withName(manifestTableDefs.hcl_snapshots, "{prefix}_snapshots")),
      },
    }),
  },
  "qups-profile": {
    defaultPrefix: "qups",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "qups-profile",
      prefix: { param: "prefix", default: "qups" },
      tables: {
        pricingProfiles: defineTable(
          withName(manifestTableDefs.qups_pricing_profiles, "{prefix}_pricing_profiles"),
        ),
        pricingFields: defineTable(
          withName(manifestTableDefs.qups_pricing_fields, "{prefix}_pricing_fields"),
        ),
        pricingProfileModifierKinds: defineTable(
          withName(
            manifestTableDefs.qups_pricing_profile_modifier_kinds,
            "{prefix}_pricing_profile_modifier_kinds",
          ),
        ),
      },
    }),
  },
  "qups-line-side": {
    defaultPrefix: "qups",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "qups-line-side",
      prefix: { param: "prefix", default: "qups" },
      tables: {
        pricingLineModifiers: defineTable(
          withName(manifestTableDefs.qups_pricing_line_modifiers, "{prefix}_pricing_line_modifiers"),
        ),
        pricingLineFieldValues: defineTable(
          withName(manifestTableDefs.qups_pricing_line_field_values, "{prefix}_pricing_line_field_values"),
        ),
      },
    }),
  },
  valuations: {
    defaultPrefix: "val",
    demoPrefix: "app_demo",
    set: defineTableSet({
      area: "valuations",
      prefix: { param: "prefix", default: "val" },
      tables: {
        costLayers: defineTable(withName(manifestTableDefs.val_cost_layers, "{prefix}_cost_layers")),
      },
    }),
  },
};

export function irForJwtAuth(demo: boolean): TableIR[] {
  const credName = demo ? "app_demo_jwt_auth_credentials" : "jwt_auth_credentials";
  const refreshName = demo ? "app_demo_jwt_auth_refresh_tokens" : "jwt_auth_refresh_tokens";
  return [
    normalizeTable(withName(manifestTableDefs.jwt_auth_credentials, credName)),
    normalizeTable(withName(manifestTableDefs.jwt_auth_refresh_tokens, refreshName)),
  ];
}

export function irForDocNumber(demo: boolean): TableIR[] {
  const formatName = demo ? "app_demo_doc_number_formats" : "doc_number_formats";
  const seqName = demo ? "app_demo_doc_number_sequences" : "doc_number_sequences";
  return [
    normalizeTable(withName(manifestTableDefs.doc_number_formats, formatName)),
    normalizeTable(manifestTableDefs.doc_number_sequences, { table: seqName }),
  ];
}

export function resolveAreaIr(area: string, demo: boolean): TableSetIR | TableIR[] {
  if (area === "jwt-auth") return irForJwtAuth(demo);
  if (area === "doc-number") return irForDocNumber(demo);
  const prefix = prefixAreaSets[area];
  if (!prefix) throw new Error(`Unknown area ${area}`);
  return normalizeTableSet(prefix.set, { prefix: demo ? prefix.demoPrefix : prefix.defaultPrefix });
}