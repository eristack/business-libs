CREATE TABLE `payment_manager_gateway_events` (
	`id` char(36) NOT NULL,
	`gateway` varchar(64) NOT NULL,
	`event_type` varchar(128) NOT NULL,
	`gateway_event_id` varchar(255),
	`payload_json` text NOT NULL,
	`intent_id` varchar(36),
	`received_at` datetime NOT NULL,
	CONSTRAINT `payment_manager_gateway_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `payment_manager_gateway_evt_uq` UNIQUE(`gateway`,`gateway_event_id`)
);

CREATE TABLE `payment_manager_payment_intents` (
	`id` char(36) NOT NULL,
	`status` varchar(32) NOT NULL,
	`gateway` varchar(64) NOT NULL,
	`idempotency_key` varchar(255) NOT NULL,
	`amount_json` text NOT NULL,
	`gateway_intent_id` varchar(255),
	`client_secret` text,
	`metadata_json` text,
	`owner_id` varchar(255),
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `payment_manager_payment_intents_id` PRIMARY KEY(`id`),
	CONSTRAINT `payment_manager_intent_idem_uq` UNIQUE(`gateway`,`idempotency_key`)
);
