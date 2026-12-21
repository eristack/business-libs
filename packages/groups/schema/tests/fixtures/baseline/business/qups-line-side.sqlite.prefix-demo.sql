CREATE TABLE `app_demo_pricing_line_field_values` (
	`line_id` text NOT NULL,
	`field_key` text NOT NULL,
	`value` text NOT NULL,
	`currency` text,
	PRIMARY KEY(`line_id`, `field_key`)
);

CREATE TABLE `app_demo_pricing_line_modifiers` (
	`id` text PRIMARY KEY NOT NULL,
	`line_id` text NOT NULL,
	`position` integer NOT NULL,
	`kind` text NOT NULL,
	`type` text NOT NULL,
	`percent` text,
	`amount` text,
	`currency` text
);
