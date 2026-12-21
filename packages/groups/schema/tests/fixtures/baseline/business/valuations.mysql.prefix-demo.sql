CREATE TABLE `app_demo_cost_layers` (
	`key_id` varchar(191) NOT NULL,
	`id` char(36) NOT NULL,
	`qty` varchar(64) NOT NULL,
	`unit_cost_amount` decimal(28,8),
	`currency` varchar(16) NOT NULL,
	`received_at` varchar(40) NOT NULL,
	`expires_at` varchar(40),
	`sort` int NOT NULL
);
