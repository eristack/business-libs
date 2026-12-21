CREATE TABLE `outbox_messages` (
	`id` char(36) NOT NULL,
	`aggregate_type` varchar(128) NOT NULL,
	`aggregate_id` varchar(191) NOT NULL,
	`message_type` varchar(128) NOT NULL,
	`payload_json` text NOT NULL,
	`idempotency_key` varchar(255) NOT NULL,
	`status` varchar(32) NOT NULL,
	`attempts` int NOT NULL DEFAULT 0,
	`last_error` text,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `outbox_messages_id` PRIMARY KEY(`id`),
	CONSTRAINT `outbox_idem_uq` UNIQUE(`idempotency_key`)
);
