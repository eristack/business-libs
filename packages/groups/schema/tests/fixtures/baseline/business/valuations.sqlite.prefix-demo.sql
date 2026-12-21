CREATE TABLE `app_demo_cost_layers` (
	`key_id` text NOT NULL,
	`id` text NOT NULL,
	`qty` text NOT NULL,
	`unit_cost_amount` text,
	`currency` text NOT NULL,
	`received_at` text NOT NULL,
	`expires_at` text,
	`sort` integer NOT NULL
);
