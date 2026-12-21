CREATE TABLE `app_demo_pricing_fields` (
	`id` char(36) NOT NULL,
	`profile_id` varchar(64) NOT NULL,
	`key` varchar(128) NOT NULL,
	`label` varchar(255),
	`kind` varchar(32) NOT NULL,
	`role` varchar(32) NOT NULL,
	`enabled` boolean NOT NULL,
	`required` boolean,
	`position` int NOT NULL,
	CONSTRAINT `app_demo_pricing_fields_id` PRIMARY KEY(`id`)
);

CREATE TABLE `app_demo_pricing_profile_modifier_kinds` (
	`profile_id` varchar(64) NOT NULL,
	`kind` varchar(32) NOT NULL,
	CONSTRAINT `app_demo_pricing_profile_modifier_kinds_profile_id_kind_pk` PRIMARY KEY(`profile_id`,`kind`)
);

CREATE TABLE `app_demo_pricing_profiles` (
	`id` char(36) NOT NULL,
	`entity_key` varchar(255) NOT NULL,
	`default_truth` varchar(64) NOT NULL,
	`default_currency_code` varchar(16) NOT NULL,
	`default_tax_rate_percent` varchar(32),
	`default_tax_mode` varchar(32),
	`active` boolean NOT NULL,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `app_demo_pricing_profiles_id` PRIMARY KEY(`id`)
);
