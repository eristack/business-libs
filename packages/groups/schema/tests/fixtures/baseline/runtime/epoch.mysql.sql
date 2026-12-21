CREATE TABLE `epoch_counters` (
	`scope` varchar(255) NOT NULL,
	`value` int NOT NULL DEFAULT 0,
	`updated_at` datetime(3),
	CONSTRAINT `epoch_counters_scope` PRIMARY KEY(`scope`)
);
