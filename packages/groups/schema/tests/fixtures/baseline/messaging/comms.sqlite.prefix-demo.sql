CREATE TABLE `app_demo_delivery_events` (
	`id` text PRIMARY KEY NOT NULL,
	`vendor` text NOT NULL,
	`event_type` text NOT NULL,
	`provider_event_id` text,
	`message_id` text,
	`payload_json` text NOT NULL,
	`received_at` text NOT NULL
);

CREATE TABLE `app_demo_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`channel` text NOT NULL,
	`vendor` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`status` text NOT NULL,
	`to` text NOT NULL,
	`subject` text,
	`provider_message_id` text,
	`metadata_json` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);

CREATE UNIQUE INDEX `app_demo_delivery_evt_uq` ON `app_demo_delivery_events` (`vendor`,`provider_event_id`);

CREATE UNIQUE INDEX `app_demo_msg_idem_uq` ON `app_demo_messages` (`vendor`,`idempotency_key`);
