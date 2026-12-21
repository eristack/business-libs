CREATE TABLE `app_demo_counters` (
	`scope` varchar(255) NOT NULL,
	`value` int NOT NULL DEFAULT 0,
	`updated_at` datetime(3),
	CONSTRAINT `app_demo_counters_scope` PRIMARY KEY(`scope`)
);
