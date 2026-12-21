CREATE TABLE `app_demo_doc_number_formats` (
	`id` char(36) NOT NULL,
	`entity_key` varchar(255) NOT NULL,
	`pattern` varchar(512) NOT NULL,
	`reset` varchar(32) NOT NULL,
	`prefix` varchar(128),
	`timezone` varchar(64),
	`active` boolean NOT NULL,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `app_demo_doc_number_formats_id` PRIMARY KEY(`id`)
);

CREATE TABLE `app_demo_doc_number_sequences` (
	`id` char(36) NOT NULL,
	`format_id` varchar(64) NOT NULL,
	`period_key` varchar(32) NOT NULL,
	`scope` varchar(64) NOT NULL DEFAULT '',
	`current_value` int NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `app_demo_doc_number_sequences_id` PRIMARY KEY(`id`),
	CONSTRAINT `app_demo_doc_number_sequences_format_period_scope_uidx` UNIQUE(`format_id`,`period_key`,`scope`)
);
