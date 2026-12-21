CREATE TABLE `app_demo_gateway_events` (
	`id` text PRIMARY KEY NOT NULL,
	`gateway` text NOT NULL,
	`event_type` text NOT NULL,
	`gateway_event_id` text,
	`payload_json` text NOT NULL,
	`intent_id` text,
	`received_at` text NOT NULL
);

CREATE TABLE `app_demo_payment_intents` (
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

CREATE UNIQUE INDEX `app_demo_gateway_evt_uq` ON `app_demo_gateway_events` (`gateway`,`gateway_event_id`);

CREATE UNIQUE INDEX `app_demo_intent_idem_uq` ON `app_demo_payment_intents` (`gateway`,`idempotency_key`);
