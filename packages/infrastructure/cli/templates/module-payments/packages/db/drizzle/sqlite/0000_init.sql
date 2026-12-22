CREATE TABLE `doc_number_formats` (
	`id` text PRIMARY KEY NOT NULL,
	`entity_key` text NOT NULL,
	`pattern` text NOT NULL,
	`reset` text NOT NULL,
	`prefix` text,
	`timezone` text,
	`active` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `doc_number_sequences` (
	`id` text PRIMARY KEY NOT NULL,
	`format_id` text NOT NULL,
	`period_key` text NOT NULL,
	`scope` text DEFAULT '' NOT NULL,
	`current_value` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `doc_number_sequences_format_period_scope_uidx` ON `doc_number_sequences` (`format_id`,`period_key`,`scope`);--> statement-breakpoint
CREATE TABLE `document_lines` (
	`id` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`line_no` integer NOT NULL,
	`truth` text NOT NULL,
	`quantity` text NOT NULL,
	`quantity_ratio_numerator` text,
	`quantity_ratio_denominator` text,
	`currency` text NOT NULL,
	`unit_price_amount` text,
	`subtotal_amount` text,
	`tax_amount` text,
	`net_amount` text,
	`gross_amount` text,
	`tax_rate_percent` text,
	`tax_mode` text
);
--> statement-breakpoint
CREATE TABLE `app_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`number` text NOT NULL,
	`customer_id` text NOT NULL,
	`currency` text NOT NULL,
	`status` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`idempotency_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_documents_number_unique` ON `app_documents` (`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `app_documents_idempotency_key_unique` ON `app_documents` (`idempotency_key`);--> statement-breakpoint
CREATE TABLE `epoch_counters` (
	`scope` text PRIMARY KEY NOT NULL,
	`value` integer DEFAULT 0 NOT NULL,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `idempotency_records` (
	`storage_key` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`request_hash` text NOT NULL,
	`response_json` text,
	`error_message` text,
	`lease_expires_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idempotency_records_key_uq` ON `idempotency_records` (`storage_key`);--> statement-breakpoint
CREATE TABLE `jwt_auth_credentials` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`username` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`disabled_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `jwt_auth_credentials_subject_unique` ON `jwt_auth_credentials` (`subject`);--> statement-breakpoint
CREATE UNIQUE INDEX `jwt_auth_credentials_username_unique` ON `jwt_auth_credentials` (`username`);--> statement-breakpoint
CREATE TABLE `jwt_auth_refresh_tokens` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`token_hash` text NOT NULL,
	`family_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`revoked_at` integer,
	`created_at` integer NOT NULL,
	`replaced_by_token_id` text,
	`claims` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `jwt_auth_refresh_tokens_token_hash_unique` ON `jwt_auth_refresh_tokens` (`token_hash`);--> statement-breakpoint
CREATE TABLE `outbox_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`aggregate_type` text NOT NULL,
	`aggregate_id` text NOT NULL,
	`message_type` text NOT NULL,
	`payload_json` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`status` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_idem_uq` ON `outbox_messages` (`idempotency_key`);--> statement-breakpoint
CREATE TABLE `rbac_permissions` (
	`name` text PRIMARY KEY NOT NULL,
	`description` text
);
--> statement-breakpoint
CREATE TABLE `rbac_role_permissions` (
	`role` text NOT NULL,
	`permission` text NOT NULL,
	PRIMARY KEY(`role`, `permission`)
);
--> statement-breakpoint
CREATE TABLE `rbac_roles` (
	`name` text PRIMARY KEY NOT NULL,
	`description` text
);
--> statement-breakpoint
CREATE TABLE `rbac_subject_permissions` (
	`subject` text NOT NULL,
	`permission` text NOT NULL,
	PRIMARY KEY(`subject`, `permission`)
);
--> statement-breakpoint
CREATE TABLE `rbac_subject_roles` (
	`subject` text NOT NULL,
	`role` text NOT NULL,
	PRIMARY KEY(`subject`, `role`)
);
--> statement-breakpoint
CREATE TABLE `app_users` (
	`id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `payment_manager_payment_intents` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`gateway` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`amount_json` text NOT NULL,
	`gateway_intent_id` text,
	`client_secret` text,
	`metadata_json` text,
	`owner_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_manager_intent_idem_uq` ON `payment_manager_payment_intents` (`gateway`,`idempotency_key`);--> statement-breakpoint
CREATE TABLE `payment_manager_gateway_events` (
	`id` text PRIMARY KEY NOT NULL,
	`gateway` text NOT NULL,
	`event_type` text NOT NULL,
	`gateway_event_id` text,
	`payload_json` text NOT NULL,
	`intent_id` text,
	`received_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_manager_gateway_evt_uq` ON `payment_manager_gateway_events` (`gateway`,`gateway_event_id`);--> statement-breakpoint
CREATE TABLE `document_settlements` (
	`id` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`intent_id` text NOT NULL,
	`currency` text NOT NULL,
	`amount` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_settlements_intent_uq` ON `document_settlements` (`intent_id`);
