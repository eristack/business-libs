CREATE TABLE "doc_number_formats" (
	"id" uuid PRIMARY KEY NOT NULL,
	"entity_key" text NOT NULL,
	"pattern" text NOT NULL,
	"reset" text NOT NULL,
	"prefix" text,
	"timezone" text,
	"active" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "doc_number_sequences" (
	"id" uuid PRIMARY KEY NOT NULL,
	"format_id" text NOT NULL,
	"period_key" text NOT NULL,
	"scope" text DEFAULT '' NOT NULL,
	"current_value" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_lines" (
	"id" uuid PRIMARY KEY NOT NULL,
	"document_id" text NOT NULL,
	"line_no" integer NOT NULL,
	"truth" text NOT NULL,
	"quantity" text NOT NULL,
	"quantity_ratio_numerator" text,
	"quantity_ratio_denominator" text,
	"currency" varchar(16) NOT NULL,
	"unit_price_amount" numeric,
	"subtotal_amount" numeric,
	"tax_amount" numeric,
	"net_amount" numeric,
	"gross_amount" numeric,
	"tax_rate_percent" text,
	"tax_mode" text
);
--> statement-breakpoint
CREATE TABLE "app_documents" (
	"id" uuid PRIMARY KEY NOT NULL,
	"number" text NOT NULL,
	"customer_id" text NOT NULL,
	"currency" text NOT NULL,
	"status" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"idempotency_key" text NOT NULL,
	CONSTRAINT "app_documents_number_unique" UNIQUE("number"),
	CONSTRAINT "app_documents_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "epoch_counters" (
	"scope" text PRIMARY KEY NOT NULL,
	"value" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "idempotency_records" (
	"storage_key" text PRIMARY KEY NOT NULL,
	"state" text NOT NULL,
	"request_hash" text NOT NULL,
	"response_json" text,
	"error_message" text,
	"lease_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jwt_auth_credentials" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"disabled_at" timestamp with time zone,
	CONSTRAINT "jwt_auth_credentials_subject_unique" UNIQUE("subject"),
	CONSTRAINT "jwt_auth_credentials_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "jwt_auth_refresh_tokens" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"token_hash" text NOT NULL,
	"family_id" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"replaced_by_token_id" text,
	"claims" jsonb,
	CONSTRAINT "jwt_auth_refresh_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "outbox_messages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"aggregate_type" text NOT NULL,
	"aggregate_id" text NOT NULL,
	"message_type" text NOT NULL,
	"payload_json" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"status" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rbac_permissions" (
	"name" text PRIMARY KEY NOT NULL,
	"description" text
);
--> statement-breakpoint
CREATE TABLE "rbac_role_permissions" (
	"role" text NOT NULL,
	"permission" text NOT NULL,
	CONSTRAINT "rbac_role_permissions_role_permission_pk" PRIMARY KEY("role","permission")
);
--> statement-breakpoint
CREATE TABLE "rbac_roles" (
	"name" text PRIMARY KEY NOT NULL,
	"description" text
);
--> statement-breakpoint
CREATE TABLE "rbac_subject_permissions" (
	"subject" text NOT NULL,
	"permission" text NOT NULL,
	CONSTRAINT "rbac_subject_permissions_subject_permission_pk" PRIMARY KEY("subject","permission")
);
--> statement-breakpoint
CREATE TABLE "rbac_subject_roles" (
	"subject" text NOT NULL,
	"role" text NOT NULL,
	CONSTRAINT "rbac_subject_roles_subject_role_pk" PRIMARY KEY("subject","role")
);
--> statement-breakpoint
CREATE TABLE "app_users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"display_name" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "doc_number_sequences_format_period_scope_uidx" ON "doc_number_sequences" USING btree ("format_id","period_key","scope");--> statement-breakpoint
CREATE UNIQUE INDEX "idempotency_records_key_uq" ON "idempotency_records" USING btree ("storage_key");--> statement-breakpoint
CREATE UNIQUE INDEX "outbox_idem_uq" ON "outbox_messages" USING btree ("idempotency_key");
--> statement-breakpoint
CREATE TABLE "inv_items" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"uom" text NOT NULL,
	"standard_unit_cost" text
);
--> statement-breakpoint
CREATE TABLE "inv_locations" (
	"id" text PRIMARY KEY NOT NULL,
	"warehouse_id" text NOT NULL,
	"bin_id" text,
	"location_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inv_receipts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"item_id" text NOT NULL,
	"location_row_id" text NOT NULL,
	"lot_id" text NOT NULL,
	"qty" text NOT NULL,
	"unit" text NOT NULL,
	"qty_base" text NOT NULL,
	"unit_cost" text NOT NULL,
	"currency" varchar(16) NOT NULL,
	"expires_at" text,
	"received_at" text NOT NULL,
	"idempotency_key" text NOT NULL,
	CONSTRAINT "inv_receipts_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "inv_issues" (
	"id" uuid PRIMARY KEY NOT NULL,
	"item_id" text NOT NULL,
	"location_row_id" text NOT NULL,
	"lot_id" text NOT NULL,
	"qty" text NOT NULL,
	"unit" text NOT NULL,
	"qty_base" text NOT NULL,
	"currency" varchar(16) NOT NULL,
	"total_cost" text NOT NULL,
	"idempotency_key" text NOT NULL,
	CONSTRAINT "inv_issues_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "stock_entries" (
	"id" uuid PRIMARY KEY NOT NULL,
	"chain_id" text NOT NULL,
	"sequence" integer NOT NULL,
	"opening_balance" text NOT NULL,
	"in_amount" text NOT NULL,
	"out_amount" text NOT NULL,
	"adjustment" text NOT NULL,
	"closing_balance" text NOT NULL,
	"entry_type" text NOT NULL,
	"entry_type_id" text NOT NULL,
	"occurred_at" text NOT NULL,
	"prev_hash" text,
	"entry_hash" text NOT NULL,
	"meta_json" text,
	"idempotency_key" text
);
--> statement-breakpoint
CREATE TABLE "stock_snapshots" (
	"chain_id" text PRIMARY KEY NOT NULL,
	"sequence" integer NOT NULL,
	"balance" text NOT NULL,
	"entry_hash" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "val_entries" (
	"id" uuid PRIMARY KEY NOT NULL,
	"chain_id" text NOT NULL,
	"sequence" integer NOT NULL,
	"opening_balance" text NOT NULL,
	"in_amount" text NOT NULL,
	"out_amount" text NOT NULL,
	"adjustment" text NOT NULL,
	"closing_balance" text NOT NULL,
	"entry_type" text NOT NULL,
	"entry_type_id" text NOT NULL,
	"occurred_at" text NOT NULL,
	"prev_hash" text,
	"entry_hash" text NOT NULL,
	"meta_json" text,
	"idempotency_key" text
);
--> statement-breakpoint
CREATE TABLE "val_snapshots" (
	"chain_id" text PRIMARY KEY NOT NULL,
	"sequence" integer NOT NULL,
	"balance" text NOT NULL,
	"entry_hash" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "val_cost_layers" (
	"key_id" text NOT NULL,
	"id" uuid NOT NULL,
	"qty" text NOT NULL,
	"unit_cost_amount" numeric,
	"currency" varchar(16) NOT NULL,
	"received_at" text NOT NULL,
	"expires_at" text,
	"sort" integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "stock_entries_chain_seq_uq" ON "stock_entries" USING btree ("chain_id","sequence");--> statement-breakpoint
CREATE UNIQUE INDEX "stock_entries_idem_uq" ON "stock_entries" USING btree ("chain_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "val_entries_chain_seq_uq" ON "val_entries" USING btree ("chain_id","sequence");--> statement-breakpoint
CREATE UNIQUE INDEX "val_entries_idem_uq" ON "val_entries" USING btree ("chain_id","idempotency_key");