CREATE TABLE `hcl_entries` (
	`id` char(36) NOT NULL,
	`chain_id` varchar(191) NOT NULL,
	`sequence` int NOT NULL,
	`opening_balance` varchar(64) NOT NULL,
	`in_amount` varchar(64) NOT NULL,
	`out_amount` varchar(64) NOT NULL,
	`adjustment` varchar(64) NOT NULL,
	`closing_balance` varchar(64) NOT NULL,
	`entry_type` varchar(128) NOT NULL,
	`entry_type_id` varchar(191) NOT NULL,
	`occurred_at` varchar(40) NOT NULL,
	`prev_hash` varchar(64),
	`entry_hash` varchar(64) NOT NULL,
	`meta_json` text,
	`idempotency_key` varchar(255),
	CONSTRAINT `hcl_entries_id` PRIMARY KEY(`id`),
	CONSTRAINT `hcl_entries_chain_seq_uq` UNIQUE(`chain_id`,`sequence`),
	CONSTRAINT `hcl_entries_idem_uq` UNIQUE(`chain_id`,`idempotency_key`)
);

CREATE TABLE `hcl_snapshots` (
	`chain_id` varchar(191) NOT NULL,
	`sequence` int NOT NULL,
	`balance` varchar(64) NOT NULL,
	`entry_hash` varchar(64) NOT NULL,
	`updated_at` varchar(40) NOT NULL,
	CONSTRAINT `hcl_snapshots_chain_id` PRIMARY KEY(`chain_id`)
);
