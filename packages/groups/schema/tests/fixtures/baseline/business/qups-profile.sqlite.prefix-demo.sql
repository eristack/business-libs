CREATE TABLE `app_demo_pricing_fields` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`key` text NOT NULL,
	`label` text,
	`kind` text NOT NULL,
	`role` text NOT NULL,
	`enabled` integer NOT NULL,
	`required` integer,
	`position` integer NOT NULL
);

CREATE TABLE `app_demo_pricing_profile_modifier_kinds` (
	`profile_id` text NOT NULL,
	`kind` text NOT NULL,
	PRIMARY KEY(`profile_id`, `kind`)
);

CREATE TABLE `app_demo_pricing_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`entity_key` text NOT NULL,
	`default_truth` text NOT NULL,
	`default_currency_code` text NOT NULL,
	`default_tax_rate_percent` text,
	`default_tax_mode` text,
	`active` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
