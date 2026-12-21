CREATE TABLE `idempotency_records` (
	`storage_key` varchar(512) NOT NULL,
	`state` varchar(32) NOT NULL,
	`request_hash` varchar(64) NOT NULL,
	`response_json` text,
	`error_message` text,
	`lease_expires_at` datetime,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `idempotency_records_storage_key` PRIMARY KEY(`storage_key`),
	CONSTRAINT `idempotency_records_key_uq` UNIQUE(`storage_key`)
);
