CREATE TABLE `app_demo_pricing_line_field_values` (
	`line_id` varchar(64) NOT NULL,
	`field_key` varchar(128) NOT NULL,
	`value` varchar(512) NOT NULL,
	`currency` varchar(16),
	CONSTRAINT `app_demo_pricing_line_field_values_line_id_field_key_pk` PRIMARY KEY(`line_id`,`field_key`)
);

CREATE TABLE `app_demo_pricing_line_modifiers` (
	`id` char(36) NOT NULL,
	`line_id` varchar(64) NOT NULL,
	`position` int NOT NULL,
	`kind` varchar(32) NOT NULL,
	`type` varchar(32) NOT NULL,
	`percent` varchar(32),
	`amount` varchar(64),
	`currency` varchar(16),
	CONSTRAINT `app_demo_pricing_line_modifiers_id` PRIMARY KEY(`id`)
);
