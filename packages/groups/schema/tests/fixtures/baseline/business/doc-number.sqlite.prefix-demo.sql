CREATE TABLE `app_demo_doc_number_formats` (
	`id` text PRIMARY KEY NOT NULL,
	`entity_key` text NOT NULL,
	`pattern` text NOT NULL,
	`reset` text NOT NULL,
	`prefix` text,
	`timezone` text,
	`active` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);

CREATE TABLE `app_demo_doc_number_sequences` (
	`id` text PRIMARY KEY NOT NULL,
	`format_id` text NOT NULL,
	`period_key` text NOT NULL,
	`scope` text DEFAULT '' NOT NULL,
	`current_value` integer NOT NULL,
	`updated_at` integer NOT NULL
);

CREATE UNIQUE INDEX `app_demo_doc_number_sequences_format_period_scope_uidx` ON `app_demo_doc_number_sequences` (`format_id`,`period_key`,`scope`);
