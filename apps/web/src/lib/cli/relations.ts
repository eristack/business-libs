// Links the generated code follows. The database has no foreign keys: ids are app-owned.
export type Relation = readonly [
  fromTable: string,
  fromColumn: string,
  toTable: string,
  toColumn: string,
];

export const RELATIONS: readonly Relation[] = [
  ["jwt_auth_credentials", "subject", "app_users", "id"],
  ["jwt_auth_refresh_tokens", "subject", "app_users", "id"],
  ["rbac_subject_roles", "subject", "app_users", "id"],
  ["rbac_subject_roles", "role", "rbac_roles", "name"],
  ["rbac_role_permissions", "role", "rbac_roles", "name"],
  ["rbac_role_permissions", "permission", "rbac_permissions", "name"],
  ["rbac_subject_permissions", "subject", "app_users", "id"],
  ["rbac_subject_permissions", "permission", "rbac_permissions", "name"],
  ["document_lines", "document_id", "app_documents", "id"],
  ["doc_number_sequences", "format_id", "doc_number_formats", "id"],
  ["oauth_identities", "user_id", "app_users", "id"],
  ["magic_link_emails", "user_id", "app_users", "id"],
  ["magic_link_tokens", "user_id", "app_users", "id"],
  ["inv_receipts", "item_id", "inv_items", "id"],
  ["inv_receipts", "location_row_id", "inv_locations", "id"],
  ["inv_issues", "item_id", "inv_items", "id"],
  ["inv_issues", "location_row_id", "inv_locations", "id"],
  ["document_ledger_posts", "document_id", "app_documents", "id"],
  ["document_settlements", "document_id", "app_documents", "id"],
  ["document_settlements", "intent_id", "payment_manager_payment_intents", "id"],
  ["payment_manager_gateway_events", "intent_id", "payment_manager_payment_intents", "id"],
  ["payment_manager_payment_intents", "owner_id", "app_users", "id"],
  ["comms_delivery_events", "message_id", "comms_messages", "id"],
  ["outbox_messages", "aggregate_id", "app_documents", "id"],
  ["hcl_snapshots", "chain_id", "hcl_entries", "chain_id"],
  ["stock_snapshots", "chain_id", "stock_entries", "chain_id"],
  ["val_snapshots", "chain_id", "val_entries", "chain_id"],
];

export function relationsOf(table: string, present: ReadonlySet<string>) {
  const pointsTo = RELATIONS.filter(
    ([from, , to]) => from === table && present.has(to),
  );
  const usedBy = RELATIONS.filter(
    ([from, , to]) => to === table && present.has(from),
  );
  const related = new Set<string>();
  for (const [, , to] of pointsTo) related.add(to);
  for (const [from] of usedBy) related.add(from);
  related.delete(table);
  return { pointsTo, related, usedBy };
}
