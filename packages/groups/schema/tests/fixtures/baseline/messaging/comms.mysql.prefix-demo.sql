CREATE TABLE `app_demo_delivery_events` (
	`id` char(36) NOT NULL,
	`vendor` varchar(64) NOT NULL,
	`event_type` varchar(128) NOT NULL,
	`provider_event_id` varchar(255),
	`message_id` varchar(36),
	`payload_json` text NOT NULL,
	`received_at` datetime NOT NULL,
	CONSTRAINT `app_demo_delivery_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `app_demo_delivery_evt_uq` UNIQUE(`vendor`,`provider_event_id`)
);

CREATE TABLE `app_demo_messages` (
	`id` char(36) NOT NULL,
	`channel` varchar(16) NOT NULL,
	`vendor` varchar(64) NOT NULL,
	`idempotency_key` varchar(255) NOT NULL,
	`status` varchar(32) NOT NULL,
	`to` varchar(255) NOT NULL,
	`subject` varchar(512),
	`provider_message_id` varchar(255),
	`metadata_json` text,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `app_demo_messages_id` PRIMARY KEY(`id`),
	CONSTRAINT `app_demo_msg_idem_uq` UNIQUE(`vendor`,`idempotency_key`)
);
